/**
 * brandnooz-consent-banner — DSGVO-Consent-Manager fuer S10-T01.
 *
 * Speichert User-Choice in localStorage als JSON:
 *   { decided_at: ISO-Date, consent: { analytics, marketing, personalize, ... } }
 *
 * Setzt Google Consent Mode v2 Signale via gtag('consent', 'update', {...}).
 * Meldet die Wahl außerdem an Shopify (Customer Privacy API), damit Shopify-
 * Statistik, App-Pixel und das Tracking im Checkout dieselbe Einwilligung kennen.
 * brandnooz-consent-init.liquid (im <head>) hat die Defaults und ggf. den
 * gespeicherten Stand schon vor diesem Script geladen.
 *
 * Regel 22: kein innerHTML.
 * Regel 30: ES-Module, kein impliziter Global.
 * Regel 39: ESC schliesst Banner (mit Reject-All).
 * Regel 40: keine onclick-Handler in HTML — alles via addEventListener.
 */

const STORAGE_KEY = 'brandnooz-consent';
const SHOPIFY_CONSENT_FEATURE = { name: 'consent-tracking-api', version: '0.1' };

// Mapping unsere Kategorien -> Google Consent Mode v2 Keys
const CONSENT_MAP = {
  necessary: ['functionality_storage', 'security_storage'],
  analytics: ['analytics_storage'],
  marketing: ['ad_storage', 'ad_user_data', 'ad_personalization'],
  personalize: ['personalization_storage'],
};

class BrandnoozConsentBanner extends HTMLElement {
  constructor() {
    super();
    this.handleKeydown = this.handleKeydown.bind(this);
  }

  connectedCallback() {
    this.panel = this.querySelector('[data-consent-panel]');
    this.categoryInputs = Array.from(this.querySelectorAll('[data-consent-key]'));
    this.actionButtons = Array.from(this.querySelectorAll('[data-consent-action]'));
    this.reopenButton = document.querySelector('[data-consent-reopen]');

    if (this.reopenButton) {
      this.reopenButton.addEventListener('click', () => this.openSettings());
    }
    this.actionButtons.forEach((btn) => {
      btn.addEventListener('click', () => this.handleAction(btn.dataset.consentAction));
    });
    document.addEventListener('keydown', this.handleKeydown);

    const stored = this.loadStored();
    if (stored) {
      this.applyToInputs(stored.consent);
      this.updateShopifyPrivacy(stored.consent, { onlyIfUnset: true });
      this.showReopenButton();
    } else {
      this.show();
    }
  }

  disconnectedCallback() {
    document.removeEventListener('keydown', this.handleKeydown);
  }

  handleAction(action) {
    if (action === 'accept-all') {
      const consent = { necessary: true, analytics: true, marketing: true, personalize: true };
      this.commit(consent);
    } else if (action === 'reject-all') {
      const consent = { necessary: true, analytics: false, marketing: false, personalize: false };
      this.commit(consent);
    } else if (action === 'save') {
      const consent = this.readFromInputs();
      this.commit(consent);
    }
  }

  readFromInputs() {
    const consent = { necessary: true };
    this.categoryInputs.forEach((input) => {
      const key = input.dataset.consentKey;
      if (key === 'necessary') return;
      consent[key] = !!input.checked;
    });
    return consent;
  }

  applyToInputs(consent) {
    this.categoryInputs.forEach((input) => {
      const key = input.dataset.consentKey;
      if (key === 'necessary') return;
      input.checked = !!(consent && consent[key]);
    });
  }

  commit(consent) {
    const gtagSignals = this.toGtagSignals(consent);
    this.persist(consent, gtagSignals);
    this.updateGtag(gtagSignals);
    this.updateShopifyPrivacy(consent);
    this.publishUpdate(consent, gtagSignals);
    this.hide();
    this.showReopenButton();
  }

  publishUpdate(categories, signals) {
    // Fires a generic event so other trackers (Meta Pixel, Klaviyo, etc.)
    // can react to consent changes without coupling to gtag's data model.
    document.dispatchEvent(new CustomEvent('brandnooz:consent:update', {
      detail: { categories, signals },
    }));
  }

  toGtagSignals(consent) {
    const signals = {};
    Object.keys(CONSENT_MAP).forEach((category) => {
      const granted = !!consent[category] || category === 'necessary';
      CONSENT_MAP[category].forEach((gtagKey) => {
        signals[gtagKey] = granted ? 'granted' : 'denied';
      });
    });
    return signals;
  }

  updateGtag(signals) {
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', signals);
    }
  }

  updateShopifyPrivacy(consent, { onlyIfUnset = false } = {}) {
    const shopify = window.Shopify;
    if (!shopify || typeof shopify.loadFeatures !== 'function') return;
    const choice = {
      analytics: !!consent.analytics,
      marketing: !!consent.marketing,
      preferences: !!consent.personalize,
      sale_of_data: !!consent.marketing,
    };
    shopify.loadFeatures([SHOPIFY_CONSENT_FEATURE], (error) => {
      if (error) {
        console.error('brandnooz-consent: Shopify Customer Privacy API nicht geladen', error);
        return;
      }
      const privacy = window.Shopify.customerPrivacy;
      if (!privacy || typeof privacy.setTrackingConsent !== 'function') return;
      // Gespeicherte Wahl nur nachreichen, wenn Shopify noch keine kennt (kein Request pro Seitenaufruf).
      if (onlyIfUnset && typeof privacy.currentVisitorConsent === 'function') {
        const current = privacy.currentVisitorConsent() || {};
        if (current.analytics) return;
      }
      privacy.setTrackingConsent(choice, (result) => {
        if (result && result.error) {
          console.error('brandnooz-consent: Einwilligung an Shopify fehlgeschlagen', result.error);
        }
      });
    });
  }

  persist(consent, gtagSignals) {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          decided_at: new Date().toISOString(),
          consent: gtagSignals, // Original Google-Format direkt speichern, damit Init-Script es lesen kann
          categories: consent, // Unsere Kategorien-Form fuer UI-Pre-Fill
        }),
      );
    } catch (err) {
      console.warn('brandnooz-consent: localStorage write fehlgeschlagen', err);
    }
  }

  loadStored() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return {
        decided_at: parsed.decided_at,
        consent: parsed.categories || {},
      };
    } catch (err) {
      console.warn('brandnooz-consent: localStorage read fehlgeschlagen', err);
      return null;
    }
  }

  show() {
    this.hidden = false;
    this.classList.add('is-open');
  }

  hide() {
    this.hidden = true;
    this.classList.remove('is-open');
  }

  openSettings() {
    this.show();
  }

  showReopenButton() {
    if (this.reopenButton) this.reopenButton.hidden = false;
  }

  handleKeydown(event) {
    if (event.key !== 'Escape') return;
    if (this.hidden) return;
    this.handleAction('reject-all');
  }
}

if (!customElements.get('brandnooz-consent-banner')) {
  customElements.define('brandnooz-consent-banner', BrandnoozConsentBanner);
}
