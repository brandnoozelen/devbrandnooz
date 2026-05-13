# Mapping-Spezifikation: Alt-System → Shopify

> Übersetzt das Alt-System-Datenmodell (siehe [`data-model.md`](data-model.md)) auf das Shopify-Datenmodell. Pro Feld: Alt-Quelle → Shopify-Ziel → Transformations-Logik.
>
> **Status:** Erste Mapping-Iteration aus Sprint S1-T01. Offene Punkte sind unten gesammelt — Workshop-Klärung nötig.

## 1. Konzept-Mapping (High Level)

| Alt | Shopify | Begründung |
| --- | --- | --- |
| `Edition` (Box) | `Product` (mit `product_type` = „box") | Eine Edition ist aus Shopify-Sicht ein verkaufbares Produkt mit Varianten |
| `Edition` Box-Inhalt (`Slot → Item → Product`) | `Metafield` (List of References) | Inhaltslisten sind komplex und passen nicht in Variant-Optionen |
| `BoxOffer` (Vermarktung einer Edition) | `Variant` der Edition + `SellingPlan` | Eine Edition kann mehrere Verkaufsformen haben (Einmalkauf, monatliches Abo, Jahres-Vorauskauf) — das sind Variants oder Selling Plans |
| `BoxOffer` mit `number_of_contained_versions` (Prepaid) | `SellingPlan` mit `billing_policy: prepaid` | Standard-Shopify-Subscription-Pattern für Vorauskäufe |
| `BoxOffer` mit `gift = true` | Variant mit `Tag = gift` + Custom-Property im Cart | Geschenk-Boxen brauchen Empfänger-Adresse + Personal-Message |
| `BoxOffer` Cool-Box-Vorauskauf | **Custom-Logik** (Custom-App ODER Liquid+Drafts) | Pin-Point-Date pro Lieferung gibt es in Shopify nicht out-of-the-box — ADR-001 (separat) |
| `ProductOffer` (Einzelprodukt) | `Variant` eines Einzel-Produkts oder `DiscountCode` | Bei reiner Preis-Aktion: DiscountCode statt Variant |
| `Product` (Einzelprodukt) | `Product` 1:1 | Direkt-Mapping |
| `Brand` | `Vendor` + optional `Collection` | Vendor-Filter + Brand-Story-Seite |
| `Category` | `Tag` (intern) oder `Collection` (wenn Kunden-sichtbar) | Smart Collections nach Tag |
| `DeliveryDate` | `Metafield` auf Product/Variant + ggf. App | Pin-Point-Dates für Cool-Box |
| `EditionUpgrade` | `Selling Plan`-Wechsel via Seal Subscriptions | App-spezifisch |
| `MarketingCampaign` | `Discount` + `Tag` + UTM auf Order | UTM-Tags landen am Order-Datensatz |
| `Voucher::Offer` / `Voucher::Order` | `Discount Code` oder Loyalty-Lion-Reward | Migration via Discount-Code-Bulk-Import |
| `Offer::Supplement` | `Variant Add-on` (z. B. via Bundles-App) ODER `Cart-Property` | Zugaben |
| `Offer::CrossSelling` | `Product Recommendations` (native) oder App | Standard-Shopify-Feature |
| `OfferImage` / `OfferVideo` | `Product Media` | Direkt-Mapping |
| `OfferRating` | Reviews-App (Migration via CSV, Anbieter TBD) | Bewertungs-App — S5-T06 pausiert, Anbieter-Entscheidung offen |
| `noozie_point_reward` | Loyalty Lion Earning Rule | Treuepunkte pro Produkt-Kauf |
| `BoxCounter` | Shopify Inventory (`inventory_quantity`) + `sales_target_volume` als Metafield | Standard-Inventory |
| `ProductTest` | Custom-App oder Form-Builder | Separate Sprint S9 |

## 2. Feld-Mapping (Detail) — Tabelle `editions`

| Alt-Feld | Shopify-Ziel | Logik |
| --- | --- | --- |
| `name` | `Product.title` | Direkt |
| `slug` | `Product.handle` | Direkt; Redirect-Map für alte Slugs aus `friendly_id_slugs`-Tabelle |
| `type` (`LimitedEdition` / `RecurringEdition` / `RecurringVersion`) | `Product.product_type` oder `Metafield.brandnooz.edition_type` | **OPEN:** Trennung zwischen Single-Box (LimitedEdition) und Abo-Vorlage (RecurringEdition) — Shopify hat kein direktes Pendant. Vorschlag: `product_type = 'box'` für alle, Unterscheidung via Metafield |
| `parent_id` (RecurringVersion → RecurringEdition) | `Metafield.brandnooz.parent_edition` (Product-Reference) | RecurringVersion verweist auf Parent-Abo |
| `box_type` (`standard` / `classic` / `wom`) | `Tag` (`box-classic`, `box-wom`) + `Metafield` | Wenig Filter-relevant, eher intern |
| `interval` (`monthly` / `bi_monthly` / `custom`) | `SellingPlan.interval` | Direkt auf Selling-Plan-Frequenz |
| `starts_on` / `ends_on` | `Product.published_at` / Custom-Logik via Shopify Flow | Verkaufs-Zeitfenster |
| `available_on` | `Metafield.brandnooz.available_on` | Erstauslieferungs-Datum |
| `cancellable_until` | `Metafield.brandnooz.cancellable_until` | Stichtag für Abo-Kündigung |
| `base_price_cents` | `Variant.price` | Konvertiert nach EUR |
| `cost_cents` | `Variant.cost_per_item` | Einkaufspreis (Shopify Plus-Feature) |
| `target_value_of_goods_cents` | `Metafield.brandnooz.target_value_of_goods` | Warenwert-Versprechen an Kunden |
| `minimum_value_cents` | `Metafield.brandnooz.minimum_value` | Mindestwert-Garantie |
| `sales_target_volume` | `Metafield.brandnooz.sales_target_volume` | Verkaufsziel pro Edition |
| `sold_amount` | Shopify Order-Aggregation + `Metafield.brandnooz.sold_amount` (Migrations-Snapshot) | Historische Verkaufszahl wird einmalig migriert, danach aus Orders berechnet |
| `due_date_rule` | `Metafield.brandnooz.payment_due_rule` | Zahlungsfrist-Logik — **OPEN** ob in Shopify nativ abbildbar |
| `alcohol_substitutable` | `Tag` `alcohol-substitutable` | Compliance-Flag |
| `parcel_station_possible` | `Metafield.brandnooz.parcel_station_possible` (Boolean) | Erlaubt DHL-Packstation als Lieferadresse |
| `delivery_date_selectable` | `Metafield.brandnooz.delivery_date_selectable` (Boolean) | Kunde kann Liefertermin wählen |
| `mergeable` | `Metafield.brandnooz.mergeable` (Boolean) | Versand-Konsolidierungs-Flag |
| `initial_donation_cents` | `Metafield.brandnooz.donation_initial_cents` | Spende beim ersten Versand |
| `donation_per_box_cents` | `Metafield.brandnooz.donation_per_box_cents` | Spende pro versandter Box |
| `closed_box_image` / `opened_box_image` | `Product.images[]` | Erst-Bild = closed_box |
| `rating_by_dimensions` (JSONB) | Reviews-App-Aggregat (Migration, Anbieter TBD) | Bewertungs-System wechselt |
| `average_rating` | Reviews-App `avg_rating` (Anbieter TBD) | Wie oben |
| `days_in_advance_for_parcel_list_creation` | `Metafield.brandnooz.parcel_list_lead_days` | Fulfilment-Vorlauf |
| `adwords_tracking_label` | `Metafield.brandnooz.adwords_label` | Marketing-Reporting |
| `weight` | Sortier-Gewicht in `Collection.sort_order` (Pseudo) | **OPEN:** Custom Liquid für Smart-Sort |
| `external_id` | `Metafield.brandnooz.external_id` | Verknüpfung zu Niceria/Amazon |
| `sold_amount`, `week_for_main_shipping`, `day_for_main_shipping` | `Metafield.brandnooz.shipping_*` | Fulfilment-Konfiguration |
| `parcel_customer_tags` (Array) | `Metafield.brandnooz.parcel_customer_tags` (Liste) | Customer-Tagging beim Versand |
| `project_manager_id` (User) | `Metafield.brandnooz.project_manager` (User-Reference) | **OPEN:** Shopify-Staff oder Custom-Liste |
| `closed_box`/`opened_box` (ActiveStorage) | `Product.images` | Migration via Matrixify + Asset-Download |
| `delivery_dates` (1:n Tabelle) | `Metafield.brandnooz.delivery_dates` (Liste von Datums) ODER App | Mehrere fixe Liefertermine pro Edition |
| `slots → items → products` (Box-Inhalt) | `Metafield.brandnooz.box_contents` (List of Product References) | Box-Inhaltsliste — **OPEN** ob über Bundles-App eleganter |

## 3. Feld-Mapping (Detail) — Tabelle `offers` (BoxOffer & ProductOffer)

| Alt-Feld | Shopify-Ziel | Logik |
| --- | --- | --- |
| `type` (BoxOffer/ProductOffer/AmazonOffer) | `Tag` + Logik im Theme | STI wird zur Tag-basierten Klassifikation |
| `name` | `Variant.option1` (Variant-Name) | Z. B. „1× Box", „Abo monatlich", „Abo Jahres-Vorauszahlung" |
| `slug` | `Metafield.brandnooz.offer_slug` + Redirect-Map | Permalinks |
| `purchasable_type` + `purchasable_id` | (implizit über Parent-Product) | Nicht in Variant nötig, weil Variant gehört zu Product = Edition/Product |
| `price_cents` | `Variant.price` | Konvertiert nach EUR |
| `duration` (`none`/`unlimited`/`limited`) | `SellingPlan.billing_policy` (`fixed` / `recurring`) | `none` = kein Plan, `unlimited` = recurring, `limited` = fixed mit `cycle_limit` |
| `number_of_contained_versions` | `SellingPlan.delivery_policy.cycles` (für Prepaid) | Vorauskauf von N Lieferungen |
| `minimum_versions_quantity` | `SellingPlan.delivery_policy.min_cycles` | Minimum-Bindungsfrist |
| `allow_subscriber_discount` | `Tag` `subscriber-discount-eligible` + Theme-Logik | **OPEN:** Discount-Logik via Function oder Loyalty Lion |
| `subscriber_discount_cents` | `Metafield.brandnooz.subscriber_discount_cents` | Preisrabatt für bestehende Abonnenten |
| `discount_applies_to_first_month_only` | `Metafield.brandnooz.discount_first_month_only` | Booster für Erst-Käufer |
| `restricted_to_new_customers` | `Tag` `new-customers-only` + Customer-Tag-Check (Shopify Function) | **OPEN:** umsetzbar mit Shopify Functions oder Validation Rules |
| `restricted_to_none_subscribers` | `Tag` `non-subscribers-only` + Function | Wie oben |
| `restricted_to_prime_customers` | `Tag` `prime-only` + Customer-Tag-Check | Mitgliedschafts-Restriktion |
| `included_shipping_charge_cents` | `Metafield.brandnooz.included_shipping_cents` ODER `Shipping Rate` | Inklusiv-Versand-Modell |
| `noozie_point_reward` | Loyalty Lion Earning Rule pro Produkt | Treuepunkte beim Kauf |
| `sales_volume` | `Variant.inventory_quantity` (für ProductOffer) ODER `Metafield.brandnooz.sales_volume` (für BoxOffer-Sales-Target) | **OPEN:** trennen je nach Offer-Typ |
| `sold_amount` | aus Orders aggregiert + Migrations-Snapshot | Wie oben bei Edition |
| `starts_on` / `ends_on` | `Variant.published_at` + Discount-Validität | Verkaufs-Zeitfenster |
| `published_on` | `Variant.published_at` | Direkt |
| `marketing_campaign_id` | `Discount.id` oder UTM-Tracking auf Order | Kampagnen-Zuordnung |
| `edition_upgrade_id` | `Metafield.brandnooz.upgrade_path` | Upgrade-Wechsel |
| `gift` | `Tag` `gift-offer` + Cart-Property | Geschenk-Modus mit Empfänger-Adresse |
| `donation_type` (`donation_box` / `donated_box`) | `Tag` + `Metafield.brandnooz.donation_*` | Spenden-Box (Customer spendet) vs. Donated-Box (Brandnooz spendet) |
| `donation_box`, `donation_text` | `Metafield.brandnooz.donation_text` | Spendenhinweis im PDP |
| `personal_message` (`personal_message_text`) | Cart Property (`Geschenkbotschaft`) | Geschenk-Botschaft |
| `provider_reference` / `provider_data` | `Metafield.brandnooz.provider_*` | Externe-System-Kopplung |
| `show_brandnooz_offering` etc. | `Metafield.brandnooz.show_*` (Booleans) | PDP-Display-Flags |
| `meta_title` / `meta_description` | `Variant.seo.title` / `Variant.seo.description` (auf Product-Level) | SEO |
| `canonical_tag` | Theme-Logik (`<link rel="canonical">`) | Anti-Duplicate-Content |
| `noindex` | `Metafield.brandnooz.noindex` + `robots.txt`-Hint | SEO |
| `headline2`, `bullet_point_1..4` | `Metafield.brandnooz.landing_page_content` (JSON) | Landing-Page-Texte |
| `background_color`, `h1_color`, etc. | `Metafield.brandnooz.theme_overrides` | Per-Offer-Branding |
| `show_on_refer_a_friend` | `Tag` `refer-a-friend` | Empfehlungs-Listing |
| `promotion_scheme` | `Metafield.brandnooz.promotion_scheme` | Aktions-Typ-Kennzeichen |
| `utm_source`, `utm_medium`, ..., `tracking_token` | URL-Parameter beim Add-to-Cart → `cart.note` oder `cart_attribute` → `Order.note_attributes` | Standard-UTM-Tracking |
| `image` | `Variant.image` | Direkt |
| `position` | `Variant.position` | Sortierung |
| `has_landing_page` | `Metafield.brandnooz.has_landing_page` | Steuert Custom-Page-Rendering |
| `alt_text` | `Image.alt` | A11y |
| `video_title`, `video_description` | via `OfferVideo`-Model → `Metafield.brandnooz.video` (mit URL + Title) | Hero-Video pro PDP |
| `LOCKED_ATTRIBUTES` (Ruby-seitig) | **OPEN:** Shopify hat kein direktes Pendant; Flow oder Validation-App | Editier-Schutz nach erstem Verkauf |

## 4. Feld-Mapping (Detail) — Tabelle `products`

| Alt-Feld | Shopify-Ziel | Logik |
| --- | --- | --- |
| `name` | `Product.title` | Direkt |
| `slug` | `Product.handle` | Redirect-Map für alte Slugs |
| `type` (STI) | `Tag` oder `product_type` | **OPEN:** Welche Typen gibt's? Bekannt: `Product`, ggf. Sub-Klassen |
| `brand_id` | `Vendor` | Brand-Name als Vendor-String |
| `category_id` | `Tag` + `Collection` (wenn Kunden-sichtbar) | Smart Collection per Tag |
| `value_cents` | `Variant.compare_at_price` | Listenpreis |
| `package_sizes` | `Variant.option1` oder `Metafield` | **OPEN:** Variant-Option oder freier Metafield |
| `manufacturer` | `Metafield.brandnooz.manufacturer` | Hersteller (≠ Vendor/Marke) |
| `ean_code` | `Variant.barcode` | EAN/UPC-Standard |
| `group` | `Tag` `group-{name}` | Produkt-Gruppierung |
| `tastes_like` | `Metafield.brandnooz.tastes_like` | Geschmacksbeschreibung |
| `available_on` | `Product.published_at` | Veröffentlichung |
| `published_on` | `Product.published_at` | Wie oben |
| `published_version_id` | `Metafield.brandnooz.published_version` | Versionierung |
| `product_test_id` | `Metafield.brandnooz.product_test_id` | Verknüpfung zu Produkttest |
| `participated_at` | `Metafield.brandnooz.participated_at` | Teilnahme-Datum am Produkttest |
| `provider_reference` | `Metafield.brandnooz.provider_reference` | Externe-System-Kopplung |
| `rating_by_dimensions` (JSONB) | Reviews-App-Aggregate (Anbieter TBD) | Migration auf neue Reviews-App |
| `rating`, `recommendation_percentage`, `overall_acceptance_percentage`, `purchase_intention_percentage` | Reviews-App-Aggregate + ggf. eigener Metafield (Anbieter TBD) | Migration |
| `product_image` | `Product.featured_image` | Direkt |

## 5. Offene Fragen (Workshop)

> Sammlung der `OPEN`-Punkte aus dem Mapping. Diese müssen vor Sprint S2 (Migration Dry-Run Produkte) entschieden sein.

1. **Edition-Type-Trennung:** `LimitedEdition` (Single-Box) vs. `RecurringEdition` (Abo-Vorlage) vs. `RecurringVersion` (konkrete Ausgabe) — wie unterscheiden wir die im Shopify-Katalog? Vorschläge:
   - A) Alle als ein `Product` mit Tag `box-limited` / `box-recurring` / `box-version`
   - B) `RecurringEdition` als „Master-Product" (unsichtbar), `RecurringVersion` als sichtbare Products
   - C) `product_type` differenzieren: `box-single`, `box-subscription`, `box-version`
   → **Empfehlung: B** — Master als hidden Product mit Selling-Plan, Versions als zeitlich begrenzte Sub-Products. Workshop-Bestätigung nötig.

2. **Cool-Box-Vorauskauf-Mechanik:** Pin-Point-Date pro Lieferung — Shopify-Standard kann das nicht. Drei Optionen:
   - Custom Shopify Function (Tech-Stack: Node + Remix oder Rust)
   - Seal Subscriptions mit Custom Erweiterung (PRO-Services-Case nötig)
   - Drop-Approach mit virtuellem Guthaben + manueller Einlösung
   → Eigenes Ticket: S1-T02 (ADR-001).

3. **`LOCKED_ATTRIBUTES`-Pattern:** Im Alt-System dürfen bestimmte Felder eines Offer nach dem ersten Verkauf nicht mehr geändert werden. Shopify hat dafür keinen nativen Schutz.
   - Vorschlag: Shopify Flow Workflow, der bei Edit den Owner alerted ODER eine Validation-App
   - Risiko: ohne Schutz können Preise live geändert werden — Compliance-Frage

4. **`due_date_rule` für Zahlungsfristen:** Im Alt-System gibt es eine Zahlungsfrist relativ zum Liefertermin (z. B. „14 Tage vor Versand"). Shopify-Standard bezahlt sofort bei Order-Submit.
   - Vorschlag: Net-Terms-App oder Shopify Plus Net-Terms-Feature
   - Klärung mit Swantje (laut Konzept-Doku 10.4 zuständig für Zahlungsmittel-Konzept)

5. **`weight` (Sortier-Gewicht):** Custom-Liquid-Logik für Sortierung in Collection-Pages.
   - Vorschlag: Metafield `brandnooz.sort_weight` + Custom-Sort im Theme

6. **`project_manager_id`:** Verweist auf User-Datensatz im Alt-System.
   - Vorschlag: Metafield mit Staff-Name oder eine separate User-Liste in einer App

7. **Edition-Box-Inhalt (Slots → Items → Products):** Wie wird das in Shopify abgebildet?
   - A) Metafield `brandnooz.box_contents` (List of Product References) — einfach, aber Bundle-Logik manuell
   - B) Bundles-App (Shopify Bundles oder Drittanbieter) — komplexer, aber native Bundle-Funktionalität
   - C) Composite-Product mit Variants — limitiert auf 100 Variants
   → **Empfehlung: A** für MVP, B für Post-MVP wenn die App-Auswahl entschieden ist.

8. **Niceria/Amazon-Editions (`External::RecurringVersion`, `AmazonOffer`):** Werden die im Shopify-Katalog gezeigt oder bleiben nur intern für MGT-Portal?
   - Vorschlag: nicht im Storefront sichtbar, nur als hidden Product mit Tag `external-channel-niceria` / `external-channel-amazon`
   - Klärung mit Kashyap

9. **Bewertungs-Migration:** `OfferRating`, `Edition::Rating`, `Product::Rating` — drei verschiedene Bewertungs-Tabellen.
   - Vorschlag: alle auf die neue Reviews-App konsolidieren via CSV-Import (Anbieter-Entscheidung offen, S5-T06 pausiert); Aggregat-Werte aus alten `rating_by_dimensions` als initial-snapshot übernehmen

10. **`Voucher::Offer` und `Voucher::Order`:** Welche Mengen sind betroffen?
    - Klärung: wie viele aktive Vouchers gibt es? Migration als Discount-Code oder als Loyalty-Lion-Reward?

11. **`Offer::Supplement` (Zugaben):** Wie unterscheiden sich Zugaben von Cross-Sells? Im Alt-System sind das offenbar Variant-bundled-Items.
    - Vorschlag: Bundles-App oder Cart-Properties

12. **`MarketingCampaign`-Wrapper:** Ein Offer kann zu einer Campaign gehören, die wiederum eigenes Inventar (`sales_volume_target`) hat. In Shopify gibt es Campaign-Tracking nur via UTM und Discount-Limits.
    - Vorschlag: Campaign als Tag + Metafield `brandnooz.campaign_id`; Inventory-Cap als Campaign-Total via Shopify Flow

## 6. Nächste Schritte (Sprint-Plan)

- **S1-T02:** Cool-Box-Mechanik analysieren + ADR-001 (Custom-App vs. Seal-Erweiterung) — beantwortet Open-Punkt 2.
- **S1-T03:** Treuepunkte-Schema dokumentieren + Loyalty-Lion-Mapping — beantwortet Loyalty-Migrations-Frage.
- **S1-T04:** URL-Struktur Alt-System exportieren + Redirect-Map — beantwortet Slug-Migrations-Frage.
- **S1-T05:** Variants-Beispiel-Export (komplexestes Produkt) — beantwortet Variant-Mapping-Frage konkret.

## 7. Verweise

- [`data-model.md`](data-model.md) — ER-Diagramm + Klassen-Hierarchie
- Konzept-Doku Kap. 4 „Produktdatenmodell"
- Live-Shop-Klon: `~/Desktop/brandnooz-portal-readonly/`
- Sprint-Plan Tab `2_Gap-Analyse` für Alt→Shopify-Übersicht pro Bereich
