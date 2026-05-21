/**
 * Brandnooz Wishlist — localStorage-basiertes Heart-Toggle auf Produkt-Karten (BR-08).
 *
 * Persistiert eine Liste von Product-IDs unter dem Key `brandnooz-wishlist`.
 * Kein Backend, kein Customer-Login noetig. Pro Browser/Geraet getrennt.
 *
 * Wird ueber `<button data-brandnooz-wishlist>` aktiviert. Verdrahtung beim
 * DOMContentLoaded und bei Dynamic-Section-Reload (z.B. nach Filter-Wechsel).
 */

export const STORAGE_KEY = 'brandnooz-wishlist';

function safeStorage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch (_e) {
    return null;
  }
}

export function readWishlist() {
  const storage = safeStorage();
  if (!storage) return new Set();
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.map(String));
  } catch (_e) {
    return new Set();
  }
}

export function writeWishlist(set) {
  const storage = safeStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(Array.from(set)));
  } catch (_e) {
    /* quota exceeded — ignore */
  }
}

export function toggleWishlist(productId) {
  const set = readWishlist();
  const id = String(productId);
  if (set.has(id)) {
    set.delete(id);
  } else {
    set.add(id);
  }
  writeWishlist(set);
  return set.has(id);
}

export function hydrateButtons(root) {
  const scope = root || document;
  const set = readWishlist();
  const buttons = scope.querySelectorAll('[data-brandnooz-wishlist]');
  buttons.forEach((button) => {
    if (button.dataset.brandnoozWishlistHydrated === 'true') return;
    const productId = String(button.dataset.productId || '');
    if (!productId) return;
    applyState(button, set.has(productId));
    button.addEventListener('click', onClick);
    button.dataset.brandnoozWishlistHydrated = 'true';
  });
}

function applyState(button, isActive) {
  button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  button.classList.toggle('brandnooz-product-card__wishlist--active', isActive);
  const label = isActive ? button.dataset.labelRemove : button.dataset.labelAdd;
  if (label) button.setAttribute('aria-label', label);
}

function onClick(event) {
  event.preventDefault();
  event.stopPropagation();
  const button = event.currentTarget;
  const productId = String(button.dataset.productId || '');
  if (!productId) return;
  const isActive = toggleWishlist(productId);
  applyState(button, isActive);
  button.dispatchEvent(
    new CustomEvent('brandnooz:wishlist-change', {
      bubbles: true,
      detail: { productId, isActive },
    })
  );
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => hydrateButtons());
  } else {
    hydrateButtons();
  }
  document.addEventListener('brandnooz:section-reload', (event) => {
    hydrateButtons(event.target || document);
  });
}
