# Okendo: Shopify-Flow-Rezepte + Earning-Rules-Config

> Stand 2026-06-15. Umsetzungs-Vorlage für (1) die Synchronisierung **Okendo → `brandnooz.*`-Metafelder** via Shopify Flow und (2) die **Okendo-Earning-/Spending-Rules**.
> Grundlage: [`okendo-field-mapping.md`](./okendo-field-mapping.md), [`loyalty-mapping.md`](../old-system/loyalty-mapping.md), [`ADR-007`](./ADR-007-okendo-clarification.md).
> Flows werden in der **Shopify-Flow-App** gebaut (kein API-Deploy), Rules im **Okendo-Admin**. Exakte Trigger-/Feld-Labels an den realen Okendo-Flow-Connector angleichen.

---

## Teil 1 — Shopify-Flow-Rezepte (Okendo → Metafelder)

**Designprinzip:** Der Okendo-Trigger liefert die **aktuellen Gesamtwerte** (Balance, Lifetime/earned, Tier-Name) mit. Flow **setzt** die Metafelder darauf — keine Arithmetik im Flow nötig. (Hängt an Klärung #1: Okendo muss „points earned (lifetime)" im Trigger/over API liefern. Falls nur Deltas kommen → Werte über die Sync-App aus der Okendo-API ziehen, s. Teil 1.4.)

Gemeinsame Action: **„Update customer metafield"** → Namespace `brandnooz`.

### Flow 1 — Noozie-Punkte-Saldo
```
Trigger:   Okendo · Points balance changed   (earned ODER redeemed)
Condition: trigger.customerId is present
Action:    Update customer metafield
           owner     = trigger.customer
           namespace = brandnooz
           key       = loyalty_balance_cache
           type      = number_integer
           value     = {{ trigger.pointsBalance }}      // aktueller einlösbarer Stand
```

### Flow 2 — Status-Punkte (Lifetime)
```
Trigger:   Okendo · Points earned            (nur Earning-Events; Redeem NICHT)
Condition: trigger.lifetimePoints is present
Action:    Update customer metafield
           namespace = brandnooz
           key       = status_points
           type      = number_integer
           value     = {{ trigger.lifetimePoints }}     // kumuliert, sinkt nicht beim Einlösen
```
> Liefert Okendo kein Lifetime-Feld: Flow 2 weglassen und `status_points` über die Sync-App (Teil 1.4) setzen.

### Flow 3 — Tier-Wechsel
```
Trigger:   Okendo · VIP tier changed
Action:    Update customer metafield
           namespace = brandnooz
           key       = tier
           type      = single_line_text_field
           value     = {{ trigger.tierName | downcase }}   // starter|bronze|silber|gold
```
> Tier-Namen in Okendo exakt auf `starter/bronze/silber/gold` setzen (oder Mapping-Schritt im Flow), damit die CSS-/Locale-Keys greifen.

### Flow 4 (optional) — Review-Zähler bei neuer freigegebener Review
```
Trigger:   Okendo · Review published   (oder Reviews-Webhook)
Action A:  Get customer metafield brandnooz.reviews_count  (aktueller Wert)
Action B:  Update customer metafield
           key   = reviews_count
           type  = number_integer
           value = {{ get_metafield_value | plus: 1 }}
```
> Flow-Arithmetik ist fragil; robuster ist ein nächtlicher Sync (Teil 1.4), der den echten Okendo-Review-Count schreibt.

### 1.4 Sync-App / Okendo-API (für das, was Flow nicht gut kann)
| Feld | Job | Frequenz |
| --- | --- | --- |
| `activity_feed` (JSON-Ledger) | Okendo Points-Activity-API lesen → letzte 10–20 als `[{date,action,points}]` schreiben | stündlich/täglich oder per Webhook |
| `reviews_count` | Okendo-Reviews-API: Count freigegebener Reviews je Kunde | täglich |
| `status_points` (Fallback) | Falls kein Lifetime-Trigger: aus Okendo-API kumulieren | täglich |

### 1.5 Erst-Migration (einmalig, ADR-007 #1)
Bestandssalden (134k) → **CSV-Upload via Okendo-Onboarding-Manager** (kein Self-Service-API). Danach laufend über Flow 1–3.
```csv
email,points_balance,points_earned_lifetime,vip_tier
```
Quelle Alt-System: `customers.points_balance`, `customers.points_score`, abgeleitetes Tier. **Dry-Run** mit Onboarding-Manager vorab.

---

## Teil 2 — Okendo Earning-Rules-Config

15 built-in + 9 custom (ADR-007). Earning erhöht **Balance + Lifetime**; `points` aus `loyalty-mapping.md`.

```yaml
earning_rules:
  # --- Built-in (Okendo-Standard-Aktionen) ---
  - name: "Konto erstellen"            action: signup                 points: 50
  - name: "Freund werben (erste Box)"  action: referral_purchase      points: 1500
  - name: "Produkt bewerten (Text)"    action: review_written         points: 8
    conditions: [ "review.hasContent == true" ]
  - name: "Produkt bewerten (ohne Text)" action: review_written       points: 3
    conditions: [ "review.hasContent == false" ]
  - name: "Foto zur Review"            action: review_photo           points: 10
  - name: "Video zur Review"           action: review_video           points: 50
  - name: "Punkte pro Bestellung"      action: place_order            points: "per Variant-Metafeld noozie_point_reward (Summe)"

  # --- Custom Events (via API / Shopify Flow; bei Okendo unbegrenzt) ---
  - name: "Newsletter-Anmeldung"       action: custom:newsletter_signup        points: 50    source: "Klaviyo → Flow"
  - name: "Box-Inhalt bewerten (Text)" action: custom:review_in_box            points: 20    source: "Theme/App"
  - name: "Box-Inhalt bewerten (ohne)" action: custom:review_in_box            points: 10    conditions: [ "params.hasComment == false" ]
  - name: "Bild ohne Bestellbezug"     action: custom:media_unaffiliated       points: 5     conditions: [ "params.type == image" ]
  - name: "Video ohne Bestellbezug"    action: custom:media_unaffiliated       points: 25    conditions: [ "params.type == video" ]
  - name: "Produkttest-Bewerbung"      action: custom:product_test_application points: 20    source: "Form/App → Flow"
  - name: "SEPA-Mandat bestätigt"      action: custom:sepa_mandate_confirmed   points: 200   source: "Backend-Webhook"
  - name: "Geschenk-Box angenommen"    action: custom:gift_box_redeemed        points: "var" source: "Backend-Webhook"
  - name: "Newsletter-Abmeldung"       action: custom:newsletter_unsubscribe   points: -50

  # --- Negative Korrekturen (Rücknahme gekoppelter Aktionen) ---
  - name: "Video gelöscht"             action: custom:media_delete   points: -50  conditions: [ "params.type == video" ]
  - name: "Bild gelöscht"              action: custom:media_delete   points: -10  conditions: [ "params.type == image" ]
  - name: "Unaffil. Video gelöscht"    action: custom:media_unaffiliated_delete points: -25
  - name: "Unaffil. Bild gelöscht"     action: custom:media_unaffiliated_delete points: -5

spending_rules:
  - name: "Gratis Überraschungsbox"  points_cost: 1500   reward: free_product   variant: "gratis-ueberraschungsboxen"   # Kosten bestätigen
  - name: "10 € Rabatt"              points_cost: 1000   reward: money_off       value: 10
  - name: "5 € Rabatt"               points_cost: 500    reward: money_off       value: 5

vip_tiers:   # Schwellen mit Theme-Konstanten abgleichen (account-points-hero / brandnooz-account-points.js)
  - { name: starter, min_points: 0 }
  - { name: bronze,  min_points: 500 }
  - { name: silber,  min_points: 1500 }
  - { name: gold,    min_points: 3000 }
```

### Offene Werte (vor Live festzuzurren)
- `noozie_point_reward` pro Variant (Metafeld) — wie gepflegt?
- `points_cost` Gratis-Box (vermutlich 1500) + Rabattstufen aus Alt-System bestätigen.
- VIP-Tier-Schwellen final (oder Code-Konstanten 500/1500/3000 behalten).
- Punktwerte der 9 Custom Events final (Marieke, ab KW27).

---

## Reihenfolge der Umsetzung
1. Okendo VIP-Tiers + Earning/Spending-Rules anlegen (Teil 2).
2. Klärung #1 bestätigen: liefert Okendo Balance + Lifetime + Tier im Flow-Trigger?
3. Flow 1–3 bauen (Teil 1), an einem Test-Kunden prüfen → Metafelder füllen sich.
4. Sync-App-Jobs für `activity_feed` + `reviews_count` (Teil 1.4).
5. CSV-Dry-Run der Bestandssalden mit Okendo-Onboarding (Teil 1.5).
6. Dashboard zeigt automatisch echte Werte (Theme bereits vorbereitet, PR #88).
