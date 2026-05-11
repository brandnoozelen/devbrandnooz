# Alt-System: Datenmodell `Edition` / `BoxOffer` / `ProductOffer`

> Quelle: `~/Desktop/brandnooz-portal-readonly/` (read-only Klon des Live-Shop-Repos `kashyap-Brandnooz/brandnooz-portal`, Rails-Anwendung). Stand 2026-05-09.
>
> Dieses Dokument beschreibt **Konzepte und Beziehungen** des Alt-Systems. Kein Code wird 1:1 übernommen — das hier ist die Vorarbeit für das Mapping nach Shopify (siehe `mapping-spec.md`).

## 1. Übersicht

Das Alt-System unterscheidet zwischen **Inhalts-Objekten** (was wird angeboten?) und **Angebots-Objekten** (zu welchen Konditionen?).

- **Inhalt:** `Edition` (Box-Produkt: ein konkreter Adventskalender, ein Wellness-Box-Jahrgang) **oder** `Product` (Einzelprodukt).
- **Angebot:** `Offer` (Single Table Inheritance, kurz STI). Konkrete Klassen sind `BoxOffer` (für Editionen), `ProductOffer` (für Einzelprodukte), `AmazonOffer` (Amazon-Channel).

Jedes Angebot zeigt polymorph (`purchasable_type` + `purchasable_id`) auf seinen Inhalt.

## 2. ER-Diagramm

```mermaid
erDiagram
  EDITION ||--o{ BOX_OFFER : "1 Edition hat n BoxOffer (purchasable)"
  EDITION ||--o{ SLOT : "Box-Inhalt als Slots"
  SLOT }o--o{ ITEM : "Slot-Items"
  ITEM ||--|| PRODUCT : "verweist auf Produkt"
  EDITION ||--o{ DELIVERY_DATE : "Liefer-Termine pro Edition"
  EDITION ||--o| EDITION_UPGRADE : "optionales Upgrade"
  EDITION }|..|| PROJECT_MANAGER : "managed by"
  EDITION ||--o{ EDITION_RATING : "Bewertungen"
  PRODUCT ||--o{ PRODUCT_OFFER : "1 Product hat n ProductOffer (purchasable)"
  PRODUCT }|--|| BRAND : "gehört zu Marke"
  PRODUCT }|--|| CATEGORY : "Kategorie"
  OFFER ||--o{ ORDER_ITEM : "wird bestellt"
  OFFER ||--o{ SUPPLEMENT : "optionale Zugaben"
  OFFER }o--|| MARKETING_CAMPAIGN : "optional Kampagne"
  OFFER ||--o{ VOUCHER : "Gutschein-System"
  BOX_OFFER ||..|| OFFER : "STI (type=BoxOffer)"
  PRODUCT_OFFER ||..|| OFFER : "STI (type=ProductOffer)"
  AMAZON_OFFER ||..|| OFFER : "STI (type=AmazonOffer)"

  EDITION {
    string  type           "LimitedEdition / RecurringEdition / RecurringVersion / External::RecurringVersion"
    string  name
    string  slug           "Friendly ID"
    integer parent_id      "für RecurringVersion: Parent-RecurringEdition"
    string  box_type       "standard / classic / wom"
    integer interval       "monthly / bi_monthly / custom"
    date    starts_on
    date    ends_on
    date    available_on
    date    cancellable_until
    integer base_price_cents
    integer cost_cents
    integer target_value_of_goods_cents
    integer minimum_value_cents
    integer sales_target_volume
    integer sold_amount
    string  due_date_rule  "z.B. 'immediately' / '14' (Tage vor Liefertermin)"
    integer initial_donation_cents
    integer donation_per_box_cents
    bool    parcel_station_possible
    bool    delivery_date_selectable
    bool    activated
    bool    mergeable
    bool    alcohol_substitutable
    integer days_in_advance_for_parcel_list_creation
    string  closed_box_image
    string  opened_box_image
    integer external_id    "Kopplung zu Niceria/Amazon"
    integer product_test_id
    integer project_manager_id
    text    parcel_customer_tags  "serialized Array"
    string  week_for_main_shipping
    integer day_for_main_shipping
    string  adwords_tracking_label
  }

  OFFER {
    string  type            "BoxOffer / ProductOffer / AmazonOffer (STI)"
    string  name
    string  slug
    string  purchasable_type "Edition / Product"
    bigint  purchasable_id
    integer price_cents
    string  duration         "none / unlimited / limited"
    integer number_of_contained_versions "Prepaid: 12 für Jahres-Abo etc."
    integer minimum_versions_quantity
    bool    allow_subscriber_discount
    integer subscriber_discount_cents
    bool    discount_applies_to_first_month_only
    bool    restricted_to_new_customers
    bool    restricted_to_none_subscribers
    integer included_shipping_charge_cents
    integer noozie_point_reward
    integer sales_volume
    integer sold_amount
    date    starts_on
    date    ends_on
    date    published_on
    bigint  marketing_campaign_id
    bigint  edition_upgrade_id
    bool    gift
    string  donation_type    "donation_box / donated_box"
    bool    donation_box
    text    donation_text
    bool    has_landing_page
    string  meta_title
    text    meta_description
    string  canonical_tag
    bool    noindex
    string  promotion_scheme
    string  utm_source
    string  utm_medium
    string  utm_campaign
    string  tracking_token
    string  provider_reference
    text    provider_data
  }

  PRODUCT {
    string  type
    string  name
    string  slug
    integer brand_id
    integer category_id
    integer value_cents
    string  package_sizes
    string  manufacturer
    string  ean_code
    string  group
    string  tastes_like
    date    available_on
    date    published_on
    bigint  product_test_id
    string  provider_reference
    jsonb   rating_by_dimensions
    float   rating
    float   recommendation_percentage
  }
```

## 3. Klassen-Hierarchie

### 3.1 `Edition` (`app/models/edition.rb`, 175 Zeilen)

STI-Hierarchie über `type`-Spalte:

| Type | Bedeutung |
| --- | --- |
| `LimitedEdition` | Einmaliger Verkauf (z. B. „Classic Adventskalender 2025") |
| `RecurringEdition` | Abo-Vorlage (z. B. „Wellness-Box-Abo") — sammelt mehrere `RecurringVersion`s |
| `RecurringVersion` | Konkrete Ausgabe einer `RecurringEdition` (z. B. „Wellness-Box März 2026"), `parent_id` → RecurringEdition |
| `External::RecurringVersion` | Edition aus Schwester-Shop (Niceria) |

**Kern-Beziehungen:**
- `has_many :offers, class_name: 'BoxOffer', foreign_key: 'purchasable_id'` — die Edition wird über BoxOffer verkauft (n BoxOffer pro Edition, weil eine Edition mehrere Vermarktungsformen haben kann).
- `has_many :slots → has_many :items, through: :slots → has_many :products, through: :items` — Box-Inhalt: jede Slot ist eine „Position" in der Box, jede Item verweist auf ein Product.
- `has_many :delivery_dates` — Edition hat mehrere fixe Liefertermine (für Cool-Box-Pin-Point-Date kritisch).
- `has_many :ratings (Edition::Rating)` — Bewertungen pro Kunde.
- `belongs_to :edition_upgrade` — optionales Upgrade-Modell für Subscription-Wechsel.

**Wichtige Methoden:**
- `sellable_amount` — `sales_target_volume - sold_amount`, gecapped auf 12.000.
- `next_delivery_date` / `displayable_delivery_dates` — Logik wann eine Box geliefert werden kann (mit `days_in_advance_for_parcel_list_creation` als Vorlauf).
- `due_date(delivery_on)` — Berechnet Zahlungsfrist relativ zum Liefertermin (`due_date_rule = 'immediately'` oder X Tage vorher).

### 3.2 `BoxOffer` (`app/models/box_offer.rb`, 207 Zeilen)

Erbt von `Offer`. Vermarktet **eine Edition**.

**Verkaufs-Mechaniken über `duration`:**
- `none` — Einmalkauf einer Box
- `unlimited` — fortlaufendes Abo (monatlich/zweimonatlich)
- `limited` — befristetes Abo (z. B. 6 Monate)

**Prepaid:** `number_of_contained_versions` — wenn gesetzt, ist es ein Vorauskauf für mehrere Versionen (z. B. Jahres-Abo = 12). Kombiniert mit der `RecurringEdition` als purchasable.

**Subscriber-Discount:** `allow_subscriber_discount` + `subscriber_discount_cents` — bestehende Abonnenten zahlen weniger. `discount_applies_to_first_month_only` schränkt das ein.

**Marketing:**
- `marketing_campaign_id` — Kampagnen-Kontext (Banner, UTM-Tracking)
- `utm_*` + `tracking_token` — eingebaute UTM-Übergabe
- `noozie_point_reward` — Treuepunkte, die beim Kauf vergeben werden

**Voucher-System:**
- `has_many :vouchers, class_name: 'Voucher::Offer'` — der BoxOffer kann Gutscheine generieren
- `has_many :order_vouchers, class_name: 'Voucher::Order'` — Gutscheine, die in Bestellungen eingelöst werden

**Restrictions:** `restricted_to_new_customers`, `restricted_to_none_subscribers`, `restricted_to_prime_customers` (im Parent `Offer`).

### 3.3 `ProductOffer` (`app/models/product_offer.rb`, 65 Zeilen)

Erbt von `Offer`. Vermarktet **ein Einzelprodukt** im „Shop"-Bereich (nicht Box).

- `belongs_to :product` (polymorph `purchasable`)
- `sales_volume` ist hier ein **Hard-Bestandslimit** (`sellable_amount = sales_volume - sold_amount`)
- `included_shipping_charge` ist immer `Money.new(0)` (keine Versand-Inklusion bei Einzelprodukten)
- Validierung: `uniqueness_of_the_product_offer` — kein Duplikat-Offer mit gleichen `supplements` für dasselbe Produkt
- Hat **keine Subscription-Logik**, kein `duration`, kein `number_of_contained_versions`

### 3.4 `Offer` Parent (`app/models/offer.rb`)

Gemeinsame Basis:
- Polymorphe `purchasable` (Edition oder Product)
- `acts_as_list` → `position`-Sortierung
- `friendly_id :name, use: [:history]` → URL-Slug-Persistenz auch nach Rename
- `LOCKED_ATTRIBUTES` — sobald ein Offer Käufer hat, dürfen Preis-, Zeit- und Subscription-Felder nicht mehr geändert werden
- Custom Errors: `NewCustomerRestrictionViolationError`, `PrimeCustomerRestrictionViolationError`, `StockInsufficentError`
- `include VariantProcessor` — Logik für Varianten-Erkennung beim Order-Item

## 4. Datenvolumen (aus Konzept-Doku Kapitel 5.2)

| Entität | Bestand |
| --- | --- |
| Editionen | 1.103 |
| BoxOffers (aktiv) | 155 |
| BoxOffers (historisch) | 2.842 |
| ProductOffers | 870 |
| Produkte (Einzelprodukte) | 5.911 |

## 5. Verwandte Modelle (für Mapping wichtig)

Im Live-Shop existieren rund um die drei Kern-Modelle weitere Klassen, die im Mapping berücksichtigt werden müssen:

- `Brand` — Marke (Vendor in Shopify)
- `Category` — interne Produkt-Kategorie
- `EditionUpgrade` — Wechsel-Modell zwischen Editionen
- `LimitedEdition` (STI-Variante)
- `Offer::Supplement` — Zugabe zu einem Offer (z. B. Geschenk-Verpackung)
- `Offer::CrossSelling` — Cross-Sell-Empfehlung
- `Offer::SneakPeek` — Vorschau-Bild für kommende Editionen
- `OfferImage` — Bilder pro Offer (Overview + Detail)
- `OfferVideo` — Video pro BoxOffer
- `OfferRating` — Bewertung pro Offer
- `Voucher::Offer` / `Voucher::Order` — Gutschein-System
- `DeliveryDate` — Lieferdatum pro Edition
- `BoxCounter` — Bestandszähler pro Edition
- `MarketingCampaign` — Kampagnen-Wrapper
- `ProductTest` — Testpaket-Programm
- `Slot` + `Item` — Box-Inhalt-Struktur

Der vollständige Stand der `editions`-Tabelle hat 41 Spalten, die `offers`-Tabelle 57 Spalten — beide mit substantieller Komplexität, die im Shopify-Modell auf Variants + Selling Plans + Metafields aufgeteilt werden muss.

## 6. Verweise

- Live-Shop-Klon: `~/Desktop/brandnooz-portal-readonly/` (Push deaktiviert, siehe `feedback_repo_push_policy.md`)
- Mapping nach Shopify: [`mapping-spec.md`](mapping-spec.md)
- Konzept-Doku Kap. 4 „Produktdatenmodell — Mapping alt zu Shopify"
- Sprint-Plan Tab `6_Glossar` für Begriffe (Edition, BoxOffer, ProductOffer, Noozie, Cool Box, AK, MGT-Portal, MVP, PAN)
