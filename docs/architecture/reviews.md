# Reviews (S5-T06 Stub)

## Entscheidung

**Judge.me** als Reviews-Provider, eingebunden als **Stub im Theme**. App-Installation erfolgt in einem spaeteren Sprint (Aktivierung im Shopify-Admin). Bis dahin rendert das Theme die Judge.me-kompatiblen Container und einen Fallback-Hinweis "Noch keine Bewertungen".

## Architektur

- **Aggregat (Stars + Anzahl)** kommt bereits aus Standard-Dawn-Block `rating` ([sections/main-product.liquid:315-349](../../sections/main-product.liquid#L315-L349)). Quelle: `product.metafields.reviews.rating.value` + `rating_count` — Standard-Shopify-Namespace, den Judge.me automatisch befuellt.
- **Reviews-Liste (Volltext)** ist ein neuer Block-Type `judgeme_reviews` in `main-product.liquid`. Rendert `snippets/brandnooz-reviews-judgeme.liquid`:
  - `<div class="jdgm-widget jdgm-prev-badge" ...>` — Aggregat-Variante in Judge.me-Look (falls App ohne Standard-Block-Type genutzt wird)
  - `<div class="jdgm-widget jdgm-rev-widg" ...>` — Reviews-Liste
  - Fallback `.brandnooz-reviews__empty` wenn `rating_count == 0` — sichtbar bis App installiert ist und Reviews vorhanden

## Aktivierungs-Schritt (Folge-Sprint)

1. Shopify-Admin → **Apps → Judge.me Product Reviews** installieren
2. Im Judge.me-Dashboard:
   - "Widget installation" → "I have a custom theme" → Manual install (das Theme-Markup ist bereits da)
   - Branding: Brandnooz-Farben aus Design-Tokens uebernehmen
   - Email-Templates: Brandnooz-Look (Sprint 7 Klaviyo-Sync optional)
3. **Reviews-Import vom Alt-System:**
   - `app/models/offer_rating.rb` aus brandnooz-portal exportieren als CSV
   - Mapping: `offer_rating.product_offer_id` → Shopify `product.id` (via Variants-Mapping aus S1-T05)
   - Judge.me CSV-Import-Format: `product_id, reviewer_email, reviewer_name, rating, title, body, created_at`

## A11y / DoD-Coverage (R22-R47)

- R22: nur Liquid + statisches Judge.me-Markup, kein JS, kein innerHTML
- R26: nutzt vorhandenen `rating`-Block + `reviews.rating.*`-Metafield-Namespace (Standard-Shopify)
- R28: 9 Zeilen externe CSS in `component-brandnooz-reviews.css`
- R31/R32: 3 neue Keys `brandnooz.reviews.{heading, no_reviews_yet, write_first}` in 31 Storefront-Locales
- R37/R40: `<section>` mit `aria-labelledby`, Fallback `role="note"` + `aria-live="polite"`, semantisches `<h2>`
- R45: Theme-Core sauber, keine Client-Daten

## Out-of-Scope

- Judge.me-App-Installation + Daten-Import → eigenes Ticket im Sprint 9 oder spaeter
- Star-Rating auf Collection-Cards: bereits via `card-product.liquid:163` Standard-Dawn vorhanden
- Reviews-Schreiben-Formular: Judge.me liefert das selbst nach App-Install
