/*
 * brandnooz-variant-perks.js
 *
 * Toggles visibility of per-variant perk panels rendered by snippets/brandnooz-variant-perks.liquid.
 * Listens to Standard-Dawn's <variant-selects> change event and switches the matching panel.
 *
 * Regel 22: no innerHTML, only attribute toggles.
 * Regel 26: standalone (no shared utils required).
 * Regel 37/40: respects aria-live="polite" on the host container.
 */

class BrandnoozVariantPerks {
  constructor(host) {
    this.host = host;
    this.panels = host.querySelectorAll('[data-variant-id]');
    if (!this.panels.length) return;
    this.boundOnVariantChange = this.onVariantChange.bind(this);
    document.addEventListener('on:variant:change', this.boundOnVariantChange);
    // Standard-Dawn fires plain 'change' on <variant-selects>; subscribe too.
    const sectionId = host.dataset.sectionId;
    if (sectionId) {
      const selects = document.querySelector(`variant-selects[data-section="${sectionId}"]`);
      if (selects) selects.addEventListener('change', this.boundOnDawnChange = this.onDawnChange.bind(this));
    }
  }

  showVariant(variantId) {
    let matched = false;
    this.panels.forEach((panel) => {
      if (panel.dataset.variantId === String(variantId)) {
        panel.removeAttribute('hidden');
        matched = true;
      } else {
        panel.setAttribute('hidden', '');
      }
    });
    return matched;
  }

  onVariantChange(event) {
    const variant = event && event.detail && event.detail.variant;
    if (!variant || !variant.id) return;
    this.showVariant(variant.id);
  }

  onDawnChange(event) {
    const target = event && event.target && event.target.closest('variant-selects');
    if (!target) return;
    const currentVariant = target.currentVariant || target.getVariantData?.();
    const variantId = currentVariant?.id;
    if (variantId) this.showVariant(variantId);
  }
}

function initBrandnoozVariantPerks() {
  document.querySelectorAll('[data-brandnooz-variant-perks]').forEach((host) => {
    if (host.dataset.brandnoozVariantPerksInit === '1') return;
    host.dataset.brandnoozVariantPerksInit = '1';
    new BrandnoozVariantPerks(host);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initBrandnoozVariantPerks);
} else {
  initBrandnoozVariantPerks();
}

document.addEventListener('shopify:section:load', initBrandnoozVariantPerks);
