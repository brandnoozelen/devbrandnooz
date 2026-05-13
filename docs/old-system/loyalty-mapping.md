# Treuepunkte (Nooziepunkte): Schema + Loyalty-Lion-Mapping

> Sprint S1-T03 (2026-05-11). Quelle: `~/Desktop/brandnooz-portal-readonly/`. Vorbereitung der Migration auf **Loyalty Lion** (laut Konzept-Doku Kap. 7 die gesetzte App).

## 1. Mechanik im Alt-System

### 1.1 Speicherung

Punktestand und Trust-Klassifikation liegen direkt auf der `customers`-Tabelle:

| Spalte | Bedeutung |
| --- | --- |
| `points_balance` | aktueller einlösbarer Punktestand |
| `points_score` | Status-Score (vermutlich Lifetime-Punkte oder Karma-Wert) |
| `points_cache` | Cache-Wert |
| `legacy_points_score` | historischer Punktestand vor System-Reset |
| `reliability_score` | A–F (Bewertungs-Glaubwürdigkeit) |
| `fraud_score` | A–F (Betrugs-Risiko) |

### 1.2 Earning-Logik (`Rewardable` Concern)

Der Concern `app/models/concerns/rewardable.rb` definiert eine fixe Hashmap `REWARDS_BY_ACTIVITY` mit Punkte-Werten pro Aktion. Trigger: `Rewardable.track_activity(key, customer)` legt einen `PublicActivity::Activity`-Eintrag an und ruft `customer.add_points(points)` auf.

| Activity-Key | Punkte | Beschreibung |
| --- | ---: | --- |
| `promoted_new_customer` | **+1500** | Empfehlung eines neuen Customers, der zahlt |
| `abandoned_sepa` | +200 | Lastschrift-Recovery (SEPA-Mandate-Bestätigung) |
| `customer_registration` | +50 | Neuer Account |
| `newsletter_registration` | +50 | Newsletter-Anmeldung |
| `customer_video_upload` | +50 | Video zu eigener Bestellung hochgeladen |
| `customer_unaffiliated_video_upload` | +25 | Video ohne Bestellbezug |
| `rated_product_in_box` | +20 | Bewertung eines Box-Inhalts mit Kommentar |
| `product_test_application.complete` | +20 | Produkttest-Bewerbung abgeschlossen |
| `customer_image_upload` | +10 | Bild zu eigener Bestellung hochgeladen |
| `rated_product_in_box_without_comment` | +10 | Bewertung eines Box-Inhalts ohne Kommentar |
| `rated_product` | +8 | Reguläre Produktbewertung mit Kommentar |
| `customer_unaffiliated_image_upload` | +5 | Bild ohne Bestellbezug |
| `rated_product_without_comment` | +3 | Reguläre Produktbewertung ohne Kommentar |

**Negative Korrekturen** (Punkte werden zurückgenommen):

| Activity-Key | Punkte |
| --- | ---: |
| `customer_video_delete` | −50 |
| `newsletter_deregistration` | −50 |
| `customer_unaffiliated_video_delete` | −25 |
| `customer_image_delete` | −10 |
| `customer_unaffiliated_image_delete` | −5 |

### 1.3 Sonder-Activities (`OTHER_NOOZIE_POINT_ACTIVITIES`)

Nicht über die Hashmap, sondern mit eigener Geschäftslogik:

| Activity-Key | Spending/Earning | Beschreibung |
| --- | --- | --- |
| `added_surprise_box_to_cart` | Earning (Bewerbung) | Überraschungs-Box wurde in den Cart gelegt |
| `gift_box_bought` | Earning | Beschenkte Person hat ein Geschenk angenommen |
| `gift_box_unpaid` | – | Gift-Box, die nicht bezahlt wurde |
| `redeem_surprise_box` | **Spending** | Customer löst Surprise-Box gegen Punkte ein |
| `cancel_surprise_box` | Punkte-Rückzahlung | Surprise-Box-Bestellung storniert |
| `removed_surprise_box_from_cart` | Punkte-Rückzahlung | Surprise-Box aus dem Cart entfernt |
| `admin_intervention` | manuell | Admin korrigiert Punktestand |

**Surprise-Box** ist der Haupt-Einlösungs-Pfad. Customer mit ausreichend Punkten kann eine Gratis-„Überraschungsbox" anfordern. Die Edition dafür liegt unter dem Slug `gratis-ueberraschungsboxen` (aus `Edition.surprise_box_slug`).

### 1.4 Per-Offer-Reward

Spalte `offers.noozie_point_reward` (Integer, Default 0) — jeder `BoxOffer` und `ProductOffer` kann **eigene Punkte pro Kauf** vergeben. Das ist zusätzlich zu den Activity-basierten Earnings.

## 2. Migration nach Loyalty Lion

### 2.1 Mapping der Earning-Activities auf Loyalty-Lion-Rules

Loyalty Lion definiert **Earning Rules** im Admin-UI (oder via API). Jede Rule hat einen Trigger (Event-Name) und einen Reward-Wert.

| Alt-System-Activity | Loyalty-Lion-Event | Trigger-Quelle |
| --- | --- | --- |
| `customer_registration` (+50) | `signup` (built-in) | Standard, Shopify Customer Create |
| `newsletter_registration` (+50) | Custom Event `newsletter_signup` | Klaviyo-Webhook → Loyalty-Lion-API |
| `newsletter_deregistration` (−50) | Custom Event `newsletter_unsubscribe` | Klaviyo-Webhook |
| `rated_product` (+8/+3) | `product_review` (Reviews-App-Integration) | Reviews-App sendet Event — Anbieter-Entscheidung offen (S5-T06 pausiert) |
| `rated_product_in_box` (+20/+10) | Custom Event `product_review_in_box` | Theme-Side-Logic, weil „in Box" Brandnooz-Konzept ist |
| `customer_image_upload` (+10/−10) | Custom Event `customer_media_upload` (signed) | Theme/App-seitig |
| `customer_video_upload` (+50/−50) | Custom Event `customer_media_upload` | Wie oben, anderer Parameter |
| `customer_unaffiliated_*` (+5/+25, −5/−25) | Custom Event `customer_media_unaffiliated` | Wie oben |
| `product_test_application.complete` (+20) | Custom Event `product_test_application` | App / Form-Builder triggert |
| `promoted_new_customer` (+1500) | `referral_signup` (built-in Loyalty-Lion-Referral) | Loyalty-Lion-Referral-Modul |
| `abandoned_sepa` (+200) | Custom Event `sepa_mandate_confirmed` | Backend-Webhook |
| `offers.noozie_point_reward` (variable) | `purchase` mit `points_per_dollar` ODER Custom Event pro Variant | API-Driven, weil je Offer unterschiedlich |

### 2.2 Mapping der Spending-Aktionen

Loyalty Lion kennt **Spending Rules**: Punkte gegen Discount-Code oder gegen Gratisprodukt.

| Alt-System-Spending | Loyalty-Lion-Spending-Rule | Hinweis |
| --- | --- | --- |
| `redeem_surprise_box` (Gratis-Überraschungsbox gegen X Punkte) | Spending-Rule „Free Product" — Reward = Free Variant der Edition `gratis-ueberraschungsboxen` | Exakte Punkte-Kosten muss aus Alt-System ermittelt werden |
| Per-Offer-Discount (z. B. Cool-Box gratis bei 1000 Punkten) | Spending-Rule „Custom Discount" mit Stack-Verhinderung | Optional, falls in Aktionen genutzt |
| Punkte-zu-Rabatt-Tausch | Spending-Rule „Money-Off" (z. B. 100 Punkte = 1 €) | Empfehlung für Standard-Conversion |

### 2.3 Trust-Scoring (Reliability + Fraud)

`reliability_score` (A–F) und `fraud_score` (A–F) sind **Brandnooz-spezifisch**. Loyalty Lion hat keine direkte Entsprechung. Mapping-Vorschläge:

- Als **Customer-Tags** in Shopify übernehmen: `reliability-A`, `fraud-A`, etc.
- Spending-Rules können dann Tag-basierte Bedingungen haben (z. B. „nur reliability ≥ B darf einlösen")
- Optional: über die Loyalty-Lion-API-Metadata einen Custom-Field pflegen

## 3. Migrations-CSV-Schema

Loyalty Lion bietet einen **Customer-Balance-Bulk-Import** via CSV. Folgende Spalten brauchen wir:

```csv
email,points_balance,points_score,lifetime_points,migration_source
```

| Spalte | Quelle Alt-System | Notizen |
| --- | --- | --- |
| `email` | `customers.email` | Eindeutiger Key (Shopify-Customer-Match) |
| `points_balance` | `customers.points_balance` | Aktueller einlösbarer Stand |
| `points_score` | `customers.points_score` | Status-Score → als Custom-Attribute |
| `lifetime_points` | `customers.points_score` ODER aggregiert aus `rewarded_activities` | Loyalty-Lion-Tier-System nutzt Lifetime |
| `migration_source` | feste String `brandnooz-portal-2026-05` | Audit-Trail |

**Optional zusätzliche Spalten:**

```csv
email,reliability_score,fraud_score
```

Für die Trust-Tags. Werden separat in Shopify als Customer-Tags importiert (Matrixify).

### 3.1 Cut-off-Strategie

Alt-System hat seit 2018 Punkte vergeben. Konzept-Doku Kap. 5.2 nennt:

- 134.000 „Noozies" mit Login seit 2023 (aktive Nutzer)
- 43.000 mit Login seit 2025 (sehr aktive Nutzer)
- 432.079 Kunden gesamt

**Empfehlung Cut-off:**

| Variante | Migrierte Customer-Anzahl | Begründung |
| --- | --- | --- |
| A) Alle aktiven Noozies seit 2023 | ~134 k | Vollständig, große Datenmenge, hoher Migrationsaufwand |
| **B) Aktive seit 2025 mit `points_balance > 0`** | ~43 k × Anteil | **Empfohlen**: spart 70 % Migrationsdatenvolumen, abdeckt aktuelle aktive Nutzer |
| C) Alle mit `points_balance > 0` | unbekannt | Saubere Customer-Logik, exakter Bestand muss erst abgefragt werden |

Klärung vor Sprint S3 (Migration Kunden + Bestellungen).

## 4. Earning-Rules-Konfiguration (Loyalty Lion Admin)

Vorschlag für Initial-Setup, sobald Loyalty Lion installiert ist:

```yaml
# Pseudo-Config für Loyalty-Lion-Admin-UI
earning_rules:
  - name: "Konto erstellen"
    event: "signup"
    points: 50
    enabled: true
  - name: "Newsletter-Anmeldung"
    event: "custom:newsletter_signup"
    points: 50
    enabled: true
  - name: "Produkt bewerten (Reviews-App, Anbieter TBD)"
    event: "review_created"
    points: 8
    enabled: true
    conditions:
      - "review.has_comment == true"
  - name: "Produkt ohne Kommentar bewerten"
    event: "review_created"
    points: 3
    conditions:
      - "review.has_comment == false"
  - name: "Box-Inhalt bewerten (mit Kommentar)"
    event: "custom:product_review_in_box"
    points: 20
  - name: "Box-Inhalt bewerten (ohne Kommentar)"
    event: "custom:product_review_in_box"
    points: 10
    conditions:
      - "params.has_comment == false"
  - name: "Bild hochladen"
    event: "custom:customer_media_upload"
    points: 10
    conditions:
      - "params.media_type == image"
  - name: "Video hochladen"
    event: "custom:customer_media_upload"
    points: 50
    conditions:
      - "params.media_type == video"
  - name: "Produkttest-Bewerbung"
    event: "custom:product_test_application"
    points: 20
  - name: "Freund werben (zahlt erste Box)"
    event: "referral_purchased"
    points: 1500
  - name: "Punkte pro Bestellung (per Offer)"
    event: "order_paid"
    points: "{{ order.line_items_with_noozie_reward_sum }}"
    note: "Liest noozie_point_reward Metafield pro Variant, summiert"

spending_rules:
  - name: "Gratis Überraschungsbox"
    points_cost: 500   # TBD aus Alt-System
    reward_type: "free_product"
    reward_variant: "gratis-ueberraschungsboxen-default"
  - name: "5 € Rabatt"
    points_cost: 500
    reward_type: "money_off"
    reward_value: 5
  - name: "10 € Rabatt"
    points_cost: 1000
    reward_type: "money_off"
    reward_value: 10
```

Exakte Punkte-Kosten (`points_cost`) müssen aus dem Alt-System ermittelt werden — siehe Workshop-Punkte unten.

## 5. Workshop-Open-Punkte

1. **Cut-off-Strategie für Migration:** Variante A (alle seit 2023), B (seit 2025, empfohlen) oder C (mit Balance > 0)? Marieke ist laut Konzept Kap. 10.4 ab KW 27 für Punkte-Konzept zuständig.
2. **Exakte Spending-Punktekosten:** Wie viele Punkte kostet eine Surprise-Box im Alt-System? Andere Spending-Optionen?
3. **`reliability_score` / `fraud_score`-Migration:** als Customer-Tags übernehmen oder verwerfen? Werden sie im neuen System genutzt?
4. **Per-Offer-`noozie_point_reward`-Pflege:** Wie soll das in Shopify gepflegt werden? Pro Variant als Metafield (passt zur Mapping-Spec) — oder zentral?
5. **`legacy_points_score`:** existiert das aus einem alten System-Reset. Migrieren oder ignorieren?
6. **`abandoned_sepa` (+200):** Geht das mit Klaviyo-Recovery-Flows in Shopify zusammen, oder ist das eine SEPA-spezifische Logik die wir nicht 1:1 ersetzen müssen?
7. **Loyalty-Lion-Tier-System nutzen?** Loyalty Lion hat Tiers (Bronze/Silber/Gold). Soll das aktiviert werden, oder bleiben wir bei einfachen Punkten?

## 6. Komplexitäts-Bewertung

Migration auf Loyalty Lion ist **moderat komplex**, aber die Plugin-Strategie hilft:

- ✅ 18 Earning-Activities → 11 Loyalty-Lion-Rules (einige werden ueber Native-Integration der Reviews-App zusammengefasst — Anbieter TBD, S5-T06 pausiert)
- ✅ Spending-Logic (Surprise-Box) → Loyalty-Lion-Free-Product-Rule
- ✅ Customer-Balance-Migration via CSV-Bulk-Import (Loyalty-Lion-API-Standard)
- ⚠️ Custom-Events (z. B. `customer_media_upload`, `product_test_application`) brauchen eigene Webhooks → Sprint S9 (Produkttest) und S9 (Bewertungen)
- ⚠️ Per-Offer-Reward (`noozie_point_reward`) braucht Shopify-Order-Webhook + Variant-Metafield-Read → Custom-Webhook

**Plugin-Empfehlung bestätigt:** Loyalty Lion handhabt 80 % der Logik out-of-the-box. Eigene Custom-Events sind Hand-coded Webhooks (Shopify Functions oder Cloud-Function), kein eigenes Loyalty-System.

## 7. Verweise

- Konzept-Doku Kap. 7 (Apps-Empfehlung: Loyalty Lion)
- Sprint-Plan Tab `2_Gap-Analyse` Zeilen Loyalty/Reviews
- Sprint-Plan Tickets: S3-T05 (Treuepunkte-Migration via API), S7-T03 (Loyalty Lion installieren + konfigurieren), S7-T04 (Treuepunkte-Migration verifizieren), S7-T05 (Punkte-Einlösen-Flow)
- Live-Shop-Code: `app/models/concerns/rewardable.rb`, `app/models/customer.rb`, `app/models/noozie_migration.rb`
