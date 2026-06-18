# Metafields-Schema (Brandnooz)

> Sprint S2-T03 (2026-05-11). Definiert alle brandnooz-spezifischen Metafield-Definitionen, die im Shopify-Admin angelegt werden müssen, bevor die Produkt-/Kunden-Migration startet. Aufbauend auf [`../old-system/mapping-spec.md`](../old-system/mapping-spec.md) (S1-T01) und [`../old-system/variants-mapping.md`](../old-system/variants-mapping.md) (S1-T05).

## 1. Übersicht

Shopify-Metafields können auf 6 Owner-Ressourcen liegen: `PRODUCT`, `PRODUCT_VARIANT`, `CUSTOMER`, `ORDER`, `COLLECTION`, `COMPANY`. Brandnooz nutzt davon **vier**: `PRODUCT`, `PRODUCT_VARIANT`, `CUSTOMER`, `ORDER`.

Alle brandnooz-Metafields liegen im **Namespace `brandnooz`**, mit weiteren Sub-Keys. Standard-Shopify-Metafields (z. B. `seo.title`) und App-Metafields (z. B. `seal`, `loyaltylion`) bleiben unberührt.

### 1.1 Übersicht nach Owner-Ressource

| Owner | Anzahl Metafields | Hauptzweck |
| --- | ---: | --- |
| `PRODUCT` | 16 | Edition-Eigenschaften (Box-Inhalt, Donation, Versand, Alkohol-Substitution, SEO-Erweiterungen) |
| `PRODUCT_VARIANT` | 7 | Offer-Eigenschaften pro Vermarktungsform (Noozie-Reward, Subscription-Details) |
| `CUSTOMER` | 17 | Trust-Scores, Migration-Flag, Loyalty-Status-Cache, Account-Gamification (Tier/Status/Reviews/Activity), Prime-Mitgliedschaft, Produkttests, Abo-Status |
| `ORDER` | 4 | Order-Quelle, UTM-Snapshot, Alkohol-Substitution-Wahl, Pin-Point-Date (Cool-Box) |
| **Total** | **44** | |

## 2. PRODUCT-Metafields

| Namespace.Key | Type | Beschreibung | Default |
| --- | --- | --- | --- |
| `brandnooz.edition_type` | `single_line_text_field` | Alt-System-Typ: `LimitedEdition` / `RecurringEdition` / `RecurringVersion` | leer |
| `brandnooz.box_contents` | `list.product_reference` | Box-Inhaltsliste: Produkt-References zu den enthaltenen Einzelprodukten | leer |
| `brandnooz.box_contents_count` | `number_integer` | Anzahl Produkte in der Box (Anzeige-Hilfe) | 0 |
| `brandnooz.alcohol_substitutable` | `boolean` | Customer kann beim Add-to-Cart Alkohol-Inhalt austauschen | false |
| `brandnooz.alcohol_substitution_map` | `json` | Slot-Mapping: `[{slot: N, with: ProductId, without: ProductId}]` | `[]` |
| `brandnooz.target_value_of_goods` | `money` | Versprochener Warenwert (EUR) | leer |
| `brandnooz.minimum_value_of_goods` | `money` | Mindestwert-Garantie (EUR) | leer |
| `brandnooz.initial_donation` | `money` | Spende beim ersten Versand | leer |
| `brandnooz.donation_per_box` | `money` | Spende pro versandter Box | leer |
| `brandnooz.delivery_dates` | `list.date` | Fixe Liefertermine pro Edition (z. B. Adventskalender, Cool-Box-Versand-Fenster) | `[]` |
| `brandnooz.parcel_station_possible` | `boolean` | Erlaubt DHL-Packstation als Lieferadresse | false |
| `brandnooz.delivery_date_selectable` | `boolean` | Customer kann beim Kauf den Liefertermin wählen | false |
| `brandnooz.parcel_list_lead_days` | `number_integer` | Vorlauf-Tage für Parcel-List-Generierung | 14 |
| `brandnooz.payment_due_rule` | `single_line_text_field` | Zahlungsfrist relativ zum Liefertermin (`immediately` oder Anzahl Tage) | `immediately` |
| `brandnooz.external_id` | `single_line_text_field` | Verknüpfungs-ID zu Niceria / Amazon / MGT-Portal | leer |
| `brandnooz.project_manager` | `single_line_text_field` | Verantwortliche Person im Brandnooz-Team | leer |

## 3. PRODUCT_VARIANT-Metafields

Jeder Variant entspricht einem `BoxOffer` oder `ProductOffer` aus dem Alt-System.

| Namespace.Key | Type | Beschreibung | Default |
| --- | --- | --- | --- |
| `brandnooz.noozie_point_reward` | `number_integer` | Treuepunkte pro Kauf dieser Variant | 0 |
| `brandnooz.subscriber_discount_cents` | `number_integer` | Rabatt für bestehende Abonnenten (Cents) | 0 |
| `brandnooz.discount_first_month_only` | `boolean` | Subscriber-Rabatt nur im ersten Monat | true |
| `brandnooz.offer_type` | `single_line_text_field` | `BoxOffer` / `ProductOffer` / `AmazonOffer` (STI-Typ) | leer |
| `brandnooz.savings_label` | `single_line_text_field` | „5 % günstiger" o. ä. für Prepaid-Variants | leer |
| `brandnooz.bullet_points` | `list.single_line_text_field` | 4 Stichpunkte für PDP-Sidebar | `[]` |
| `brandnooz.marketing_campaign` | `single_line_text_field` | Kampagnen-Tag für Reporting | leer |

## 4. CUSTOMER-Metafields

| Namespace.Key | Type | Beschreibung | Default |
| --- | --- | --- | --- |
| `brandnooz.legacy_customer_id` | `number_integer` | ID im Alt-System (für Migrations-Trace + Support-Lookup) | leer |
| `brandnooz.reliability_score` | `single_line_text_field` | A–F (Bewertungs-Glaubwürdigkeit aus Alt-System) | `A` |
| `brandnooz.fraud_score` | `single_line_text_field` | A–F (Betrugs-Risiko-Klassifikation) | `A` |
| `brandnooz.loyalty_balance_cache` | `number_integer` | Cache-Wert der Okendo-Loyalty-Balance (einlösbare Nooziepunkte, für schnellen Theme-Render) | 0 |
| `brandnooz.referral_code` | `single_line_text_field` | Persönlicher Referral-Code für „Freunde werben" | leer |
| `brandnooz.status_points` | `number_integer` | Status-Punkte für Tier-Berechnung (Schwellen Bronze 500 / Silber 1.500 / Gold 3.000) — gelesen von `account-points-hero.liquid` | 0 |
| `brandnooz.tier` | `single_line_text_field` | Tier-Schlüssel: `starter` / `bronze` / `silber` / `gold` (überschreibt die aus Status-Punkten abgeleitete Stufe) | leer |
| `brandnooz.reviews_count` | `number_integer` | Anzahl abgegebener Bewertungen (Account-Kachel) | 0 |
| `brandnooz.activity_feed` | `json` | Aktivitäts-Feed, Item-Schema `{ "date": "DD.MM.YYYY", "action": "...", "points": N }` — gelesen von `account-activity.liquid` | `[]` |
| `brandnooz.prime_member` | `boolean` | Aktive brandnooz-Prime-Mitgliedschaft (Prime-Seite Mitglied- vs. Angebots-Zustand) | false |
| `brandnooz.prime_since` | `date` | Beginn der Prime-Mitgliedschaft | leer |
| `brandnooz.prime_until` | `date` | Verlängerung/Ablauf der Prime-Mitgliedschaft | leer |
| `brandnooz.active_product_tests` | `json` | Liste laufender Produkttests, Item-Schema `{ "product": "...", "status": "...", "deadline": "DD.MM.YYYY" }` | `[]` |
| `brandnooz.product_tests_completed` | `number_integer` | Anzahl abgeschlossener Produkttests (Statistik) | 0 |
| `brandnooz.subscription_status` | `single_line_text_field` | Status des Haupt-Abos: `active` / `paused` / `cancelled` | leer |
| `brandnooz.subscription_provider` | `single_line_text_field` | Provider des Alt-Abos (Re-Auth-Kampagne): `adyen` / `gocardless` / `paypal` / `diapay` / `manual` | leer |
| `brandnooz.subscription_legacy_id` | `number_integer` | MGT-`subscription_id` (Migrations-Trace) | leer |

> ⚠️ **Abo-Felder (`subscription_*`):** Bewusst angelegt (Entscheidung 2026-06-16), überschneiden sich aber mit dem nativen Shopify-Subscription-Contract-Modell und dem S3-Subscription-Mapping. Quelle der Wahrheit für aktive Abos sind die Shopify Subscription Contracts; diese Felder sind Migrations-/Segmentierungs-Cache (v. a. `subscription_provider` für die Re-Auth-Kampagne der 6.189 Adyen/PayPal-Abonnenten). Vor Befüllung mit [`subscriptions.md`](../subscriptions.md) konsolidieren.

## 5. ORDER-Metafields

| Namespace.Key | Type | Beschreibung | Default |
| --- | --- | --- | --- |
| `brandnooz.alcohol_substitute` | `boolean` | Order enthält Boxen mit Alkohol-Substitution (Customer-Wahl beim Add-to-Cart) | false |
| `brandnooz.pin_point_dates` | `list.date` | Cool-Box-Vorauskauf: individuelle Liefertermine pro Lieferung | `[]` |
| `brandnooz.utm_snapshot` | `json` | UTM-Tracking-Daten zum Bestellzeitpunkt (Source, Medium, Campaign, Term, Content) | `{}` |
| `brandnooz.shop_source` | `single_line_text_field` | Channel: `brandnooz` / `niceria` / `amazon` (für MGT-Portal-Import) | `brandnooz` |

## 6. Validations und Best Practices

### 6.1 Validations pro Type

Shopify erlaubt pro Metafield-Definition optionale Validations. Empfohlene Werte:

| Type | Validation |
| --- | --- |
| `single_line_text_field` für Score (A–F) | Regex `^[A-F]$` |
| `single_line_text_field` für `edition_type` | Choices: `LimitedEdition`, `RecurringEdition`, `RecurringVersion`, `External::RecurringVersion` |
| `single_line_text_field` für `offer_type` | Choices: `BoxOffer`, `ProductOffer`, `AmazonOffer` |
| `single_line_text_field` für `shop_source` | Choices: `brandnooz`, `niceria`, `amazon` |
| `number_integer` für Punkte | Min 0, Max 1.000.000 |
| `money` | Default-Currency `EUR` |
| `list.product_reference` für `box_contents` | min 1, max 50 Items |
| `list.date` für `delivery_dates` | min 1 Datum |
| `boolean` | true/false |

### 6.2 Storefront-Sichtbarkeit (Storefront API Access)

Für jede Metafield-Definition gibt es ein Flag `storefront: true/false`. Brandnooz-Default:

- ✅ **Sichtbar im Storefront/Theme** (kann via Liquid-Filter `{{ product.metafields.brandnooz.foo }}` gelesen werden): alle PRODUCT- und PRODUCT_VARIANT-Metafields, plus auf CUSTOMER `brandnooz.loyalty_balance_cache`, `brandnooz.referral_code`, `brandnooz.status_points`, `brandnooz.tier`, `brandnooz.reviews_count`, `brandnooz.activity_feed`, `brandnooz.prime_member`, `brandnooz.prime_since`, `brandnooz.prime_until`, `brandnooz.active_product_tests`, `brandnooz.product_tests_completed`, `brandnooz.subscription_status` (alle vom Account-Theme gelesen bzw. dafür vorgesehen).
- ❌ **Nur Admin/App** (Storefront-Theme darf nicht lesen): `brandnooz.reliability_score`, `brandnooz.fraud_score`, `brandnooz.legacy_customer_id`, `brandnooz.subscription_provider`, `brandnooz.subscription_legacy_id`, alle ORDER-Metafields außer `brandnooz.shop_source`.

## 7. Erstellung der Metafield-Definitionen

Drei Wege, identische Ergebnisse:

### 7.1 Manuell via Shopify-Admin (1× ~30 Min)
1. https://admin.shopify.com/store/devbrandnooz-bbcqxywm/settings/custom_data
2. Pro Owner-Ressource (Products, Variants, Customers, Orders) jeweils:
   - „Add definition" klicken
   - Namespace: `brandnooz`, Key, Type, Description aus den Tabellen oben
   - Validation-Rules eintragen (wo angegeben)
   - „Storefronts" anhaken wo entsprechend
3. Reihenfolge egal — Shopify validiert keine inter-Field-Abhängigkeiten.

### 7.2 Via Matrixify-Bulk-Import
1. CSV aus [`samples/metafields-bulk-create.csv`](samples/metafields-bulk-create.csv) (siehe nächstes Kapitel)
2. Matrixify → New Import → Format „Metafields Definitions" → CSV hochladen
3. Operation: `Add`
4. Run Preview → Run Import

Schneller als manuell, aber **erst nach S2-T01 nutzbar** (Matrixify muss installiert sein).

### 7.3 Via Admin-API (für CI/Automation)
GraphQL-Mutation `metafieldDefinitionCreate`. Pro Definition ein Call. Sinnvoll für Migration-Tests oder Multi-Shop-Setups (z. B. Niceria mit gleichem Schema).

```graphql
mutation {
  metafieldDefinitionCreate(definition: {
    namespace: "brandnooz",
    key: "box_contents",
    name: "Box-Inhalt",
    description: "Produkt-References zu den enthaltenen Einzelprodukten",
    type: "list.product_reference",
    ownerType: PRODUCT,
    validations: [
      { name: "min_size", value: "1" },
      { name: "max_size", value: "50" }
    ],
    visibleToStorefrontApi: true
  }) {
    createdDefinition { id }
    userErrors { field message }
  }
}
```

→ erfordert Admin-API-Access-Token mit `write_products` und `write_customers` Scopes.

## 8. Verifikation nach Anlage

1. Im Admin → Products → ein beliebiges Produkt öffnen → unten in der Sidebar tauchen die neuen Metafield-Felder auf (mit Default-Werten).
2. Im Theme: `{{ product.metafields.brandnooz.edition_type }}` rendert (leer bei nicht-befüllten Werten).
3. Storefront-API-Check: `https://devbrandnooz-bbcqxywm.myshopify.com/api/2024-04/products.json` enthält die Metafields, wenn `storefront: true`.

## 9. Beispiel-Werte für 5 Beispiel-Boxen

> Status: **Template** — wird befüllt sobald die 50 Produkt-Samples aus S2-T02 im Dev-Shop sind. Bis dahin als Mapping-Vorlage nutzbar.

| Beispiel-Edition | edition_type | box_contents (Anzahl) | target_value | alcohol_subst | parcel_station |
| --- | --- | --- | --- | --- | --- |
| Classic Adventskalender 2025 | `LimitedEdition` | 24 | 80 EUR | true | true |
| Classic Box (RecurringEdition) | `RecurringEdition` | — (pro Version) | 35 EUR/Box | true | true |
| Wellness Winter Box 2025 | `LimitedEdition` | 8 | 60 EUR | false | true |
| Cool Box Trio (Edition mit `box_type=cool`) | `LimitedEdition` | pro Lieferung 8 | 35 EUR/Box | true | true |
| Niceria Snack Box | `External::RecurringVersion` | 6 | 25 EUR | false | false |

## 10. Workshop-Open-Punkte

1. **Currency**: ist EUR korrekt für alle 5 Märkte (DE/AT/CH/FR/IT)? Shopify Markets übernimmt Konversion, aber Default-Currency muss klar sein.
2. **`reliability_score` / `fraud_score`-Werte-Bereich**: A–F als String, oder lieber 0–100 Integer für quantitative Auswertung?
3. **`legacy_customer_id`-Vereinheitlichung**: Brandnooz-IDs und Niceria-IDs überschneiden sich evtl. — Unique-Constraint nötig?
4. **`utm_snapshot` als JSON oder als separate single_line_text_field-Felder?** JSON ist flexibler, Reporting-Tools wie Tableau kommen besser mit separaten Spalten klar.
5. **Migration-Reihenfolge**: Definitions erstellen → Sample-Produkt importieren → Werte testen — oder erst Produkte, dann Definitions? Empfehlung: Definitions zuerst (Reihenfolge in `metafields-bulk-create.csv` reflektiert das).
6. **App-Konflikte**: Loyalty Lion und Seal Subscriptions schreiben eigene Metafields (`loyaltylion.*`, `seal.*`). Sicherstellen, dass unsere `brandnooz.loyalty_balance_cache` nicht mit Loyalty-Lion-eigenem Feld kollidiert.

## 11. Verweise

- [`../old-system/mapping-spec.md`](../old-system/mapping-spec.md) — Original-Mapping aus S1-T01 (referenziert hier konkretisiert)
- [`../old-system/variants-mapping.md`](../old-system/variants-mapping.md) — Variant-Mapping (S1-T05)
- [`samples/metafields-bulk-create.csv`](samples/metafields-bulk-create.csv) — Matrixify-Import-Template
- Shopify-Doku Metafields: <https://shopify.dev/docs/apps/build/custom-data/metafields>
- Sprint-Plan Tickets: S2-T03 (dieses Ticket), S2-T05 (Voll-Import nutzt diese Definitions)
