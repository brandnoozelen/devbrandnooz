# Produkt-Karten & Filter-Bar (BR-08)

KoRo-inspirierter Produkt-Karten-Look (Pastell-BG, Badge-Stack, Wishlist-Heart, Floating-Cart-Button) plus horizontale Filter-Bar fuer Collection- und Search-Pages.

## 1. Architektur-Ueberblick

```
brandnooz-product-card.liquid
├── brandnooz-product-badges.liquid    (Neu / Gratis Versand / Hinweis / Bio)
├── brandnooz-wishlist-button.liquid   (Heart-Toggle, localStorage)
└── brandnooz-card-add-button.liquid   (Floating Cart-Button)
    └── icon-cart.liquid

brandnooz-product-filter.liquid
└── nutzt Shopify-Storefront-Filter-API (results.filters)

brandnooz-wishlist.js                  (localStorage Hydration)
brandnooz-product-card.css             (Pastell-BGs + Badges + Heart + Add-Button)
brandnooz-product-filter.css           (Horizontal-Bar + Dropdowns)
```

## 2. Wo greift's

| Section | Status |
| --- | --- |
| [sections/main-collection-product-grid.liquid](../sections/main-collection-product-grid.liquid) | KoRo-Style aktiv |
| [sections/main-search.liquid](../sections/main-search.liquid) | KoRo-Style aktiv |
| [sections/brandnooz-box-showcase.liquid](../sections/brandnooz-box-showcase.liquid) | **bleibt BR-05-Look** (dunkles Forest-Storytelling, eigene Identitaet) |
| [sections/featured-collection.liquid](../sections/featured-collection.liquid) | Standard-Dawn `card-product` (Folge-Ticket) |
| [sections/related-products.liquid](../sections/related-products.liquid) | Standard-Dawn `card-product` (Folge-Ticket) |

**Warum Box-Showcase Homepage anders bleibt:** Der Homepage-Block ist als dark-Forest-Storytelling-Section konzipiert (BR-05 Identitaet, alternierender Surface-Color, Wordmark-Fallback). Wenn eine Box-Collection-Page geoeffnet wird (`/collections/boxen`), erscheinen die Boxen aber als `brandnooz-product-card` im KoRo-Style.

## 3. Tag-Konventionen (Editor pflegt im Produkt)

| Tag | Wirkung |
| --- | --- |
| `bg:lavender` / `bg:peach` / `bg:olive` / `bg:cream` / `bg:mint` | Setzt den Pastell-Hintergrund der Karte. Ohne Tag: rotiert automatisch ueber `forloop.index0`. |
| `neu` | Erzwingt den „Neu"-Badge (auch wenn Produkt aelter als 30 Tage). |
| `versandkostenfrei` | Zeigt „Gratis Versand"-Badge. Wird auch vom Filter-Bar-Checkbox erfasst. |
| `hinweis:<text>` | Zeigt „Hinweis"-Badge. `<text>` landet im `title`-Attribut (Tooltip). Beispiel: `hinweis:Allergiker beachten` |
| `bio` | Zeigt das Bio-Siegel oben links unter dem Badge-Stack. |

Automatisches „Neu" ohne Tag: Produkte mit `created_at < 30 Tage` bekommen den Badge automatisch.

## 4. Pastell-Farben

In [assets/brandnooz-product-card.css](../assets/brandnooz-product-card.css) als CSS-Custom-Properties:

| Tag | Hex | Verwendung |
| --- | --- | --- |
| `bg:lavender` | `#E0D6F0` | Lavendel — Default-Rotation Position 0 |
| `bg:peach` | `#E8C9BE` | Sanftes Pfirsich — Position 1 |
| `bg:olive` | `#C9CC78` | Olivgrün-Pastell — Position 2 |
| `bg:cream` | `#F4F7DC` | Cream (Brand-Token) — Position 3 |
| `bg:mint` | `#BFE3D2` | Mint — Position 4 |

Neue Farbe? CSS-Klasse `.brandnooz-product-card--bg-<name>` ergaenzen + im Liquid-Palette-Array unter `bg_palette` mitfuehren.

## 5. Wishlist-Heart (localStorage)

- Persistenz: `localStorage['brandnooz-wishlist']` → JSON-Array von Product-IDs.
- Kein Backend, kein Customer-Login noetig. **Geraete-/Browser-spezifisch**.
- Hydration: [assets/brandnooz-wishlist.js](../assets/brandnooz-wishlist.js) bei `DOMContentLoaded` und bei `brandnooz:section-reload` (z.B. nach Filter-Wechsel).
- Event: `brandnooz:wishlist-change` wird beim Toggle gefeuert (fuer spaetere Wishlist-Page).

**Was noch fehlt (Folge-Ticket):** /wishlist-Page mit gesavten Items, Customer-Account-Sync, Migration auf Customer-Metafeld.

## 6. Floating-Cart-Button

- Single-Variant + verfuegbar → `<form>` mit direct `POST /cart/add` (kein JS noetig)
- Multi-Variant oder ausverkauft → `<a>` Link zur PDP

Quick-Add-Modal-Refactor ist out-of-scope (Folge-Ticket).

## 7. Filter-Bar

Verdrahtet ueber [snippets/brandnooz-product-filter.liquid](../snippets/brandnooz-product-filter.liquid) anstelle des Standard-Dawn `facets.liquid` Drawer-Patterns.

**Layout:**
- Desktop: horizontale Buttons mit `<details>` Dropdowns
- Mobile: horizontal scrollbar (Snap)

**Unterstuetzte Filter-Typen:** `list`, `boolean`, `price_range` (Shopify-Storefront-Filter-API).

**Versandkostenfrei-Checkbox:** virtuell — setzt `?filter.p.tag=versandkostenfrei`. Editor muss Produkten den Tag `versandkostenfrei` zuweisen.

**Sort-Dropdown:** Rechts neben den Filter-Buttons. Auto-Submit beim Wechsel (`this.form.requestSubmit()`).

**Konfiguration im Theme-Editor:**
- Section-Settings: `enable_filtering` (default true), `enable_sorting` (default true)
- Filter-Optionen werden im Shopify-Admin unter **Online Store → Navigation → Filter** gepflegt (Standard-Shopify).

## 8. Locales

Alle UI-Strings unter zwei Namespaces:

- `brandnooz.product_card.*` — Badge-Labels, Heart-ARIA, Add-to-Cart-ARIA
- `brandnooz.filter.*` — Filter-Labels, Sort, Versandkostenfrei

DE + EN voll gepflegt, 25 weitere Storefront-Locales als Skelett (`""`). Locale-Audit strikt fuer `brandnooz.*`.

## 9. Test-Plan (manuelle QA)

### Case 1 — Collection-Page Standard
1. `/collections/all` oeffnen.
2. Karten haben rotierende Pastell-BGs.
3. Filter-Bar oben mit Dropdowns + Versandkostenfrei-Checkbox + Sort rechts.
4. ✅ Pass.

### Case 2 — Tag-gesteuerte Badges
1. Ein Test-Produkt mit Tags `neu, versandkostenfrei, bio, bg:peach, hinweis:Allergen` versehen.
2. Auf Collection-Page erscheint die Karte mit:
   - Peach-Hintergrund
   - „Neu" + „Gratis Versand" + „Hinweis" im Stack oben links
   - Bio-Siegel direkt darunter
   - Heart oben rechts
3. ✅ Pass.

### Case 3 — Wishlist-Heart
1. Heart auf Karte klicken → Filled-State.
2. Reload der Seite → Heart bleibt Filled (localStorage).
3. Anderes Browser/Inkognito → Heart wieder leer.
4. ✅ Pass.

### Case 4 — Filter-Bar Anwenden
1. „Versandkostenfrei" Checkbox aktivieren → Seite reloaded automatisch, URL `?filter.p.tag=versandkostenfrei`.
2. Dropdown „Preis" oeffnen, Werte eingeben, „Anwenden" → URL enthaelt `filter.v.price.gte`/`lte`.
3. Sort-Dropdown auf „Bestseller" → Liste reordered.
4. ✅ Pass.

### Case 5 — Search-Results
1. Suchbegriff eingeben (z.B. „box").
2. Same KoRo-Look + Filter-Bar.
3. ✅ Pass.

### Case 6 — Mobile
1. Auf 375px Viewport: Filter-Strip ist horizontal scrollbar.
2. Karten gestapelt 1- bzw. 2-spaltig.
3. Heart + Add-Button gut tappable (44px+).
4. ✅ Pass.

## 10. Bekannte Limits / Folge-Tickets

| Limit | Folge-Ticket |
| --- | --- |
| `featured-collection` + `related-products` nutzen noch Standard-Dawn `card-product` | Card-Refresh PDP |
| Box-Showcase Homepage bleibt BR-05-Look | Bewusst — Folge-Ticket falls Refresh gewuenscht |
| Wishlist persistiert nur in localStorage | Wishlist-Backend (Customer-Metafeld oder App) |
| Quick-Add-Modal-Trigger ist out-of-scope | Quick-Add-Refactor |
| Bewertungs-Filter (Sterne) noch nicht implementiert | blockiert durch S9 (Reviews-Anbieter TBD) |
