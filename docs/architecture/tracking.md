# Tracking (GA4 + GTM + Meta Pixel + CAPI)

> Sprint **S10-T02** + **S10-T03** — Theme-Side-Setup fuer Google Tag Manager, GA4, Meta Pixel und Consent-koordinierte Conversion-API-Vorbereitung.
> Baut auf [S10-T01 Consent-Banner](./consent-mode.md) auf.

## Architektur

| Layer | Was | Wo |
| --- | --- | --- |
| **Consent-Init** | Setzt Google Consent Mode v2 Defaults (alle ad/analytics `denied`) | [snippets/brandnooz-consent-init.liquid](../../snippets/brandnooz-consent-init.liquid), in `<head>` als erstes Script |
| **GTM-Loader** | Laedt den GTM-Container nach Consent-Init | [snippets/brandnooz-gtm-loader.liquid](../../snippets/brandnooz-gtm-loader.liquid), zweimal: `position: 'head'` + `position: 'body'` |
| **Meta-Pixel-Loader** | Laedt den Facebook/Meta Pixel nach Consent-Init | [snippets/brandnooz-meta-pixel.liquid](../../snippets/brandnooz-meta-pixel.liquid), in `<head>` |
| **Event-Tracker** | Pusht GA4 (dataLayer) + Meta (fbq) Events parallel mit eventID | [assets/brandnooz-tracking.js](../../assets/brandnooz-tracking.js), defer-geladen |
| **Product-Data** | JSON-Snippet mit Produkt-Daten auf PDPs | [snippets/brandnooz-tracking-product-data.liquid](../../snippets/brandnooz-tracking-product-data.liquid), in `main-product` |
| **Consent-Banner** | UI fuer Customer-Choice + gtag-Update + Brandnooz-Event-Publish | [assets/brandnooz-consent-banner.js](../../assets/brandnooz-consent-banner.js), S10-T01 |

Load-Reihenfolge im `<head>` ist **kritisch**:

1. `brandnooz-consent-init` (inline, < 20 LoC) — setzt `gtag('consent', 'default', { all: 'denied' })`
2. `brandnooz-gtm-loader` (position: head) — laedt GTM-Container, der Consent-Mode v2 respektiert
3. `brandnooz-meta-pixel` — laedt Meta Pixel mit initialem `fbq('consent', 'revoke')`, liest localStorage fuer existing-choice
4. Restliche Theme-Scripts
5. `brandnooz-tracking.js` (defer) — wartet auf DOMContentLoaded, pusht Events parallel an GA4 + Meta

## Settings

Theme-Editor → **Brandnooz Tracking (GA4 + GTM)**:

| Setting | Type | Default | Zweck |
| --- | --- | --- | --- |
| `enable_gtm` | checkbox | `false` | Master-Switch fuer GTM-Container |
| `gtm_container_id` | text | `""` | Format `GTM-XXXXXXX` |
| `ga4_measurement_id` | text | `""` | Optional, **NUR setzen wenn GA4 ohne GTM laeuft**. Format `G-XXXXXXXXXX` |
| `enable_dataLayer_events` | checkbox | `true` | Master-Switch fuer Theme-side Event-Push |

## DataLayer-Events

Alle Events folgen GA4 E-Commerce-Schema. `event` ist der erste Push, `ecommerce` der Payload-Container (`null` davor zum Reset-Pattern).

### view_item (PDP-Load)

```js
{
  event: 'view_item',
  ecommerce: {
    currency: 'EUR',
    value: 35.00,
    items: [{
      item_id: '10393893208383',
      item_name: 'Brandnooz Test-Box Mai 2026',
      item_brand: 'Brandnooz',
      item_category: 'Probierbox',
      price: 35.00,
      quantity: 1
    }]
  }
}
```

Triggered: beim Laden einer PDP, sobald [snippets/brandnooz-tracking-product-data.liquid](../../snippets/brandnooz-tracking-product-data.liquid) im DOM ist.

### add_to_cart

```js
{
  event: 'add_to_cart',
  ecommerce: {
    currency: 'EUR',
    value: 35.00,
    items: [{
      item_id: '10393893208383',
      item_variant: '49102837465216',
      item_name: 'Brandnooz Test-Box Mai 2026',
      item_brand: 'Brandnooz',
      price: 35.00,
      quantity: 1
    }]
  }
}
```

Triggered: Standard-Dawn `PUB_SUB_EVENTS.cartUpdate` mit `source === 'product-form'`. Subscribe-Hook in [assets/brandnooz-tracking.js](../../assets/brandnooz-tracking.js).

### begin_checkout

```js
{
  event: 'begin_checkout',
  ecommerce: {
    currency: 'EUR',
    value: 87.50
  }
}
```

Triggered: Klick auf `<button name="checkout">` (Cart-Page) oder `<button name="check_out">` (Cart-Drawer). Liest optional `data-cart-total` + `data-cart-currency` Attribute.

### purchase — NICHT im Theme

Theme-Side hat keinen Zugriff auf die `order_status`-Seite (`/thank_you`). `purchase`-Events werden ueber **zwei** alternative Pfade gefeuert:

**Option A — Shopify-Admin > Settings > Customer events:**
1. Shopify-Admin → `Settings → Customer events → Add custom pixel`
2. Im Pixel-Code-Editor `analytics.subscribe('checkout_completed', ...)` → `dataLayer.push({...})`
3. Pixel-Sandbox kommuniziert ueber `data` Hook mit dem Customer

**Option B — GTM-Container-Tag:**
1. Im GTM-Container ein **Custom HTML Tag** mit Trigger "Thank-you Page View" anlegen
2. Tag liest aus `Shopify.checkout` global

Beide Optionen brauchen **ausserhalb des Themes** Konfiguration — Theme-Code ist hier nicht der richtige Ort.

## Test mit Tag Assistant

Voraussetzung: Chrome + [Tag Assistant Companion](https://chrome.google.com/webstore/detail/tag-assistant-companion).

1. Storefront aufrufen mit `?gtm_debug=1` Param ODER Tag Assistant im Browser einschalten
2. Consent-Banner: "Alle akzeptieren" anklicken → Consent-Mode wird `granted`
3. PDP einer Box aufrufen → `view_item`-Event im Tag-Assistant-Stream
4. "Add to cart" → `add_to_cart`-Event
5. Cart oeffnen + "Checkout" klicken → `begin_checkout`-Event
6. Bestellung abschliessen → `purchase`-Event aus Customer-Pixel (wenn konfiguriert)

## Datenschutz / DSGVO

- **Default-State**: `ad_storage`, `ad_user_data`, `ad_personalization`, `analytics_storage`, `personalization_storage` alle `denied` (siehe Consent-Init)
- **Granted nach Choice**: User-Akzeptanz im Banner setzt `analytics_storage = granted` (Analytics-Kategorie) bzw. `ad_* = granted` (Marketing-Kategorie)
- **PII**: Keine personenbezogenen Daten in dataLayer-Events (siehe Regel 45). Item-IDs sind Shopify-interne Produkt-IDs, keine Kunden-Daten.
- **IP-Anonymisierung**: Bei GA4-Direct (ohne GTM): `gtag('config', ..., { anonymize_ip: true })` siehe [snippets/brandnooz-gtm-loader.liquid](../../snippets/brandnooz-gtm-loader.liquid)

## Meta Pixel + CAPI (S10-T03)

Meta-spezifischer Tracking-Stack parallel zu GA4/GTM. Wesentliche Designentscheidungen:

### Settings (Theme-Editor → "Brandnooz Tracking (Meta Pixel + CAPI)")

| Setting | Default | Zweck |
| --- | --- | --- |
| `enable_meta_pixel` | false | Master-Switch fuer Meta Pixel |
| `meta_pixel_id` | `""` | 16-stellige numerische ID aus Meta Events Manager |
| `meta_test_event_code` | `""` | Optional, fuer Test-Events im Events Manager. In Production leer lassen |

### Consent-Koordination

Meta Pixel hat eigene Consent-API (`fbq('consent', 'revoke' | 'grant')`), unabhaengig von Google Consent Mode v2. Das Brandnooz-Setup verbindet beide:

1. **Initial-State**: `brandnooz-meta-pixel.liquid` startet mit `fbq('consent', 'revoke')` und liest dann `localStorage['brandnooz-consent']` — wenn `marketing` darin als `true` steht, sofort auf `grant`.
2. **Live-Updates**: Bei User-Choice publiziert `brandnooz-consent-banner.js` ein `brandnooz:consent:update`-Event. Der Pixel-Snippet hat darauf einen Listener, der `fbq('consent', 'grant' | 'revoke')` ruft.

### Events GA4 ↔ Meta

| GA4 dataLayer event | Meta Pixel event |
| --- | --- |
| `view_item` | `ViewContent` |
| `add_to_cart` | `AddToCart` |
| `begin_checkout` | `InitiateCheckout` |
| (purchase — Customer-Pixel) | (purchase — Customer-Pixel / CAPI) |

### Event-ID-Deduplication

Jedes Event bekommt eine generierte `event_id` (Format: `bn_<timestamp>_<random>`). Diese wird:

- in den `dataLayer`-Payload als `ecommerce.event_id` gepusht
- an `fbq('track', ..., { eventID: ... })` uebergeben

**Wozu**: wenn das gleiche Event sowohl Client-Side (Browser-Pixel) als auch Server-Side (CAPI) gefeuert wird, kann Meta es ueber die `event_id` matchen und deduplizieren. Voraussetzung: Server-Side muss den GLEICHEN Wert senden — entweder ueber Cookie / URL-Param oder durch Auslesen des Pixels' eigenen `_fbeventID`-Cookies.

### CAPI-Serverside

Theme-Code feuert NUR Client-Side-Events. CAPI laeuft serverseitig ueber:

**Option A — Shopify Meta-Channel (empfohlen):**
1. Shopify-Admin → `Sales channels → Facebook & Instagram`
2. Channel installieren, Pixel-ID + Business-Manager verknuepfen
3. CAPI laeuft automatisch fuer Server-Side-Events (Purchase, Refund, etc.)
4. Shopify nutzt die gleiche Pixel-ID, sodass Browser- + Server-Events sich dedupen

**Option B — Eigener CAPI-Gateway:**
1. Eigenen Endpoint hosten, der `fbq`-Events nochmal an die CAPI weiterleitet
2. Komplexer, nur wenn Shopify-Channel nicht passt

### Test mit Meta Events Manager

1. `meta_test_event_code` in Theme-Settings setzen (z.B. `TEST12345`)
2. Meta Events Manager → "Test Events" Tab oeffnen, gleiche Code eintragen
3. Storefront aufrufen + Consent geben + durchklicken (PDP, Add-to-Cart, Checkout)
4. Test-Events erscheinen im Events Manager mit Markierung "Browser" oder "Server"
5. Beide Quellen sollten sich anhand `event_id` deduplizieren — sichtbar in "Deduplication"-Tab

## Naechste Schritte (Folge-Tickets)

- **S10-T04** Klaviyo installieren — Customer-Sync + Welcome-Flow
- **S10-T05** Abandoned-Cart-Flow in Klaviyo — `cart_update`-Trigger
- **Purchase-Event** ueber Shopify Meta-Channel + Customer-Pixel (Google) konfigurieren
