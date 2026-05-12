# Cart-Drawer Upsells

Sprint 6, Ticket T01 — Upsell-Section im Cart-Drawer.

## Kontext

Akzeptanzkriterium von S6-T01: *"Upsell-Section nach Regeln (Cross-Sell, Haeufig gekauft)"*.

Das Alt-System (`brandnooz-portal`, Rails) pflegt Cross-Sells manuell pro `BoxOffer` ueber das `Offer::CrossSelling`-Modell. Im Customer-Portal-Controller werden sie als `@cross_sell_offers = @box_offer.cross_sell_offers.available` geladen und unterhalb des aktiven Produkts gerendert.

## Entscheidung

Wir bauen die Upsells als **schmalen Liquid-Block** in den bestehenden Standard-Dawn Cart-Drawer ein und nutzen Shopify-Bordmittel als Quellen — keine Custom-App, kein zusaetzlicher externer Service.

**Quellen-Priorisierung im Snippet `brandnooz-cart-upsells.liquid`:**

1. **Metafield `product.metafields.custom.cross_sell_products`** (Typ: product_list)
   Wenn fuer das erste Cart-Item gepflegt, wird diese kuratierte Liste verwendet. Mapping 1:1 zum Alt-System: was Brandnooz im Admin manuell als Cross-Sell pflegt, landet im Cart-Drawer.
2. **Shopify Product-Recommendations-API** (Fallback)
   Wenn kein Metafield gepflegt, fetcht `<product-recommendations>` aus `assets/global.js` (Standard-Dawn) die URL `routes.product_recommendations_url?intent={complementary|related}`. Quelle: Search-&-Discovery-App (`complementary` = manuell gepflegt im Admin) oder Shopify-Algorithmus (`related`).

**Konfiguration** (`config/settings_schema.json`, Cart-Block):
- `cart_drawer_show_upsells` — Master-Toggle (Default: an)
- `cart_drawer_upsells_intent` — `complementary` (Default) | `related`
- `cart_drawer_upsells_limit` — 2..6 (Default: 4)

**Rendering**: Liquid-Block direkt im `snippets/cart-drawer.liquid` zwischen `<cart-drawer-items>` und `<div class="drawer__footer">`. Damit wird der Block automatisch bei jedem Cart-Update mitgerendert — `cart-drawer.js renderContents()` ersetzt `#CartDrawer.innerHTML` komplett, also auch den Upsell-Block fuer das jeweils erste Cart-Item. Kein zusaetzliches JS noetig.

**Quick-Add**: Default-Variant-Add-to-Cart ueber das vorhandene `<product-form>`-Custom-Element (`assets/product-form.js`). Produkte mit Optionen verlinken auf die PDP statt Quick-Add-Modal — bewusst minimaler Footprint im Drawer.

## Begruendung

| Option | Pro | Contra |
| --- | --- | --- |
| Custom-App (z.B. Bold Bundles) | Mehr Funktionen | Lizenzkosten, externe Abhaengigkeit, Performance-Risiko |
| Reine Shopify-Recommendations | Out-of-the-Box | Keine 1:1 Migration der Alt-System-Cross-Sells |
| **Metafield + Shopify-Recommendations (gewaehlt)** | Migration moeglich, kein Lock-in, kein zusaetzliches JS | Manuelle Pflege im Admin notwendig |

## Migration vom Alt-System

`Offer::CrossSelling`-Tabelle exportieren → CSV mit `product_id, cross_sell_product_id` → Matrixify-Import in das Metafield `custom.cross_sell_products`. Migration ist Teil eines spaeteren Sprints (Datenmigration, Sprint 2 / Sprint 12).

## A11y / DoD-Coverage

- R22 (kein unsanitiziertes innerHTML): Liquid-Rendering, kein JS-Templating.
- R26 (Reuse): nutzt vorhandenes `<product-recommendations>`, `<product-form>`, `card-product`-Pattern.
- R28 (Inline-CSS max 30 Zeilen): 13 Zeilen in `assets/component-cart-drawer.css`.
- R31/R32 (i18n strict): alle Strings via `brandnooz.cart.upsell_*` in 31 Storefront-Locales.
- R34 (Fetch mit `.catch`): erbt aus `ProductRecommendations` und `ProductForm`.
- R37/R40 (Drawer-A11y): Upsells liegen im bestehenden `role="dialog"` Container, Buttons sind `addEventListener`-gesteuert via `<product-form>` (kein `onclick`).
- R41 (ESLint 0/0): keine neuen JS-Dateien.
- R45 (Theme-Core sauber): keine Client-Daten, alle Settings im Theme-Editor.

## Out-of-Scope

- Cart-Drawer-Open-Animation bei Add-to-Cart vom Upsell selbst (uebernimmt `cart.renderContents`).
- Cross-Sell-Discounts / Bundle-Pricing → eigene Discount-App / spaeterer Sprint.
- Cool-Box-spezifische Upsell-Regeln (z.B. nur warmhaltbare Produkte) → Sprint 1 Cool-Box-Mechanik liefert die Regeln, hier nicht praeordnet.
