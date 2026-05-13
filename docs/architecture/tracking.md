# Tracking (GA4 + GTM)

> Sprint **S10-T02** — Theme-Side-Setup fuer Google Tag Manager und GA4 Event-Tracking.
> Baut auf [S10-T01 Consent-Banner](./consent-mode.md) auf.

## Architektur

| Layer | Was | Wo |
| --- | --- | --- |
| **Consent-Init** | Setzt Google Consent Mode v2 Defaults (alle ad/analytics `denied`) | [snippets/brandnooz-consent-init.liquid](../../snippets/brandnooz-consent-init.liquid), in `<head>` als erstes Script |
| **GTM-Loader** | Laedt den GTM-Container nach Consent-Init | [snippets/brandnooz-gtm-loader.liquid](../../snippets/brandnooz-gtm-loader.liquid), zweimal: `position: 'head'` + `position: 'body'` |
| **Event-Tracker** | Pusht view_item / add_to_cart / begin_checkout in dataLayer | [assets/brandnooz-tracking.js](../../assets/brandnooz-tracking.js), defer-geladen |
| **Product-Data** | JSON-Snippet mit Produkt-Daten auf PDPs | [snippets/brandnooz-tracking-product-data.liquid](../../snippets/brandnooz-tracking-product-data.liquid), in `main-product` |
| **Consent-Banner** | UI fuer Customer-Choice + gtag-Update | [assets/brandnooz-consent-banner.js](../../assets/brandnooz-consent-banner.js), S10-T01 |

Load-Reihenfolge im `<head>` ist **kritisch**:

1. `brandnooz-consent-init` (inline, < 20 LoC) — setzt `gtag('consent', 'default', { all: 'denied' })`
2. `brandnooz-gtm-loader` (position: head) — laedt GTM-Container, der Consent-Mode v2 respektiert
3. Restliche Theme-Scripts
4. `brandnooz-tracking.js` (defer) — wartet auf DOMContentLoaded, pusht Events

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

## Naechste Schritte (Folge-Tickets)

- **S10-T03** Meta Pixel + Conversion-API — analoger Setup, eigenes Snippet
- **S10-T04** Klaviyo installieren — Customer-Sync + Welcome-Flow
- **S10-T05** Abandoned-Cart-Flow in Klaviyo — `cart_update`-Trigger
- **Purchase-Event** ueber Customer-Pixel oder GTM-Container konfigurieren (siehe oben "Option A/B")
