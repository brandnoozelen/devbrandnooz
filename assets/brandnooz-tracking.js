/*
 * brandnooz-tracking.js — GA4 / GTM DataLayer + Meta Pixel Events (S10-T02 + S10-T03).
 *
 * Schiebt standardisierte E-Commerce-Events in:
 *   - window.dataLayer (GTM / GA4-Direct verarbeiten sie weiter)
 *   - window.fbq Meta Pixel (wenn brandnooz-meta-pixel geladen ist)
 *
 * Beide Plattformen werden parallel mit den GLEICHEN event_id-Werten gefeuert,
 * damit CAPI/Conversion-API serverseitig dedup-en kann.
 *
 * Events GA4 ↔ Meta:
 *   view_item        ↔ ViewContent
 *   add_to_cart      ↔ AddToCart
 *   begin_checkout   ↔ InitiateCheckout
 *
 * Purchase-Event ueber Shopify-Admin > Settings > Customer events oder
 * server-seitig (CAPI / GTM-Container) — nicht hier.
 *
 * Regel 22: kein innerHTML.
 * Regel 26: standalone.
 * Regel 30: ES-Modul, defer-geladen.
 * Regel 45: keine Customer-PII gepusht.
 */

(function () {
  'use strict';

  function dataLayerReady() {
    return typeof window.dataLayer !== 'undefined' && Array.isArray(window.dataLayer);
  }

  function push(eventName, payload) {
    if (!dataLayerReady()) return;
    window.dataLayer.push({ event: eventName, ecommerce: null });
    window.dataLayer.push({ event: eventName, ecommerce: payload });
  }

  function generateEventId() {
    // Random-ID fuer Pixel/CAPI-Deduplication. Nicht kryptographisch — reicht
    // fuer Event-Korrelation (Browser-Pixel + Server-CAPI mit gleicher ID).
    return 'bn_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10);
  }

  function metaTrack(eventName, payload, eventId) {
    if (typeof window.fbq !== 'function') return;
    window.fbq('track', eventName, payload, { eventID: eventId });
  }

  function safeJSON(scriptEl) {
    if (!scriptEl) return null;
    try { return JSON.parse(scriptEl.textContent); } catch (e) { return null; }
  }

  function trackViewItem() {
    const dataEl = document.querySelector('[data-brandnooz-tracking-product]');
    if (!dataEl) return;
    const data = safeJSON(dataEl);
    if (!data || !data.id) return;
    const eventId = generateEventId();
    push('view_item', {
      currency: data.currency || 'EUR',
      value: data.price,
      event_id: eventId,
      items: [
        {
          item_id: String(data.id),
          item_name: data.title,
          item_brand: data.vendor,
          item_category: data.type,
          price: data.price,
          quantity: 1,
        },
      ],
    });
    metaTrack('ViewContent', {
      content_ids: [String(data.id)],
      content_name: data.title,
      content_type: 'product',
      content_category: data.type,
      currency: data.currency || 'EUR',
      value: data.price,
    }, eventId);
  }

  function trackAddToCart(detail) {
    if (!detail) return;
    const item = detail.item || detail;
    if (!item || !item.id) return;
    const eventId = generateEventId();
    const currency = detail.currency || 'EUR';
    const value = (item.price || 0) * (item.quantity || 1) / 100;
    const productId = String(item.product_id || item.id);
    push('add_to_cart', {
      currency,
      value,
      event_id: eventId,
      items: [
        {
          item_id: productId,
          item_variant: String(item.variant_id || item.id),
          item_name: item.product_title || item.title,
          item_brand: item.vendor,
          price: (item.price || 0) / 100,
          quantity: item.quantity || 1,
        },
      ],
    });
    metaTrack('AddToCart', {
      content_ids: [productId],
      content_name: item.product_title || item.title,
      content_type: 'product',
      currency,
      value,
    }, eventId);
  }

  function trackBeginCheckout() {
    const checkoutButton = document.querySelector('[name="checkout"], [name="check_out"]');
    if (!checkoutButton) return;
    checkoutButton.addEventListener('click', () => {
      const cartTotal = parseFloat(checkoutButton.dataset.cartTotal || '0') || 0;
      const currency = checkoutButton.dataset.cartCurrency || 'EUR';
      const value = cartTotal / 100;
      const eventId = generateEventId();
      push('begin_checkout', {
        currency,
        value,
        event_id: eventId,
      });
      metaTrack('InitiateCheckout', {
        currency,
        value,
      }, eventId);
    }, { once: true });
  }

  function subscribeToCartEvents() {
    if (typeof window.PUB_SUB_EVENTS === 'undefined' || typeof window.subscribe !== 'function') return;
    if (window.PUB_SUB_EVENTS.cartUpdate) {
      window.subscribe(window.PUB_SUB_EVENTS.cartUpdate, (data) => {
        if (data && data.source === 'product-form' && data.cartData) {
          const item = data.cartData.items && data.cartData.items[data.cartData.items.length - 1];
          trackAddToCart({ item, currency: data.cartData.currency });
        }
      });
    }
  }

  function init() {
    if (!dataLayerReady()) return;
    trackViewItem();
    trackBeginCheckout();
    subscribeToCartEvents();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
