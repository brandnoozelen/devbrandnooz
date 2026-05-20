/**
 * brandnooz-newsletter-popup — Custom-Element fuer S4-T05.
 *
 * Triggert nach Time-Delay und/oder Exit-Intent. Speichert Dismiss-
 * Zeitstempel im localStorage, blockt Re-Display fuer N Tage.
 *
 * Regel 22: kein innerHTML.
 * Regel 30: ES-Module.
 * Regel 37: Focus-Trap via brandnooz-focus-trap.js.
 * Regel 39: aria-hidden Toggle, role="dialog".
 */

import { trapFocusIn } from './brandnooz-focus-trap.js';

const STORAGE_KEY = 'brandnooz-newsletter-popup-dismissed-at';
const EXIT_INTENT_THRESHOLD = 10; // px from top viewport edge
const FORM_SUBMITTED_KEY = 'brandnooz-newsletter-popup-submitted-at';

class BrandnoozNewsletterPopup extends HTMLElement {
  constructor() {
    super();
    this.releaseFocus = null;
    this.timeTimer = null;
    this.shown = false;
    this.handleMouseLeave = this.handleMouseLeave.bind(this);
  }

  connectedCallback() {
    this.trigger = this.dataset.trigger || 'both';
    this.delayMs = parseInt(this.dataset.delayMs, 10) || 30000;
    this.cookieDays = parseInt(this.dataset.cookieDays, 10) || 30;
    this.skipPaths = (this.dataset.skipPaths || '')
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);

    this.dialog = this.querySelector('[data-popup-dialog]');
    this.closeButtons = Array.from(this.querySelectorAll('[data-popup-close]'));
    this.backdrop = this.querySelector('[data-popup-backdrop]');
    this.initialFocusEl = this.querySelector('[data-popup-initial-focus]');
    this.form = this.querySelector('form');

    if (this.isOnSkippedPath()) return;
    if (this.isSuppressed()) return;

    this.closeButtons.forEach((btn) => btn.addEventListener('click', () => this.dismiss()));
    if (this.backdrop) this.backdrop.addEventListener('click', () => this.dismiss());
    if (this.form) {
      this.form.addEventListener('submit', () => this.markSubmitted());
    }

    if (this.trigger === 'time' || this.trigger === 'both') {
      this.timeTimer = setTimeout(() => this.show(), this.delayMs);
    }
    if (this.trigger === 'exit_intent' || this.trigger === 'both') {
      document.addEventListener('mouseleave', this.handleMouseLeave);
    }
  }

  disconnectedCallback() {
    if (this.timeTimer) clearTimeout(this.timeTimer);
    document.removeEventListener('mouseleave', this.handleMouseLeave);
    if (this.releaseFocus) this.releaseFocus();
  }

  isOnSkippedPath() {
    if (!this.skipPaths.length) return false;
    const path = window.location.pathname || '/';
    return this.skipPaths.some((skip) => path === skip || path.startsWith(skip + '/'));
  }

  isSuppressed() {
    try {
      const dismissedAt = localStorage.getItem(STORAGE_KEY);
      if (dismissedAt) {
        const age = Date.now() - parseInt(dismissedAt, 10);
        if (age < this.cookieDays * 86400 * 1000) return true;
      }
      const submittedAt = localStorage.getItem(FORM_SUBMITTED_KEY);
      if (submittedAt) {
        const age = Date.now() - parseInt(submittedAt, 10);
        if (age < 365 * 86400 * 1000) return true; // 1 Jahr nach Submit
      }
    } catch (err) {
      // localStorage nicht verfuegbar (Privacy-Mode); zeige Popup wie normal
      console.warn('brandnooz-newsletter-popup: localStorage nicht verfuegbar', err);
    }
    return false;
  }

  handleMouseLeave(event) {
    if (this.shown) return;
    if (event.clientY > EXIT_INTENT_THRESHOLD) return;
    this.show();
  }

  show() {
    if (this.shown) return;
    this.shown = true;
    this.hidden = false;
    this.classList.add('is-open');
    document.body.classList.add('brandnooz-newsletter-popup-is-open');

    if (this.dialog) {
      this.releaseFocus = trapFocusIn(this.dialog, {
        onEscape: () => this.dismiss(),
        initialFocus: this.initialFocusEl || undefined,
      });
    }
  }

  dismiss() {
    if (!this.shown) return;
    try {
      localStorage.setItem(STORAGE_KEY, String(Date.now()));
    } catch (err) {
      console.warn('brandnooz-newsletter-popup: localStorage write fehlgeschlagen', err);
    }
    this.hide();
  }

  hide() {
    this.hidden = true;
    this.classList.remove('is-open');
    document.body.classList.remove('brandnooz-newsletter-popup-is-open');
    if (this.releaseFocus) {
      this.releaseFocus();
      this.releaseFocus = null;
    }
    this.shown = false;
  }

  markSubmitted() {
    try {
      localStorage.setItem(FORM_SUBMITTED_KEY, String(Date.now()));
    } catch (err) {
      console.warn('brandnooz-newsletter-popup: localStorage write fehlgeschlagen', err);
    }
  }
}

if (!customElements.get('brandnooz-newsletter-popup')) {
  customElements.define('brandnooz-newsletter-popup', BrandnoozNewsletterPopup);
}
