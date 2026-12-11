/**
 * bn-newsletter — Custom-Element fuer die Klaviyo-Newsletter-Anmeldung.
 *
 * Sendet die E-Mail client-seitig an Klaviyos "Create Client Subscription":
 *   POST https://a.klaviyo.com/client/subscriptions?company_id=<public_key>
 * Es wird ausschliesslich der OEFFENTLICHE Company-/Site-ID-Key genutzt
 * (Regel 22-25). Erfolg = HTTP 202 (kein Body).
 *
 * Double-Opt-in & 5%-Rabatt laufen in Klaviyo (Listen-Opt-in + Welcome-Flow),
 * nicht im Theme.
 *
 * Regel 30: ES-Modul, Custom-Element. Regel 31: keine hardcoded User-Strings
 * (alle Texte kommen per data-* aus dem Liquid/Locales). Regel 34-36: Validierung,
 * Lade-State, .catch() mit Feedback, kein leerer catch. Regel 22: kein innerHTML.
 */

import { showToast } from './brandnooz-toast.js';

const KLAVIYO_ENDPOINT = 'https://a.klaviyo.com/client/subscriptions';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SUCCESS_STATUS = 202;

class BnNewsletter extends HTMLElement {
  connectedCallback() {
    this.form = this.querySelector('[data-bn-newsletter-form]');
    this.input = this.querySelector('[data-bn-newsletter-input]');
    this.button = this.querySelector('[data-bn-newsletter-submit]');
    this.honeypot = this.querySelector('[data-bn-newsletter-honeypot]');
    this.feedback = this.querySelector('[data-bn-newsletter-feedback]');
    if (!this.form || !this.input || !this.button) return;

    this.companyId = this.dataset.companyId || '';
    this.listId = this.dataset.listId || '';
    this.revision = this.dataset.revision || '';
    this.customSource = this.dataset.customSource || 'Newsletter Section';

    this.onSubmit = this.onSubmit.bind(this);
    this.form.addEventListener('submit', this.onSubmit);
  }

  disconnectedCallback() {
    if (this.form) this.form.removeEventListener('submit', this.onSubmit);
  }

  setFeedback(message, kind) {
    if (!this.feedback) return;
    this.feedback.textContent = message;
    this.feedback.classList.toggle('is-error', kind === 'error');
    this.feedback.classList.toggle('is-success', kind === 'success');
  }

  setLoading(isLoading) {
    this.button.disabled = isLoading;
    this.button.setAttribute('aria-busy', isLoading ? 'true' : 'false');
  }

  async onSubmit(event) {
    event.preventDefault();

    // Honeypot: von Bots befuellt -> still abbrechen (Erfolg vortaeuschen).
    if (this.honeypot && this.honeypot.value) {
      this.form.reset();
      return;
    }

    const email = (this.input.value || '').trim();
    if (!EMAIL_RE.test(email)) {
      this.setFeedback(this.dataset.msgInvalid, 'error');
      this.input.focus();
      return;
    }

    if (!this.companyId || !this.listId) {
      // Fehlkonfiguration (kein Key/Liste) — nur fuer Redakteur sichtbar machen.
      this.setFeedback(this.dataset.msgConfig, 'error');
      return;
    }

    this.setLoading(true);
    this.setFeedback(this.dataset.msgSubmitting, null);

    try {
      const response = await fetch(
        `${KLAVIYO_ENDPOINT}?company_id=${encodeURIComponent(this.companyId)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', revision: this.revision },
          body: JSON.stringify(this.buildPayload(email)),
        },
      );

      if (response.status === SUCCESS_STATUS || response.ok) {
        this.setFeedback(this.dataset.msgSuccess, 'success');
        showToast(this.dataset.msgSuccess, { variant: 'success' });
        this.form.reset();
      } else {
        this.handleError();
      }
    } catch (err) {
      // Netzwerk-/CORS-Fehler — kein leerer catch (Regel 36).
      console.error('bn-newsletter: Klaviyo-Anfrage fehlgeschlagen', err);
      this.handleError();
    } finally {
      this.setLoading(false);
    }
  }

  handleError() {
    this.setFeedback(this.dataset.msgError, 'error');
    showToast(this.dataset.msgError, { variant: 'error' });
  }

  buildPayload(email) {
    return {
      data: {
        type: 'subscription',
        attributes: {
          custom_source: this.customSource,
          profile: {
            data: {
              type: 'profile',
              attributes: {
                email,
                subscriptions: { email: { marketing: { consent: 'SUBSCRIBED' } } },
              },
            },
          },
        },
        relationships: { list: { data: { type: 'list', id: this.listId } } },
      },
    };
  }
}

if (!customElements.get('bn-newsletter')) {
  customElements.define('bn-newsletter', BnNewsletter);
}
