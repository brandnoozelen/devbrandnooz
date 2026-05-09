/**
 * brandnooz-focus-trap — Modal-/Drawer-Focus-Trap (Regel 37).
 *
 * ES-Module. Bindet Tab/Shift+Tab und Esc innerhalb eines Containers.
 * Importieren via:
 *   import { trapFocusIn, releaseFocusFrom }
 *     from '{{ 'brandnooz-focus-trap.js' | asset_url }}';
 *
 * Verwendung:
 *   const release = trapFocusIn(myDialog, { onEscape: () => myDialog.close() });
 *   // …
 *   release(); // bei Modal-Schliessen
 *
 * Speichert den vorher fokussierten Knoten und stellt ihn beim release wieder her.
 */

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
  'audio[controls]',
  'video[controls]',
  '[contenteditable]:not([contenteditable="false"])',
].join(',');

/**
 * Liest die fokussierbaren Elemente eines Containers (sichtbar + nicht inert).
 */
export function getFocusableElements(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter((el) => {
    const style = el.ownerDocument.defaultView.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden' && !el.hasAttribute('inert');
  });
}

/**
 * Aktiviert einen Focus-Trap auf dem gegebenen Container.
 * Rueckgabe: release()-Funktion. Aufrufen, wenn der Trap deaktiviert werden soll.
 *
 * Optionen:
 *   - onEscape:     Callback fuer Escape-Taste (z. B. Modal schliessen)
 *   - initialFocus: Element oder Selektor, das initial fokussiert wird
 *                   (Default: erstes fokussierbares Element)
 */
export function trapFocusIn(container, options = {}) {
  if (!container || typeof container.querySelectorAll !== 'function') {
    throw new TypeError('trapFocusIn: container ist kein DOM-Element');
  }
  const { onEscape, initialFocus } = options;
  const previouslyFocused = container.ownerDocument.activeElement;

  const focusables = getFocusableElements(container);
  const initialTarget =
    typeof initialFocus === 'string' ? container.querySelector(initialFocus) : initialFocus;
  const target = initialTarget || focusables[0] || container;
  if (target && typeof target.focus === 'function') {
    target.focus();
  }

  const handleKeydown = (event) => {
    if (event.key === 'Escape' && typeof onEscape === 'function') {
      event.preventDefault();
      onEscape(event);
      return;
    }
    if (event.key !== 'Tab') return;

    const current = getFocusableElements(container);
    if (current.length === 0) {
      event.preventDefault();
      return;
    }
    const first = current[0];
    const last = current[current.length - 1];
    const active = container.ownerDocument.activeElement;

    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  container.addEventListener('keydown', handleKeydown);

  return function release() {
    container.removeEventListener('keydown', handleKeydown);
    if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
      previouslyFocused.focus();
    }
  };
}
