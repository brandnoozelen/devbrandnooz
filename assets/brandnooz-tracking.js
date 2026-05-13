/*
 * brandnooz-tracking.js — GA4 / GTM DataLayer Event-Push (S10-T02).
 *
 * Schiebt standardisierte E-Commerce-Events in window.dataLayer. GTM oder
 * GA4-Direct verarbeiten sie weiter. Bewusst minimal:
 *   - Kein eigenes Netzwerk-Request (alles ueber dataLayer.push)
 *   - Respektiert Consent Mode v2 (Consent-Init setzt Defaults; bei 'denied'
 *     verarbeitet GTM/GA4 die Events nicht — wir pushen sie trotzdem, das ist
 *     Google-konformes Verhalten fuer Consent-Mode-Modeling)
 *
 * Events:
 *   view_item       — PDP-Load, Produktdaten aus eingebettetem JSON-Tag
 *   add_to_cart     — auf publish('cart-update', ...) aus Standard-Dawn pub-sub
 *   begin_checkout  — auf Klick auf [name="checkout"] Form-Button
 *
 * Purchase-Event wird ueber Shopify-Admin > Settings > Customer events oder
 * serverseitig im GTM-Container konfiguriert — nicht hier (Theme hat keinen
 * Access auf order_status-Daten ausser ueber Shopify-side scripts).
 *
 * Regel 22: kein innerHTML.
 * Regel 26: standalone (kein Shared-Util-Bedarf).
 * Regel 30: ES-Modul, defer-geladen.
 * Regel 45: keine Customer-PII gepusht (keine email/address/etc).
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

  function safeJSON(scriptEl) {
    if (!scriptEl) return null;
    try { return JSON.parse(scriptEl.textContent); } catch (e) { return null; }
  }

  function trackViewItem() {
    const dataEl = document.querySelector('[data-brandnooz-tracking-product]');
    if (!dataEl) return;
    const data = safeJSON(dataEl);
    if (!data || !data.id) return;
    push('view_item', {
      currency: data.currency || 'EUR',
      value: data.price,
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
  }

  function trackAddToCart(detail) {
    if (!detail) return;
    const item = detail.item || detail;
    if (!item || !item.id) return;
    push('add_to_cart', {
      currency: detail.currency || 'EUR',
      value: (item.price || 0) * (item.quantity || 1) / 100,
      items: [
        {
          item_id: String(item.product_id || item.id),
          item_variant: String(item.variant_id || item.id),
          item_name: item.product_title || item.title,
          item_brand: item.vendor,
          price: (item.price || 0) / 100,
          quantity: item.quantity || 1,
        },
      ],
    });
  }

  function trackBeginCheckout() {
    const checkoutButton = document.querySelector('[name="checkout"], [name="check_out"]');
    if (!checkoutButton) return;
    checkoutButton.addEventListener('click', () => {
      const cartTotal = parseFloat(checkoutButton.dataset.cartTotal || '0') || 0;
      push('begin_checkout', {
        currency: checkoutButton.dataset.cartCurrency || 'EUR',
        value: cartTotal / 100,
      });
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
