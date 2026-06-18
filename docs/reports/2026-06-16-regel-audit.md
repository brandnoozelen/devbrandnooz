# Regel-Audit — LeanTheme-Entwicklerregeln (1–47 + E1–E10)

> Datum: 2026-06-16 · Branch: `feature/account-relaunch`
> Maßstab: [`ENTWICKLERREGELN_LeanTheme.md`](../../ENTWICKLERREGELN_LeanTheme.md)
> **Scope:** brandnooz-eigener Code (≈36 Snippets, 17 Sections, 40 Assets). Dawn-Core wurde nicht als Verstoß gewertet, aber dort gefundene Gate-Treffer sind als Kontext gelistet.

## Gesamtbild

**Der brandnooz-eigene Code ist in sehr gutem Zustand.** Die Security-, Architektur-, A11y- und i18n-Regeln sind im selbst geschriebenen Code durchgängig eingehalten. Alle offenen Punkte sind entweder (a) Dawn-Core-Altlasten mit vorab dokumentierter Tech-Debt-Markierung oder (b) kleine, klar umrissene Cleanups.

| Gate | Ergebnis | Regel-Schwelle | Status |
|------|----------|----------------|:---:|
| ESLint (Gate, brandnooz) | 0 Errors / 0 Warnings | 0 Errors, < 10 Warnings | ✅ (M1 behoben) |
| ESLint (`lint:all`, inkl. Dawn) | 0 Errors / 29 Warnings | informativ | ⚪ Dawn-Tech-Debt |
| theme-check | **0 Errors** / 14 Warnings | 0 Errors | ✅ |
| Unit-Tests (Vitest/node:test) | 25/25 grün | grün | ✅ |

---

## Findings (nach Priorität)

### ✅ M1 · ESLint-Gate (Regel 41) — BEHOBEN (2026-06-16)
Alle 29 Warnings betreffen **Dawn-Core-Dateien** (`media-gallery.js`, `quick-add.js`, `predictive-search.js`, `product-info.js`, `pickup-availability.js`, `recipient-form.js`) und sind bereits als *„Regel 22: innerHTML — Standard-Dawn-Stand, Cleanup über Folge-Sprints"* getaggt. **Kein einziges Warning im brandnooz-Code.**
**Befund zusätzlich:** `npm run lint` failte CI nie (ESLint endet bei reinen Warnings mit Exit 0), Regel 41 war also unerzwungen.
**Fix:** `npm run lint` misst jetzt **nur eigenen Code** (`assets/brandnooz-*.js`) **mit `--max-warnings 9`** → Regel 41 (0 Errors, < 10 Warnings) wird echt erzwungen, Gate grün (0/0). Neues `npm run lint:all` linted weiterhin alles inkl. Dawn (informativ). pre-push + CI rufen `npm run lint` → propagiert automatisch.
**Offen (eigenes Ticket):** Dawn-innerHTML-Cleanup, damit auch `lint:all` < 10 erreicht.

### 🟠 M2 · Section > 500 Zeilen (Regel 27)
`sections/brandnooz-box-showcase.liquid` = **544 Zeilen**. → In Partials aufteilen (z. B. Card-Markup in Snippet auslagern; `brandnooz-box-card.liquid` existiert evtl. schon als Ziel).

### 🟠 M3 · Inline-JS > 20 Zeilen (Regel 29)
- `snippets/brandnooz-meta-pixel.liquid` — 31-Zeilen-Inline-`<script>`
- `snippets/brandnooz-consent-init.liquid` — 22-Zeilen-Inline-`<script>`
Beides Tracking-/Consent-Bootstraps (typischerweise inline). → Entweder in externe JS-Datei auslagern **oder** als bewusste Vendor-Ausnahme im Code-Kommentar + `code-quality.md` dokumentieren.

### 🟡 L1 · App-Blöcke fehlen (Regel 16)
**0 von 17 Sections** haben `{ "type": "@app" }` im Schema. Regel 16 verlangt App-Blöcke „standardmäßig". → Für Content-Sections (Hero, How-it-works, Testimonials, Box-Showcase) `@app`-Block ergänzen; für Header/Footer/Mega-Menu nicht sinnvoll.

### 🟡 L2 · Schema ohne `presets` (Regel 13)
`sections/brandnooz-brand-hero.liquid` fehlt `presets`. (`brandnooz-header.liquid` ist als Header-Section legitim ausgenommen — wird über Group, nicht „+"-Button platziert.) → `presets` zu brand-hero ergänzen.

### 🟡 L3 · Consent-Banner ohne Shared Focus-Trap (Regel 26/37)
`assets/brandnooz-consent-banner.js` behandelt ESC selbst, nutzt aber **nicht** die Shared `brandnooz-focus-trap.js` und kein Focus-Management. Da das Banner die Seite blockiert (modal-artig), wäre Focus-Trap angemessen. → `trapFocusIn` einbinden (wie newsletter-popup/mega-menu).

### 🟡 L4 · Hardcoded Preis/Wordmark (Regel 31/43)
`snippets/account-page-prime.liquid` enthält hardcoded `106,80 €` (Alt-Preis) und Wordmark-Markup. → Alt-Preis über Setting/Locale, oder als bewussten statischen Wert kennzeichnen. **E1-Check:** Preis ist ein echter Streichpreis, keine Deceptive-CRO — unkritisch.

### ⚪ I1 · theme-check 14 Warnings (Dawn-Core, advisory)
0 Errors. Verteilung: `AssetPreload` ×8 (Empfehlung `preload_tag`-Filter), `OrphanedSnippet` ×3 (`icon-filter`, `icon-close-small` …), `VariableName` ×2, `UndefinedObject` ×1. Alle in Dawn-Dateien (`main-product`, `facets`, `layout/theme`, `gift_card`, …). Optionaler Hygiene-Cleanup, kein Gate-Blocker.

### ⚪ I2 · `blocks/`-Verzeichnis fehlt (Regel 1)
Top-Level `blocks/` (OS-2.0-Theme-Blocks) existiert nicht. Dawn nutzt section-lokale Blocks; kein funktionaler Mangel, aber formal von Regel 1 gefordert. → Anlegen sobald erste Theme-Blocks gebaut werden.

---

## Verifiziert konform (Stichproben + Gates)

| Regel | Befund |
|-------|--------|
| **R3** Templates JSON | ✅ nur JSON (`gift_card.liquid` ist Shopify-Pflicht-Ausnahme) |
| **R4** kein `include` | ✅ keine Treffer |
| **R22–25** Security | ✅ kein `innerHTML`/`insertAdjacentHTML`/`document.write` im eigenen Code; keine `http://`-Scripts; `product | json` mit **expliziter Feldauswahl** (`brandnooz-tracking-product-data.liquid`) |
| **R30** keine globalen Funktionen | ✅ alle `assets/brandnooz-*.js` sind ES-Module (`import`/`export`) |
| **R34–36** Error Handling | ✅ keine async-Netz-Calls im eigenen JS (kein `fetch`/`.then`/`await`/XHR); keine leeren `catch`; kein ungeschütztes `JSON.parse` |
| **R37/38** A11y Modals/Keyboard | ✅ newsletter-popup + mega-menu importieren Shared `focus-trap`; ESC + Tab-Keyboard-Nav vorhanden |
| **R33** aria-labels | ✅ via `| t` oder Markennamen; keine hardcoded Labels |
| **R40** kein `onclick` | ✅ keine Inline-Handler |
| **R43** Magic Numbers | ✅ keine offensichtlichen (Tier-Schwellen als benannte Konstanten) |
| **R44** `===` | ✅ kein `==`/`!=` im eigenen JS |
| **R26** Shared Utilities | ✅ `focus-trap.js`, `color-utils.js`, `toast.js` existieren **und** werden genutzt |
| **E7** DSGVO/localStorage | ✅ Wishlist speichert nur Product-IDs (keine PII); Consent-Infra vorhanden |
| **E9** Tests | ✅ 25/25 grün; alle 3 Shared Utils (toast/focus-trap/color-utils) abgedeckt |

---

## Empfohlene Cleanup-Reihenfolge

1. ~~**M1** Lint-Scope~~ → **erledigt 2026-06-16** (Gate grün).
2. **M2** `brandnooz-box-showcase.liquid` in Partials splitten.
3. **M3** Meta-Pixel/Consent-Inline-JS auslagern oder dokumentieren.
4. **L1–L4** App-Blöcke, brand-hero-presets, Consent-Focus-Trap, Prime-Preis.
5. **I1/I2** optional (Dawn-Warnings, `blocks/`-Dir bei Bedarf).

Keiner der Punkte ist ein Release-Blocker für den eigenen Code. Mit dem M1-Fix sind alle Gates grün; M2–L4 sind saubere Folge-Cleanups.
