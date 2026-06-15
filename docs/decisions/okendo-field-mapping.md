# Okendo Loyalty/Reviews → brandnooz.*-Metafelder (Mapping)

> Stand 2026-06-15. Klärt, welche **Okendo-Werte/-Events** auf welches **`brandnooz.*`-Customer-Metafeld** abgebildet werden, das das Account-Theme (PR #88) ausliest.
> Quellen: [`docs/old-system/loyalty-mapping.md`](../old-system/loyalty-mapping.md) (Alt-System-Mechanik), [`ADR-007`](./ADR-007-okendo-clarification.md) (Okendo-Antworten).
> **Wichtig:** Die `brandnooz.*`-Felder sind provider-neutral. Okendo schreibt sie **nicht** selbst — es braucht einen Sync (s. Abschnitt 3). Aktuell ist KEIN Okendo-Metafeld im Store vorhanden.

## 1. Werte-Mapping (Feld ← Quelle)

Das Theme rendert serverseitig aus diesen Feldern; das JS-SDK kann sie zur Laufzeit überschreiben (`window.brandnoozAccount.applyLoyaltyData`).

| brandnooz-Metafeld | Typ | Alt-System (MGT) | Okendo-Quelle | Bemerkung |
| --- | --- | --- | --- | --- |
| `loyalty_balance_cache` | int | `customers.points_balance` | Loyalty: **aktueller einlösbarer Punktestand** | Bereits angelegt; einlösbar = verdient − ausgegeben |
| `status_points` | int | `customers.points_score` | Loyalty: **Lifetime/„points earned"** (Tier-Basis) | **Klärung #1** — Okendo muss eine *kumulative* Earned-Zahl liefern, nicht nur Balance |
| `tier` | text | abgeleitet aus `points_score` | Loyalty: **VIP-Tier-Name** | starter/bronze/silber/gold; entweder aus Okendo-Tier ODER im Theme aus `status_points` abgeleitet (Schwellen 500/1500/3000) |
| `reviews_count` | int | Summe `rated_*`-Activities | Reviews: **Anzahl Reviews des Kunden** | Aus Okendo-Reviews (API/Export) |
| `activity_feed` | json | `PublicActivity::Activity` | Loyalty: **Points-Ledger** (Transaktionen) | Liste `{date, action, points}`; letzte N Einträge |

### Kernunterscheidung „zwei Punktarten"
Das brandnooz-Modell (und die Screenshots) kennen **zwei** Zahlen:
- **Status-Punkte** = Lifetime, treiben das Tier, sinken **nicht** beim Einlösen.
- **Noozie-Punkte** = einlösbarer Saldo, sinkt beim Einlösen (Gratis-Box etc.).

Okendo Loyalty hat nativ **einen** Saldo + **VIP-Tiers**. Damit beide Zahlen stimmen, muss Okendo die *verdienten* (kumulativen) Punkte als eigene Größe bereitstellen → **Klärung #1** (s. u.).

## 2. Event-Mapping (24 NooziePoints-Aktivitäten → Okendo Earning Rules)

ADR-007: **15/24 out-of-box, 9 Custom Events** (Custom Events bei Okendo unbegrenzt + nicht tier-gebunden, via API/Shopify Flow). Earning erhöht **Status- UND Noozie-Punkte**; Spending nur Noozie-Punkte.

### 2.1 Earning (Punkte gutschreiben)

| MGT-Activity | Punkte | Okendo-Rule | Typ |
| --- | ---: | --- | --- |
| `customer_registration` | +50 | „Create account" / `signup` | built-in |
| `promoted_new_customer` | +1500 | Referral „Friend's first purchase" | built-in (Referral) |
| `rated_product` (Kommentar) | +8 | „Write a review" (Okendo Reviews) | built-in |
| `rated_product` (ohne Kommentar) | +3 | „Write a review" (Bedingung: kein Text) | built-in |
| `customer_image_upload` | +10 | „Add a photo to review" | built-in |
| `customer_video_upload` | +50 | „Add a video to review" | built-in |
| `newsletter_registration` | +50 | Custom: `newsletter_signup` (Klaviyo→Flow) | **custom** |
| `rated_product_in_box` (Kommentar) | +20 | Custom: `review_in_box` | **custom** |
| `rated_product_in_box` (ohne) | +10 | Custom: `review_in_box` (Bedingung) | **custom** |
| `customer_unaffiliated_image_upload` | +5 | Custom: `media_unaffiliated` (Bild) | **custom** |
| `customer_unaffiliated_video_upload` | +25 | Custom: `media_unaffiliated` (Video) | **custom** |
| `product_test_application.complete` | +20 | Custom: `product_test_application` | **custom** |
| `abandoned_sepa` | +200 | Custom: `sepa_mandate_confirmed` | **custom** |
| `gift_box_bought` | + (var) | Custom: `gift_box_redeemed` | **custom** |
| `offers.noozie_point_reward` | var | „Place an order" mit Variant-Metafeld-Summe | built-in + custom param |

### 2.2 Negative Korrekturen (Punkte zurücknehmen)
`customer_video_delete` (−50), `newsletter_deregistration` (−50), `customer_unaffiliated_video_delete` (−25), `customer_image_delete` (−10), `customer_unaffiliated_image_delete` (−5) → jeweils negative Custom-Event-Korrektur bzw. automatische Rücknahme der gekoppelten Okendo-Aktion.

### 2.3 Spending (Einlösen — nur Noozie-Punkte)
| MGT | Okendo Spending-Rule |
| --- | --- |
| `redeem_surprise_box` | „Free product" = Variant aus `gratis-ueberraschungsboxen` (Kosten **TBD**, vermutlich 1500) |
| Punkte→Rabatt | „Money-off" (z. B. 1000 P = 10 €) |
| `cancel_/removed_surprise_box` | Rückbuchung |

## 3. Datenfluss: Okendo → `brandnooz.*`-Metafelder

Okendo befüllt unsere Felder nicht automatisch. Optionen:

| Weg | Wofür | Bewertung |
| --- | --- | --- |
| **A) Shopify Flow** (Okendo-Trigger „points earned/redeemed/tier changed" → „update customer metafield") | `loyalty_balance_cache`, `status_points`, `tier` | **Empfohlen** für laufende Synchronisierung, near-real-time, no-code |
| **B) Sync-App / Okendo-API (Cron)** | `activity_feed` (Ledger), `reviews_count` | Pull periodisch; Ledger als JSON in Metafeld schreiben |
| **C) Okendo JS-SDK im Theme** (`applyLoyaltyData`) | Live-Override clientseitig | Optional on-top; Server-Render bleibt Fallback |
| **Migration (einmalig)** | Initial-Salden 134k Kunden | **Nur CSV via Okendo-Onboarding** (kein Self-Service-API, ADR-007 #1) → danach A/B für laufend |

## 4. Zu klärende Entscheidungen

1. **Status-Punkte-Quelle (wichtigste):** Liefert Okendo eine kumulative „points earned"-Zahl für `status_points`, oder definieren wir „Status-Punkte = Lifetime-Summe" über Flow/Sync selbst? Alternativ: Tier komplett aus Okendo-VIP-Tier ziehen und `status_points` als „Punkte bis nächstes Tier" interpretieren.
2. **Tier-Schwellen:** Bleiben unsere Code-Konstanten (Bronze 500 / Silber 1500 / Gold 3000) oder kommen die Schwellen + Tier-Namen aus der Okendo-VIP-Tier-Konfiguration? (Dann Theme-Konstanten an Okendo angleichen.)
3. **24/9-Events final:** Finale Event-Liste + Punktwerte (Marieke, ab KW27) als Earning-Rules in Okendo anlegen; die 9 Custom Events via Flow/API verdrahten.
4. **Spending-Punktekosten:** Exakte Kosten Gratis-Box & Rabatt-Stufen aus Alt-System bestätigen.
5. **activity_feed-Umfang:** Welche Ereignisse im Feed, wie viele (letzte 10/20), Datumsformat, Sync-Frequenz.
6. **reviews_count-Quelle:** Aus Okendo-Reviews-API/-Metafeld; Definition „nur freigegebene Reviews"?

## 5. Auswirkung auf das Theme (bereits vorbereitet)
- Alle 5 Felder werden gerendert; fehlt eins → sauberer Fallback.
- `tier` leer → wird aus `status_points` abgeleitet (Schwellen als benannte Konstanten in `account-points-hero.liquid` + `brandnooz-account-points.js`).
- JS-Hook `applyLoyaltyData({nooziePoints, statusPoints, reviewsCount})` für Okendo-SDK steht.
- Sobald Flow/Sync die Felder füllt, zeigt das Dashboard echte Werte ohne weitere Theme-Änderung.
