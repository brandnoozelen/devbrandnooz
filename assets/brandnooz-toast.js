/**
 * brandnooz-toast — barrierefreie Toast-Notifications.
 *
 * ES-Module. Verwendung:
 *   <script type="module" src="{{ 'brandnooz-toast.js' | asset_url }}"></script>
 *   import { showToast } from '{{ 'brandnooz-toast.js' | asset_url }}';
 *   showToast('Artikel hinzugefuegt.', { variant: 'success' });
 *
 * Features:
 *   - Mehrere Toasts werden untereinander gestapelt (Queue per Container).
 *   - Variants: 'info' (Default), 'success', 'warning', 'error'.
 *   - Auto-Dismiss nach durationMs (Default 4000), pausiert bei Hover/Focus.
 *   - aria-live="polite" (info/success) bzw. "assertive" (warning/error) — Regel 39.
 *   - User-Facing-Strings werden vom Aufrufer reingegeben (Regel 31).
 *   - Kein innerHTML — Text via textContent, Icons via <template>+cloneNode (Regel 22).
 *
 * Container wird einmalig pro Document erzeugt. Styling via CSS-Klassen
 * (siehe assets/brandnooz-toast.css, optional vom Aufrufer mitgeladen).
 */

const VARIANTS = ['info', 'success', 'warning', 'error'];
const ASSERTIVE_VARIANTS = new Set(['warning', 'error']);
const DEFAULT_DURATION_MS = 4000;
const CONTAINER_ID = 'brandnooz-toast-container';

function ensureContainer(doc) {
  let container = doc.getElementById(CONTAINER_ID);
  if (container) return container;
  container = doc.createElement('div');
  container.id = CONTAINER_ID;
  container.className = 'brandnooz-toast-container';
  container.setAttribute('aria-label', 'Benachrichtigungen');
  doc.body.appendChild(container);
  return container;
}

function createToastElement(doc, variant) {
  const toast = doc.createElement('div');
  toast.className = `brandnooz-toast brandnooz-toast--${variant}`;
  toast.setAttribute('role', ASSERTIVE_VARIANTS.has(variant) ? 'alert' : 'status');
  toast.setAttribute(
    'aria-live',
    ASSERTIVE_VARIANTS.has(variant) ? 'assertive' : 'polite',
  );
  toast.setAttribute('tabindex', '0');
  return toast;
}

/**
 * Zeigt einen Toast an.
 *
 * @param {string} message - User-facing-Text. MUSS bereits uebersetzt sein (Regel 31).
 * @param {object} [options]
 * @param {'info'|'success'|'warning'|'error'} [options.variant='info']
 * @param {number} [options.durationMs=4000] - Auto-Dismiss-Zeit. 0 = bleibt bis Klick.
 * @param {Document} [options.document=window.document] - Fuer Test-Isolation.
 * @returns {function} dismiss() - manuelles Entfernen.
 */
export function showToast(message, options = {}) {
  if (typeof message !== 'string') {
    throw new TypeError('showToast: message muss ein String sein');
  }
  const {
    variant = 'info',
    durationMs = DEFAULT_DURATION_MS,
    document: doc = typeof window !== 'undefined' ? window.document : null,
  } = options;

  if (!doc) {
    throw new Error('showToast: kein Document — entweder im Browser laufen oder options.document setzen');
  }
  if (!VARIANTS.includes(variant)) {
    throw new TypeError(`showToast: variant muss eine von ${VARIANTS.join(', ')} sein`);
  }

  const container = ensureContainer(doc);
  const toast = createToastElement(doc, variant);

  const text = doc.createElement('span');
  text.className = 'brandnooz-toast__text';
  text.textContent = message;
  toast.appendChild(text);

  const closeBtn = doc.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'brandnooz-toast__close';
  closeBtn.setAttribute('aria-label', 'Benachrichtigung schliessen');
  closeBtn.textContent = '×';
  toast.appendChild(closeBtn);

  container.appendChild(toast);

  let timer = null;
  let dismissed = false;

  const dismiss = () => {
    if (dismissed) return;
    dismissed = true;
    if (timer) clearTimeout(timer);
    if (toast.parentNode) toast.parentNode.removeChild(toast);
  };

  closeBtn.addEventListener('click', dismiss);

  if (durationMs > 0) {
    timer = setTimeout(dismiss, durationMs);
    const pause = () => {
      if (timer) clearTimeout(timer);
      timer = null;
    };
    const resume = () => {
      if (timer === null && !dismissed) timer = setTimeout(dismiss, durationMs);
    };
    toast.addEventListener('mouseenter', pause);
    toast.addEventListener('mouseleave', resume);
    toast.addEventListener('focusin', pause);
    toast.addEventListener('focusout', resume);
  }

  return dismiss;
}

/**
 * Entfernt alle aktiven Toasts. Praktisch beim Page-Wechsel ueber History-API.
 */
export function clearToasts(doc = typeof window !== 'undefined' ? window.document : null) {
  if (!doc) return;
  const container = doc.getElementById(CONTAINER_ID);
  if (!container) return;
  while (container.firstChild) container.removeChild(container.firstChild);
}
