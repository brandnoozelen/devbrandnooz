/**
 * Brandnooz Wishlist — localStorage-basiert (kein Backend, pro Browser/Gerät).
 *
 * - Heart-Toggle auf Produkt-Karten (`<button data-brandnooz-wishlist>`).
 * - Header-Drawer (`[data-wishlist-root]`) listet die gemerkten Produkte und
 *   zeigt den Zähler-Badge. Öffnen/Schließen mit Focus-Trap, ESC, Overlay-Klick.
 *
 * Speicherformat: Array von Objekten {id, handle, title, url, image, price}.
 * Alte Daten (reines Array von IDs) werden abwärtskompatibel gelesen.
 *
 * Cross-Device-Sync kommt mit Sprint 12 (Customer-Account-Extension).
 */

export const STORAGE_KEY = 'brandnooz-wishlist';
const CHANGE_EVENT = 'brandnooz:wishlist-change';

function safeStorage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch (_e) {
    return null;
  }
}

function normalizeItem(entry) {
  if (entry === null || entry === undefined) return null;
  // Abwärtskompatibel: altes Format war eine reine ID (String/Number).
  if (typeof entry === 'string' || typeof entry === 'number') {
    return { id: String(entry) };
  }
  if (typeof entry === 'object' && entry.id !== null && entry.id !== undefined) {
    return {
      id: String(entry.id),
      handle: entry.handle ? String(entry.handle) : '',
      title: entry.title ? String(entry.title) : '',
      url: entry.url ? String(entry.url) : '',
      image: entry.image ? String(entry.image) : '',
      price: entry.price ? String(entry.price) : '',
    };
  }
  return null;
}

export function readItems() {
  const storage = safeStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeItem).filter(Boolean);
  } catch (_e) {
    return [];
  }
}

export function readIds() {
  return new Set(readItems().map((item) => item.id));
}

function writeItems(items) {
  const storage = safeStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (_e) {
    /* quota exceeded — ignore */
  }
}

export function count() {
  return readItems().length;
}

export function toggleWishlist(itemData) {
  const id = String(itemData.id || '');
  if (!id) return false;
  const items = readItems();
  const index = items.findIndex((item) => item.id === id);
  let isActive;
  if (index >= 0) {
    items.splice(index, 1);
    isActive = false;
  } else {
    items.push(normalizeItem(itemData));
    isActive = true;
  }
  writeItems(items);
  emitChange();
  return isActive;
}

function emitChange() {
  if (typeof document === 'undefined') return;
  document.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { count: count() } }));
}

/* ---------- Produkt-Karten-Buttons ---------- */

export function hydrateButtons(root) {
  const scope = root || document;
  const ids = readIds();
  scope.querySelectorAll('[data-brandnooz-wishlist]').forEach((button) => {
    if (button.dataset.brandnoozWishlistHydrated === 'true') return;
    const productId = String(button.dataset.productId || '');
    if (!productId) return;
    applyState(button, ids.has(productId));
    button.addEventListener('click', onButtonClick);
    button.dataset.brandnoozWishlistHydrated = 'true';
  });
}

function applyState(button, isActive) {
  button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  button.classList.toggle('brandnooz-product-card__wishlist--active', isActive);
  const label = isActive ? button.dataset.labelRemove : button.dataset.labelAdd;
  if (label) button.setAttribute('aria-label', label);
}

function onButtonClick(event) {
  event.preventDefault();
  event.stopPropagation();
  const button = event.currentTarget;
  const data = {
    id: button.dataset.productId,
    handle: button.dataset.handle,
    title: button.dataset.title,
    url: button.dataset.url,
    image: button.dataset.image,
    price: button.dataset.price,
  };
  if (!data.id) return;
  applyState(button, toggleWishlist(data));
}

/* ---------- Header-Drawer ---------- */

function safeUrl(value) {
  const url = String(value || '').trim();
  if (url.startsWith('/') || /^https:\/\//i.test(url)) return url;
  return '';
}

function buildItemNode(item, removeLabel) {
  const li = document.createElement('li');
  li.className = 'brandnooz-wishlist__item';

  const link = document.createElement('a');
  link.className = 'brandnooz-wishlist__item-link';
  link.href = safeUrl(item.url) || '#';

  const imgSrc = safeUrl(item.image);
  if (imgSrc) {
    const img = document.createElement('img');
    img.className = 'brandnooz-wishlist__item-image';
    img.src = imgSrc;
    img.alt = '';
    img.loading = 'lazy';
    img.width = 64;
    img.height = 64;
    link.appendChild(img);
  }

  const meta = document.createElement('span');
  meta.className = 'brandnooz-wishlist__item-meta';
  const title = document.createElement('span');
  title.className = 'brandnooz-wishlist__item-title';
  title.textContent = item.title || '';
  meta.appendChild(title);
  if (item.price) {
    const price = document.createElement('span');
    price.className = 'brandnooz-wishlist__item-price';
    price.textContent = item.price;
    meta.appendChild(price);
  }
  link.appendChild(meta);
  li.appendChild(link);

  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'brandnooz-wishlist__item-remove';
  remove.dataset.id = item.id;
  remove.setAttribute('aria-label', `${removeLabel} ${item.title || ''}`.trim());
  remove.textContent = '×';
  li.appendChild(remove);

  return li;
}

function renderDrawer(root) {
  const list = root.querySelector('[data-wishlist-list]');
  const empty = root.querySelector('[data-wishlist-empty]');
  const panel = root.querySelector('[data-wishlist-panel]');
  if (!list || !panel) return;
  const items = readItems();
  const removeLabel = panel.dataset.labelRemove || '';

  list.textContent = '';
  items.forEach((item) => list.appendChild(buildItemNode(item, removeLabel)));
  if (empty) empty.hidden = items.length > 0;

  updateBadge(root, items.length);
}

function updateBadge(root, value) {
  const badge = root.querySelector('[data-wishlist-count]');
  if (!badge) return;
  const num = typeof value === 'number' ? value : count();
  badge.textContent = num < 100 ? String(num) : '99+';
  badge.hidden = num <= 0;
}

function openDrawer(root) {
  const panel = root.querySelector('[data-wishlist-panel]');
  const overlay = root.querySelector('[data-wishlist-overlay]');
  const toggle = root.querySelector('[data-wishlist-toggle]');
  if (!panel) return;
  renderDrawer(root);
  panel.hidden = false;
  if (overlay) overlay.hidden = false;
  document.body.classList.add('overflow-hidden');
  if (toggle) toggle.setAttribute('aria-expanded', 'true');
  if (typeof trapFocus === 'function') trapFocus(panel);
}

function closeDrawer(root) {
  const panel = root.querySelector('[data-wishlist-panel]');
  const overlay = root.querySelector('[data-wishlist-overlay]');
  const toggle = root.querySelector('[data-wishlist-toggle]');
  if (!panel) return;
  panel.hidden = true;
  if (overlay) overlay.hidden = true;
  document.body.classList.remove('overflow-hidden');
  if (toggle) toggle.setAttribute('aria-expanded', 'false');
  if (typeof removeTrapFocus === 'function') removeTrapFocus(toggle);
}

function hydrateDrawer(root) {
  if (root.dataset.wishlistHydrated === 'true') return;
  root.dataset.wishlistHydrated = 'true';

  const toggle = root.querySelector('[data-wishlist-toggle]');
  const overlay = root.querySelector('[data-wishlist-overlay]');
  const closeBtn = root.querySelector('[data-wishlist-close]');
  const list = root.querySelector('[data-wishlist-list]');

  if (toggle) toggle.addEventListener('click', () => openDrawer(root));
  if (overlay) overlay.addEventListener('click', () => closeDrawer(root));
  if (closeBtn) closeBtn.addEventListener('click', () => closeDrawer(root));

  root.addEventListener('keyup', (event) => {
    if (event.code && event.code.toUpperCase() === 'ESCAPE') closeDrawer(root);
  });

  if (list) {
    list.addEventListener('click', (event) => {
      const button = event.target.closest('[data-wishlist-remove], .brandnooz-wishlist__item-remove');
      if (!button) return;
      toggleWishlist({ id: button.dataset.id });
      renderDrawer(root);
    });
  }

  updateBadge(root);
}

function hydrate(root) {
  hydrateButtons(root);
  (root || document).querySelectorAll('[data-wishlist-root]').forEach(hydrateDrawer);
}

if (typeof document !== 'undefined') {
  const run = () => hydrate(document);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
  // Section Rendering API: nach Reload neu verdrahten (Regel E3).
  document.addEventListener('shopify:section:load', (event) => hydrate(event.target || document));
  document.addEventListener('brandnooz:section-reload', (event) => hydrate(event.target || document));
  // Badge aller Drawer aktuell halten, wenn sich die Liste ändert.
  document.addEventListener(CHANGE_EVENT, () => {
    document.querySelectorAll('[data-wishlist-root]').forEach((root) => updateBadge(root));
  });
}
