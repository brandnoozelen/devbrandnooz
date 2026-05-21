# Produkt-Karten & Filter-Bar (BR-08 + BR-08.1)

KoRo-inspirierter Produkt-Karten-Look (Pastell-BG, Badge-Stack, Wishlist-Heart, Floating-Cart-Button) plus horizontale Filter-Bar fuer Collection-, Search- und Homepage-Box-Showcase.

> **Konsolidiert (BR-08.1):** Eine einzige Karten-Komponente `brandnooz-box-card.liquid` greift fuer alle drei Listings. Das in BR-08 zwischenzeitlich parallel gebaute `brandnooz-product-card.liquid` ist entfernt. CSS-Source-of-Truth: [assets/brandnooz-product-card.css](../assets/brandnooz-product-card.css).

## 1. Architektur-Ueberblick

```
brandnooz-box-card.liquid          ← universal Karte
├── brandnooz-product-badges       (Neu / Gratis Versand / Hinweis / Bio)
├── brandnooz-wishlist-button      (Heart-Toggle, localStorage)
└── brandnooz-card-add-button      (Floating Cart-Button)

brandnooz-product-filter.liquid    ← horizontale Filter-Bar

assets/brandnooz-product-card.css   ← Card-Styling (Pastell-BGs, Badges, Heart, Add-Button, Box-Spezifika)
assets/brandnooz-product-filter.css ← Filter-Bar-Styling
assets/brandnooz-wishlist.js        ← localStorage-Hydration
assets/brandnooz-box-showcase.css   ← NUR Section-Container (Header/Grid/Empty/CTA)
```

## 2. Wo greift's

| Section | Karte | Filter-Bar |
| --- | --- | --- |
| [sections/main-collection-product-grid.liquid](../sections/main-collection-product-grid.liquid) | brandnooz-box-card | brandnooz-product-filter |
| [sections/main-search.liquid](../sections/main-search.liquid) | brandnooz-box-card | brandnooz-product-filter |
| [sections/brandnooz-box-showcase.liquid](../sections/brandnooz-box-showcase.liquid) | brandnooz-box-card (`show_target_value`, `show_contents_count`, `show_vendor`) | — (Section hat globalen CTA) |
| [sections/featured-collection.liquid](../sections/featured-collection.liquid) | Standard-Dawn `card-product` (Folge-Ticket) | — |
| [sections/related-products.liquid](../sections/related-products.liquid) | Standard-Dawn `card-product` (Folge-Ticket) | — |

## 3. brandnooz-box-card Param-Signatur

```liquid
{% render 'brandnooz-box-card',
    box: product,                  {%- comment -%} oder product: product {%- endcomment -%}
    show_target_value: true,       {%- comment -%} Box-Showcase: Value-Badge anzeigen {%- endcomment -%}
    show_contents_count: true,     {%- comment -%} Box-Showcase: contents-count-Subline {%- endcomment -%}
    show_vendor: false,            {%- comment -%} Vendor-Zeile ueber Title {%- endcomment -%}
    card_index: forloop.index0,    {%- comment -%} fuer Pastell-Rotation {%- endcomment -%}
    section_id: section.id,        {%- comment -%} fuer eindeutige IDs {%- endcomment -%}
    section: section               {%- comment -%} optional (Backward-Compat) {%- endcomment -%}
%}
```

Box-Spezifika werden NUR gerendert wenn die Boolean-Params gesetzt sind und das Produkt die entsprechenden Metafelder hat:
- `brandnooz.target_value_of_goods` → Value-Badge (nur wenn Wert > Preis)
- `brandnooz.box_contents_count.value` → Subline „X Produkte enthalten"
- `brandnooz.box_subline` ODER `brandnooz.short_description` → Subline-Override

## 4. Tag-Konventionen (Editor pflegt im Produkt)

| Tag | Wirkung |
| --- | --- |
| `bg:lavender` / `bg:peach` / `bg:olive` / `bg:cream` / `bg:mint` | Setzt den Pastell-Hintergrund. Ohne Tag: rotiert automatisch ueber `card_index`. |
| `neu` | Erzwingt den „Neu"-Badge (auch wenn Produkt aelter als 30 Tage). |
| `versandkostenfrei` | Zeigt „Gratis Versand"-Badge + wird vom Filter-Bar-Checkbox erfasst. |
| `hinweis:<text>` | Zeigt „Hinweis"-Badge. `<text>` landet im `title`-Attribut (Tooltip). |
| `bio` | Zeigt das Bio-Siegel oben links unter dem Badge-Stack. |

Automatisches „Neu" ohne Tag: Produkte mit `created_at < 30 Tage` bekommen den Badge automatisch.

## 5. Pastell-Farben

In [assets/brandnooz-product-card.css](../assets/brandnooz-product-card.css):

| Tag | Hex | Rotation-Position |
| --- | --- | --- |
| `bg:lavender` | `#E0D6F0` | 0 |
| `bg:peach` | `#E8C9BE` | 1 |
| `bg:olive` | `#C9CC78` | 2 |
| `bg:cream` | `#F4F7DC` | 3 |
| `bg:mint` | `#BFE3D2` | 4 |

Neue Farbe? CSS-Klasse `.brandnooz-product-card--bg-<name>` ergaenzen + im Liquid-Palette-Array unter `bg_palette` mitfuehren.

## 6. Wishlist-Heart (localStorage)

- Persistenz: `localStorage['brandnooz-wishlist']` → JSON-Array von Product-IDs.
- Kein Backend, kein Customer-Login noetig. **Geraete-/Browser-spezifisch**.
- Hydration: [assets/brandnooz-wishlist.js](../assets/brandnooz-wishlist.js) bei `DOMContentLoaded` und bei `brandnooz:section-reload`.
- Event: `brandnooz:wishlist-change` wird beim Toggle gefeuert.

**Folge-Ticket:** /wishlist-Page mit gesavten Items, Customer-Account-Sync, Migration auf Customer-Metafeld.

## 7. Floating-Cart-Button

- Single-Variant + verfuegbar → `<form>` mit direct `POST /cart/add` (kein JS noetig)
- Multi-Variant oder ausverkauft → `<a>` Link zur PDP

## 8. Filter-Bar

Verdrahtet ueber [snippets/brandnooz-product-filter.liquid](../snippets/brandnooz-product-filter.liquid).

**Layout:**
- Desktop: horizontale Buttons mit `<details>` Dropdowns
- Mobile: horizontal scrollbar (Snap)

**Filter-Typen:** `list`, `boolean`, `price_range` (Shopify-Storefront-Filter-API).

**Versandkostenfrei-Checkbox:** virtuell — setzt `?filter.p.tag=versandkostenfrei`. Editor muss Produkten den Tag `versandkostenfrei` zuweisen.

**Sort-Dropdown:** Rechts. Auto-Submit beim Wechsel.

**Konfiguration im Theme-Editor:**
- Section-Settings: `enable_filtering` (default true), `enable_sorting` (default true)
- Filter-Optionen werden im Shopify-Admin unter **Online Store → Navigation → Filter** gepflegt.

## 9. Locales

Zwei Namespaces:
- `brandnooz.product_card.*` — Badge-Labels, Heart-ARIA, Add-to-Cart-ARIA
- `brandnooz.filter.*` — Filter-Labels, Sort, Versandkostenfrei

DE + EN voll gepflegt, 25 weitere Storefront-Locales als Skelett (`""`). Locale-Audit strikt fuer `brandnooz.*`.

## 10. Test-Plan (manuelle QA)

### Case 1 — Collection-Page Standard
1. `/collections/all` oeffnen.
2. Karten haben rotierende Pastell-BGs.
3. Filter-Bar oben mit Dropdowns + Versandkostenfrei-Checkbox + Sort rechts.
4. ✅ Pass.

### Case 2 — Tag-gesteuerte Badges
1. Ein Test-Produkt mit Tags `neu, versandkostenfrei, bio, bg:peach, hinweis:Allergen` versehen.
2. Karte mit:
   - Peach-Hintergrund
   - „Neu" + „Gratis Versand" + „Hinweis" im Stack oben links
   - Bio-Siegel direkt darunter
   - Heart oben rechts
3. ✅ Pass.

### Case 3 — Wishlist-Heart
1. Heart auf Karte klicken → Filled-State.
2. Reload → Heart bleibt Filled.
3. Anderes Browser/Inkognito → Heart wieder leer.
4. ✅ Pass.

### Case 4 — Filter-Bar Anwenden
1. „Versandkostenfrei" Checkbox aktivieren → URL `?filter.p.tag=versandkostenfrei`.
2. Dropdown „Preis" oeffnen, Werte eingeben, „Anwenden" → URL enthaelt Filter.
3. Sort-Dropdown → Liste reordered.
4. ✅ Pass.

### Case 5 — Box-Showcase Homepage
1. Homepage `/` aufrufen.
2. Box-Showcase-Section zeigt Karten im **gleichen** KoRo-Look (Pastell-BG rotierend, Badge-Stack, Heart, Floating-Cart).
3. Falls Boxen `brandnooz.target_value_of_goods`-Metafeld haben → Value-Badge unten links auf Karte.
4. Falls kein Featured-Image → Wordmark-Fallback (brand/nooz/tagline) statt Bild.
5. ✅ Pass.

### Case 6 — Search-Results
1. Suchbegriff eingeben.
2. Gleicher KoRo-Look + Filter-Bar.
3. ✅ Pass.

### Case 7 — Mobile
1. 375px Viewport: Filter-Strip horizontal scrollbar.
2. Karten gestapelt 1-spaltig.
3. Heart + Add-Button gut tappable (44px+).
4. ✅ Pass.

## 11. Bekannte Limits / Folge-Tickets

| Limit | Folge-Ticket |
| --- | --- |
| `featured-collection` + `related-products` nutzen noch Dawn `card-product` | Card-Refresh PDP |
| Wishlist persistiert nur in localStorage | Wishlist-Backend |
| Quick-Add-Modal-Refactor | Quick-Add-Refresh |
| Bewertungs-Filter | blockiert durch S9 (Reviews-Anbieter TBD) |
