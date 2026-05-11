# Variants-Mapping: Alt-System → Shopify

> Sprint S1-T05 (2026-05-11). Konkretes Mapping anhand zweier Beispiel-Editionen aus dem Alt-System auf Shopify-Product+Variants+SellingPlans.

## 1. Was sind „Varianten" im Alt-System?

Im Brandnooz-Alt-System gibt es **drei verschiedene Konzepte**, die alle für Shopify-Variants relevant sind:

1. **Vermarktungs-Variant**: pro Edition gibt es **mehrere `BoxOffer`s** (Einmalkauf, monatliches Abo, 6-Monate, 12-Monate-Prepaid, Cool-Box-Trio, Geschenk, Prime-only, Newbie-Rabatt, …).
2. **Inhalts-Variant**: `Edition.alkohol_substitutable` erlaubt es Kunden, beim Add-to-Cart zu wählen ob die Box **mit oder ohne Alkohol-Inhalt** geliefert wird (Slot-Tausch).
3. **Restriction-Variant**: Offer-Felder wie `restricted_to_prime_customers`, `restricted_to_new_customers`, `restricted_to_none_subscribers` schränken Sichtbarkeit nach Customer-Tags ein.

Standard-Shopify hat dafür drei Werkzeuge:
- **Variants** (max. 100 pro Product, mit bis zu 3 Options)
- **Selling Plans** (Abo-Frequenzen + Pricing-Anpassung)
- **Cart-Properties** (Customer-Wahl, die das Product nicht ändert)

## 2. Beispiel 1: Classic Adventskalender 2025 (LimitedEdition)

Vollständiges JSON-Sample: [`samples/edition-classic-adventskalender-2025.json`](samples/edition-classic-adventskalender-2025.json).

### 2.1 Alt-System-Struktur
- **1 Edition** „Classic Adventskalender 2025" (`type=LimitedEdition`, `alkohol_substitutable=true`)
- **4 BoxOffers** für diese Edition: Einmalkauf, Geschenk, Prime-Vorteil, Goodnooz-Charity-Bundle (2er)
- **1 Supplement** Geschenk-Verpackung (Optional-Add-On)

### 2.2 Shopify-Mapping

```
Product "Classic Adventskalender 2025"
├── product_type: "Box"
├── vendor: "brandnooz"
├── tags: ["box-standard", "limited-edition", "advent-2025"]
├── Metafields:
│   ├── brandnooz.edition_type:                "LimitedEdition"
│   ├── brandnooz.box_contents:                [Product-Refs zu den 24 Slot-Inhalten]
│   ├── brandnooz.alcohol_substitutable:       true
│   ├── brandnooz.alcohol_substitution_map:    [{ slot: 4, with: ProductId(8804), without: ProductId(8814) }]
│   ├── brandnooz.target_value_of_goods:       80.00
│   ├── brandnooz.target_value_currency:       "EUR"
│   ├── brandnooz.initial_donation_cents:      100
│   ├── brandnooz.days_in_advance_lead:        14
│   └── brandnooz.delivery_dates:              ["2025-11-28", "2025-12-05"]
├── Variants (4):
│   ├── "Einmalkauf"
│   │     ├── price:                      49.90
│   │     ├── compare_at_price:           null
│   │     ├── inventory_quantity:         (sales_target - sold)
│   │     └── Metafields:
│   │           ├── brandnooz.offer_slug:                  "classic-adventskalender-2025-einmalkauf"
│   │           ├── brandnooz.noozie_point_reward:         50
│   │           ├── brandnooz.bullet_points:               [...3 strings...]
│   │           └── brandnooz.included_shipping_cents:     0
│   ├── "Geschenk"
│   │     ├── price:                      49.90
│   │     ├── Tags-via-Theme:             ["gift-offer"]
│   │     └── Cart-Property bei Add:      "personal_message" (max 280 Zeichen)
│   ├── "Prime-Vorteil"
│   │     ├── price:                      49.90
│   │     ├── compare_at_price:           54.90  (für 5 € Rabatt-Anzeige)
│   │     ├── Tags-via-Theme:             ["prime-only"]
│   │     └── Visibility:                 Customer-Tag-Check via Shopify Function
│   └── "Goodnooz-Charity 2er-Bundle"
│         ├── price:                      89.90
│         ├── inventory_policy:           "deny" (limitierter Bestand der Campaign)
│         └── Metafields:
│               ├── brandnooz.bundle_quantity:       2
│               ├── brandnooz.marketing_campaign:    "Goodnooz Charity 2025"
│               └── brandnooz.donation_type:         "donation_box"
```

### 2.3 Alkohol-Substitution

Wird **nicht als eigene Variant** abgebildet (würde die Variant-Anzahl pro Product verdoppeln). Stattdessen:

- **Cart-Property** beim Add-to-Cart: `alcohol_substitute = true/false`
- Theme-Logik zeigt Radio-Buttons „Mit Alkohol / Ohne Alkohol" wenn `Product.metafields.brandnooz.alcohol_substitutable == true`
- Fulfilment-System (Order-Webhook) prüft `line_item.properties.alcohol_substitute` und tauscht den entsprechenden Slot-Inhalt

→ Spart die Variant-Multiplikation, behält die UX.

## 3. Beispiel 2: Classic Box als RecurringEdition

Vollständiges JSON-Sample: [`samples/edition-recurring-classic-box.json`](samples/edition-recurring-classic-box.json).

### 3.1 Alt-System-Struktur
- **1 Edition** „Classic Box" (`type=RecurringEdition`, `interval=monthly`)
- **2 aktive Versions** (März 2026, April 2026) — das sind die konkreten ausgelieferten Boxen
- **5 BoxOffers** für die Edition: monatlich, 6-Monate, 12-Monate-Prepaid, Cool-Box-Trio (auf einer separaten Cool-Edition), Newbie-Rabatt

### 3.2 Shopify-Mapping

```
Product "Classic Box" (Master, hidden für nicht-Abonnenten)
├── product_type: "Subscription Box"
├── tags: ["box-classic", "recurring-edition", "subscription-available"]
├── Metafields:
│   ├── brandnooz.edition_type:           "RecurringEdition"
│   ├── brandnooz.interval:               "monthly"
│   ├── brandnooz.active_version:         ProductRef zu "Classic Box März 2026"
│   ├── brandnooz.alcohol_substitutable:  true
│   └── brandnooz.parcel_station_possible: true
├── Variants (5):
│   ├── "Monatliches Abo"  →  Selling Plan: "Classic-Monatlich"
│   │     ├── price:                     29.90
│   │     ├── selling_plan_group:        "classic-box-subscriptions"
│   │     ├── selling_plan_settings:
│   │     │     ├── billing_policy:      recurring (monatlich)
│   │     │     ├── delivery_policy:     recurring (monatlich)
│   │     │     └── min_cycles:          2  (minimum_versions_quantity)
│   │     └── Metafields:
│   │           ├── brandnooz.first_month_discount_cents:  200
│   │           └── brandnooz.noozie_point_reward:         30
│   ├── "6-Monate-Abo" →  Selling Plan: "Classic-Prepaid-6"
│   │     ├── price:                     165.00
│   │     ├── selling_plan_settings:
│   │     │     ├── billing_policy:      fixed (Prepaid)
│   │     │     ├── delivery_policy:     recurring monthly, cycle_limit: 6
│   │     │     └── pricing:             6× 27.50
│   │     └── Metafields:
│   │           └── brandnooz.savings_label:  "5 % günstiger"
│   ├── "Jahres-Vorauszahlung" →  Selling Plan: "Classic-Prepaid-12"
│   │     ├── price:                     329.00
│   │     ├── selling_plan_settings:     analog 12 Cycles
│   │     └── Metafields:
│   │           ├── brandnooz.savings_label:  "10 % günstiger"
│   │           └── brandnooz.birthday_box_at_month:  6
│   ├── "Cool Box Trio (Vorauskauf)" → siehe ADR-001
│   │     ├── price:                     79.90
│   │     ├── selling_plan_settings:
│   │     │     ├── billing_policy:      fixed (Prepaid)
│   │     │     ├── delivery_policy:     fixed cycles=3
│   │     │     └── Custom-Extension:    pin_point_dates_per_cycle (Seal Pro-Services)
│   │     └── Cart-Property:             pin_point_dates = [d1, d2, d3]
│   └── "Newbie-Rabatt (Erstkunde)"
│         ├── price:                     24.90
│         ├── compare_at_price:          29.90
│         ├── Tag-via-Theme:             ["new-customers-only", "non-subscribers-only"]
│         ├── Visibility:                Shopify-Function blockt für Customer mit Tag "subscriber"
│         └── Selling Plan:              wie "Monatliches Abo"
```

### 3.3 RecurringVersion (konkrete Monats-Box) als separate Produkte?

Frage: muss „Classic Box März 2026" ein eigenes Shopify-Product sein, oder ist es nur ein Metafield-Eintrag am Master?

| Option | Pro | Contra |
| --- | --- | --- |
| **A) Separates hidden Product pro Version** | Genaue Inhaltslisten + Reviews pro Monat möglich | 12+ neue Products pro Jahr, mehr Verwaltungs-Overhead |
| **B) Master mit Metafield-Liste der Versions** | Saubere Single-Source-of-Truth | Reviews pro Monat schwerer, Theme-Logik komplexer |

**Empfehlung A** (separates hidden Product) — passt zur Konzept-Doku-Mapping-Tabelle (Edition → Product 1:1).

## 4. Generalisierte Mapping-Regeln

| Alt-System | Shopify | Bedingung |
| --- | --- | --- |
| `Edition` | `Product` | immer 1:1 |
| `RecurringVersion` (von RecurringEdition) | hidden `Product` mit `parent` Metafield | Storefront-Theme rendert nur die Master-Edition |
| `BoxOffer` mit `duration=none` | `Variant` mit price | Einmalkauf |
| `BoxOffer` mit `duration=unlimited` | `Variant` + `SellingPlan` (recurring) | Reguläres Abo |
| `BoxOffer` mit `duration=limited` + `number_of_contained_versions=N` | `Variant` + `SellingPlan` (fixed, cycle_limit=N) | Prepaid-Abo |
| `BoxOffer` mit `purchasable.box_type=cool` | `Variant` + Custom Selling Plan + Pin-Point-Date-Cart-Property | Cool Box (siehe ADR-001) |
| `BoxOffer` mit `gift=true` | `Variant` mit Tag `gift-offer` + Cart-Property `personal_message` | Geschenk-Box |
| `BoxOffer` mit `restricted_to_*` | `Variant` + Theme-Visibility + Shopify Function | Customer-Tag-Check |
| `Offer.subscriber_discount_cents` | `SellingPlan.pricing_adjustment` ODER Customer-Tag-basierter Discount | Subscriber-Rabatt |
| `Offer.noozie_point_reward` | `Variant.metafield brandnooz.noozie_point_reward` (Integer) | Loyalty-Lion-API-Trigger pro Variant |
| `Edition.alkohol_substitutable` | Cart-Property `alcohol_substitute` (Boolean) + Product-Metafield Substitution-Map | Slot-Tausch im Fulfilment |
| `Edition.box_contents` (Slots → Products) | `Product.metafield brandnooz.box_contents` (List of Product References) | Box-Inhalts-Anzeige |
| `Edition.delivery_dates` | `Product.metafield brandnooz.delivery_dates` (List of Dates) | Liefertermin-Picker |
| `Offer::Supplement` | optionales separates `Product` + Bundles-App ODER Cart-Add-on | Geschenk-Verpackung etc. |
| `MarketingCampaign` | Tag + Metafield + Shopify-Discount | Campaign-Inventory via Campaign-Tag-Aggregation |

## 5. Hard Limits aufpassen

- **Shopify-Variant-Limit: 100 pro Product.** Bei BoxOffers mit > 100 Vermarktungs-Varianten (theoretisch möglich bei Multi-Campaign + Multi-Channel) müsste das via mehrere Products gelöst werden. Aktuell: max. 5–6 BoxOffer pro Edition realistisch → unkritisch.
- **3 Options pro Product.** Wir nutzen nur 1 Option („Variant-Name"), bleibt im Limit.
- **Selling Plans pro Product: praktisch unbegrenzt**, aber für UX-Gründe lieber ≤ 5 pro Variant.

## 6. Migrations-Vorgehen (für Sprint S2)

1. **Export aus Alt-System:** SQL-Query liefert Edition + zugehörige BoxOffers + Supplements als JSON-Sample (wie hier).
2. **Mapping-Skript:** Transformiert JSON-Sample in Matrixify-CSV-Format (Product + Variants + Metafields + Selling-Plans).
3. **Import in Dev-Shop:** Matrixify lädt CSV hoch, Shopify erzeugt Products. Manual-Check via 50-Stichprobe.
4. **Validierung:** Theme rendert PDP korrekt, Variant-Auswahl funktioniert, Cart-Properties speichern Alkohol-Wahl, Selling-Plan-Auswahl bietet richtige Frequenzen.

## 7. Workshop-Open-Punkte

1. **RecurringVersion**: separate Products (Empfehlung A) oder Metafield-Liste (Option B) — final entscheiden vor S2.
2. **Bundle-Offers** (2er-Pack-Goodnooz): als eigene Variant ODER als Bundles-App-Produkt — App-Auswahl entscheidend.
3. **Alkohol-Substitution-Fulfilment**: Wer pickt das `line_item.properties.alcohol_substitute` ab? MGT-Portal-Webhook oder Easy-DHL-Extension oder manuell?
4. **`restricted_to_*` Enforcement**: Shopify Functions sind Plus-only — Alternative für Non-Plus?
5. **Selling-Plan-First-Month-Discount**: `discount_applies_to_first_month_only` ist Shopify-Standard-Feature?
6. **Newbie-Rabatt** (`restricted_to_new_customers`): wie definiert sich „neu"? Customer ohne Bestellung? Ohne aktives Abo?
7. **`Edition.parcel_station_possible`**: wie wird das im Checkout abgefragt? Shopify-Standard kennt keine Packstation-Differenzierung.
8. **Image-Mapping** (`closed_box_image` + `opened_box_image`): beide als Product.images übernehmen, oder eine als featured + eine als „opened-state" Metafield?

## 8. Verweise

- Vollständige Samples: [`samples/edition-classic-adventskalender-2025.json`](samples/edition-classic-adventskalender-2025.json), [`samples/edition-recurring-classic-box.json`](samples/edition-recurring-classic-box.json)
- Allgemeines Mapping: [`mapping-spec.md`](mapping-spec.md)
- Datenmodell: [`data-model.md`](data-model.md)
- Cool-Box-ADR: [`../architecture/adr-001-cool-box.md`](../architecture/adr-001-cool-box.md)
- Sprint-Plan Tickets: S2-T01 (Matrixify-Setup), S2-T02 (Sample-Import 50 Produkte), S2-T05 (Voll-Produkt-Import 5.911 Produkte)
