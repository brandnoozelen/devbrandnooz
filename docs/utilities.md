# Shared Utilities

Drei wiederverwendbare ES-Module-Utilities im `assets/`-Ordner. Sie setzen die Entwicklungsregeln 22 (kein `innerHTML`), 26 (Reuse statt Neuschreiben), 37 (Focus-Trap), 39 (aria-live) und 30 (kein Top-Level-Global) bei Custom-Code mechanisch durch.

> **Naming-Konvention:** Alle eigenen Utility-/Component-Files starten mit `brandnooz-` als Prefix. Damit sind sie auf einen Blick von Standard-Dawn-Files unterscheidbar, ESLint kann strikte Regeln nur darauf anwenden (siehe `.eslintrc.json`-Override `assets/brandnooz-*.js`), und Updates an Standard-Dawn-Files überschreiben sie nicht.

## 1. Übersicht

| Modul | Datei | Verantwortung |
| --- | --- | --- |
| Color-Utils | `assets/brandnooz-color-utils.js` | Hex/RGB-Konvertierung, WCAG-Luminance/-Contrast, lesbare Textfarbe wählen |
| Focus-Trap | `assets/brandnooz-focus-trap.js` | Modal/Drawer-Focus binden, Tab/Shift+Tab/Esc, Focus-Restore |
| Toast | `assets/brandnooz-toast.js` | barrierefreie Notifications mit aria-live, Auto-Dismiss, Variants |

Alle drei sind **ES-Module** (`export`) — werden via `<script type="module" src="…">` oder via `import { … } from '…'` in anderen Modulen geladen.

## 2. `brandnooz-color-utils`

### Exports
- `hexToRgb(hex: string): { r, g, b }` — wirft TypeError bei ungültigem Input.
- `rgbToHex({ r, g, b }): string` — Output `#rrggbb`, clamped auf 0–255.
- `relativeLuminance({ r, g, b }): number` — WCAG 2.1, 0..1.
- `contrastRatio(rgb1, rgb2): number` — WCAG 2.1, 1..21.
- `pickReadableTextColor(background): string` — `'#000000'` oder `'#ffffff'`, je nach besserem Kontrast.
- `mixHex(color1: string, color2: string, alpha: number): string` — lineare RGB-Mischung, alpha clamped 0..1.

### Beispiel
```liquid
<script type="module">
  import { pickReadableTextColor } from '{{ 'brandnooz-color-utils.js' | asset_url }}';
  document.documentElement.style.setProperty(
    '--auto-text',
    pickReadableTextColor('{{ section.settings.background_color }}')
  );
</script>
```

## 3. `brandnooz-focus-trap`

### Exports
- `getFocusableElements(container: Element): Element[]` — sichtbare, nicht-inerte Tabindex-Kandidaten.
- `trapFocusIn(container: Element, options?): () => void` — aktiviert den Trap, Rückgabe ist die Release-Funktion.

### Optionen
- `onEscape(event)` — Callback für ESC (z. B. Modal schließen).
- `initialFocus` — Element oder Selektor, das zuerst fokussiert wird (Default: erstes fokussierbares Element).

### Verhalten (Regel 37)
- `Tab` am letzten fokussierbaren Element → springt zum ersten.
- `Shift+Tab` am ersten → springt zum letzten.
- `Esc` ruft `onEscape` (falls gesetzt) und stoppt Default-Behavior.
- Beim Release wird das vorher fokussierte Element wiederhergestellt.

### Beispiel
```js
import { trapFocusIn } from '{{ 'brandnooz-focus-trap.js' | asset_url }}';

const dialog = document.querySelector('[data-cool-box-modal]');
const release = trapFocusIn(dialog, {
  onEscape: () => closeModal(),
  initialFocus: '[data-modal-primary-button]',
});

// beim Modal-Schliessen
release();
```

## 4. `brandnooz-toast`

### Exports
- `showToast(message: string, options?): () => void` — Rückgabe ist `dismiss()` für manuelles Entfernen.
- `clearToasts(document?)` — entfernt alle aktiven Toasts.

### Optionen
- `variant`: `'info'` (Default) | `'success'` | `'warning'` | `'error'`
- `durationMs`: Number (Default `4000`). `0` = Toast bleibt bis manueller Dismiss.
- `document`: für Test-Isolation injizierbar (Default `window.document`).

### Verhalten (Regel 39, 31, 22)
- `info` / `success` → `role="status"` + `aria-live="polite"`.
- `warning` / `error` → `role="alert"` + `aria-live="assertive"`.
- Auto-Dismiss pausiert bei `mouseenter` / `focusin`, läuft bei `mouseleave` / `focusout` weiter.
- Container `#brandnooz-toast-container` wird einmalig erzeugt und bei Bedarf wiederverwendet.
- **`message`** wird via `textContent` gesetzt — kein `innerHTML`. Aufrufer ist verantwortlich für Übersetzung (Regel 31).

### Beispiel
```js
import { showToast } from '{{ 'brandnooz-toast.js' | asset_url }}';

const dismiss = showToast(
  window.theme.strings.brandnoozCartShippingThresholdReached,
  { variant: 'success', durationMs: 5000 }
);

// optional: Toast manuell entfernen
// dismiss();
```

## 5. CSS für Toast (optional)

Das Modul rendert nur die DOM-Struktur. Für das Styling wird empfohlen, ein eigenes Stylesheet `assets/brandnooz-toast.css` anzulegen mit den Klassen:

```
.brandnooz-toast-container { position: fixed; top: var(--spacing-3); right: var(--spacing-3); z-index: 1000; }
.brandnooz-toast { /* Card-Style */ }
.brandnooz-toast--info    { /* neutral */ }
.brandnooz-toast--success { /* accent_1 */ }
.brandnooz-toast--warning { /* warm */ }
.brandnooz-toast--error   { /* error */ }
.brandnooz-toast__text { … }
.brandnooz-toast__close { /* unstyled button */ }
```

Stylesheet wird in `layout/theme.liquid` via `{{ 'brandnooz-toast.css' | asset_url | stylesheet_tag }}` eingebunden.

## 6. Tests

Alle drei Module haben Tests unter `tests/`. Aufruf:

```bash
npm test
```

- `tests/brandnooz-color-utils.test.mjs` — 14 Tests (Logik, voll abgedeckt)
- `tests/brandnooz-focus-trap.test.mjs` — Smoke-Tests (Module-Loading, Export-Sanity)
- `tests/brandnooz-toast.test.mjs` — 8 Tests mit Mock-Document, deckt Render, ARIA-Attribute, Lifecycle ab

Test-Runner ist Node's eingebauter `node --test` (zero-config seit Node 18). Kein zusätzliches Framework nötig.

## 7. Wann verwende ich was?

| Situation | Empfehlung |
| --- | --- |
| Modal/Drawer öffnen | `trapFocusIn` (Regel 37) |
| Async-Feedback an User („Hinzugefügt", „Fehler") | `showToast` (Regel 39) |
| Kontrast einer dynamisch gesetzten Farbe prüfen | `contrastRatio` |
| Schwarzen oder weißen Text auf Brand-Color rendern | `pickReadableTextColor` |
| Hover-State zwischen zwei Brand-Colors interpolieren | `mixHex` |

## 8. Verweise

- Entwicklungsregeln 22, 30, 31, 37, 39 (`Entwicklungsregeln.pdf`)
- [Code-Quality-Workflow](code-quality.md)
- [Design-Tokens](design-tokens.md)
- [Translations](translations.md)
- Standard-Dawn `trapFocus`/`removeTrapFocus` in `assets/global.js` — Legacy, durch `brandnooz-focus-trap` ersetzt für Custom-Code.
