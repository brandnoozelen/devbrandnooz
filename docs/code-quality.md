# Code-Quality

Dieses Dokument beschreibt das Qualitäts-Setup für `devbrandnooz`: welche Tools laufen wann, wie die Entwicklungsregeln 22–47 (siehe `Entwicklungsregeln.pdf`) automatisiert geprüft werden, und wie typische Findings behoben werden.

## 1. Tool-Übersicht

| Tool | Zweck | Wann läuft es? | Konfig |
| --- | --- | --- | --- |
| ESLint 8 | JS-Code-Qualität (Regeln 30, 34–36, 41, 43, 44) | Editor (live), Pre-Commit, CI | `.eslintrc.json` |
| Shopify Theme Check | Liquid/JSON/CSS-Hygiene + i18n (Regeln 24, 31, 32, 42) | Editor (live), Pre-Commit, Pre-Push, CI | `.theme-check.yml` |
| Lefthook | Hook-Manager — orchestriert Pre-Commit + Pre-Push | bei jedem `git commit` und `git push` | `lefthook.yml` |
| GitHub Actions | Backstop in der Pipeline | bei jedem PR und Push auf `main` / `client/**` | `.github/workflows/ci.yml` |
| Locales-Audit-Skript | Regel 32 — alle Locale-Dateien synchron | Pre-Commit (Format), CI (Vollständigkeit) | inline in `lefthook.yml` + `ci.yml` |

## 2. Lokales Setup

```bash
npm install        # installiert ESLint, Lefthook und richtet via "prepare" die Git-Hooks ein
```

Damit sind ab dem nächsten `git commit` automatisch alle Pre-Commit-Checks aktiv. Verifizieren:

```bash
npx lefthook run pre-commit --files assets/cart-drawer.js
```

VS-Code-Extensions (siehe `docs/setup.md` Kap. 10) zeigen die gleichen Findings live im Editor.

## 3. Was läuft wann?

### 3.1 Pre-Commit (Lefthook, parallel, < 10 s)
- **`eslint`** auf staged JS-Files (typisch < 1 s)
- **`locales-format`** formatiert geänderte Locale-Dateien neu (2-Space, abschließendes Newline)

Theme-Check läuft hier **bewusst nicht**: die Shopify-CLI unterstützt keine Datei-Argumente, ein Vollscan dauert ~13 s und sprengt das 10-s-Budget. Theme-Check ist stattdessen pre-push und CI verdrahtet — VS-Code zeigt die gleichen Findings live im Editor, sodass nichts unentdeckt durchrutscht.

Errors blockieren den Commit. Notfall-Bypass: `LEFTHOOK=0 git commit ...` — dafür gibt es niemals einen guten Grund auf `main`.

### 3.2 Pre-Push (Lefthook, parallel)
- **`theme-check-full`** läuft einmal über das gesamte Theme — fängt Liquid/JSON-Findings vor dem Remote-Push ab.
- **`eslint-full`** ruft `npm run lint` (Backstop, falls Pre-Commit umgangen wurde).

### 3.3 CI (GitHub Actions, drei parallele Jobs)
- **`eslint`** — `npm ci && npm run lint`
- **`theme-check`** — offizielle `shopify/theme-check-action@v2` mit `fail_level: error`
- **`locales-audit`** — Node-Skript prüft, dass alle 6 Locale-Dateien identische Schlüssel haben (Regel 32)

Alle drei Jobs müssen grün sein. Sobald Branch-Protection für `main` aktiviert ist (siehe `docs/branch-protection.md`), werden sie als Required Status Checks eingetragen.

## 4. Welche Regel deckt welcher Check?

| Regel | Beschreibung | Werkzeug |
| --- | --- | --- |
| 22 | Kein `innerHTML` mit unsanitisiertem Input | ESLint `no-restricted-properties` + `no-restricted-syntax` |
| 24 | Externe Scripts via `https://` | theme-check `RemoteAsset`, `ParserBlockingScript` |
| 30 | Keine globalen Funktionen | ESLint `no-implicit-globals` |
| 31 | Keine hardcoded User-Facing-Strings | theme-check `TranslationKeyExists` (Liquid-Seite); Code-Review (JS-Seite) |
| 32 | Locale-Files synchron | `locales-audit` (Pre-Commit + CI) + theme-check `MatchingTranslations` |
| 34–36 | Error-Handling bei `fetch` / `JSON.parse` | ESLint `no-empty`; Code-Review |
| 41 | ESLint 0 Errors / < 10 Warnings | CI-Job `eslint` → `npm run lint` (`assets/brandnooz-*.js --max-warnings 9`, erzwingt die Schwelle auf eigenem Code). Voller Dawn-inkl. Sweep: `npm run lint:all` (informativ; Dawn-innerHTML-Tech-Debt) |
| 42 | theme-check 0 Errors | CI-Job `theme-check` |
| 44 | `===` statt `==` | ESLint `eqeqeq` |
| 45–47 | Branch-Workflow + Merge-Gates | Branch-Protection (siehe `docs/branch-protection.md`) |

Regeln **23, 25, 26, 27, 28, 29, 33, 37–40, 43** werden derzeit **nicht** vollautomatisch erzwungen — sie liegen im Code-Review-Verantwortungsbereich (PR-Template). Die Severity wird bei Bedarf in späteren Sprints angezogen, sobald entsprechende Custom-Checks geschrieben sind.

## 5. Typische Findings und ihre Lösung

### ESLint: `eqeqeq` (Regel 44)
```diff
- if (status == "ok") { ... }
+ if (status === "ok") { ... }
```

### ESLint: `no-implicit-globals` (Regel 30)
```diff
- function open() { ... }                      // top-level function leakt global
+ (function () {                                // IIFE
+   'use strict';
+   function open() { ... }
+ })();
```
Alternativ: Datei als ES-Modul laden (`<script type="module" src="...">`).

### ESLint: `no-restricted-properties` (Regel 22)
```diff
- target.innerHTML = userInput;
+ target.textContent = userInput;            // Plain Text
+ // oder DocumentFragment via <template>:
+ const frag = template.content.cloneNode(true);
+ target.append(frag);
```

### ESLint: `no-empty` (Regel 35)
```diff
- try { JSON.parse(payload); } catch {}
+ try {
+   JSON.parse(payload);
+ } catch (err) {
+   console.error('Payload nicht parsbar', err);
+   showFallback();
+ }
```

### theme-check: `TranslationKeyExists` (Regel 31/32)
Fehlende Translation-Keys nachtragen. Beispiel:
```diff
  // locales/de.default.json
  "products": {
    "product": {
+     "out_of_stock": "Ausverkauft"
    }
  }
```
Der gleiche Schlüssel muss in **allen** 6 Locale-Dateien landen — leerer String `""` ist erlaubt für „noch nicht übersetzt", komplett fehlend nicht.

### theme-check: `RemoteAsset` (Regel 24)
```diff
- <script src="http://example.com/widget.js"></script>
+ <script src="https://example.com/widget.js"></script>
```
Besser noch: Asset lokal hosten (`assets/widget.js`) und über `{{ 'widget.js' | asset_url }}` referenzieren.

### theme-check: `AssetSizeJavaScript` / `AssetSizeCSS` (Performance-Warnung)
Schwellwert: 200 KB pro Datei. Lösungswege:
- Code-Splitting in mehrere Dateien
- Tree-Shaking, ungenutzte Funktionen entfernen
- Defer/Async Loading prüfen
- Kommentare/Whitespace via Build-Step minimieren (sobald wir einen haben)

## 6. Bekannte Verstöße im aktuellen Theme-Stand

> Dieser Abschnitt ist die **Cleanup-Sprint-Vorlage** — Stand nach S0-T03-Audit.

Das Theme ist keine Vanilla-Dawn-Installation, sondern bereits eine an die Entwicklungsregeln angepasste Dawn-Derivative. Die Regel-Compliance ist überwiegend gegeben:

| Regel | Status | Details |
| --- | --- | --- |
| 22 (innerHTML) | ✅ sauber | 25 Treffer im Audit waren ausschließlich Doku-Kommentare, kein einziger echter Schreibzugriff |
| 27 (Section ≤ 500 Zeilen) | ✅ sauber | längste Section unter 500 Zeilen |
| 30 (keine Top-Level-Globals) | ✅ sauber | Asset-JS-Files folgen `(function () { 'use strict'; … })()` IIFE-Pattern |
| 32 (6 Locales synchron) | ✅ sauber | `de`, `en.default`, `es`, `fr`, `it`, `nl` plus `.schema.json`-Pendants vorhanden |
| 40 (kein `onclick=` in Liquid) | ✅ sauber | 0 Treffer |
| 44 (`===`) | ✅ sauber | 0 lockere Vergleiche in `assets/*.js` |
| **29 (Inline-JS ≤ 20 Zeilen)** | ⚠️ 6 Verstöße | siehe unten |

### 6.1 Inline-JS-Verstöße (Regel 29)

Alle sechs Verstöße liegen in Liquid-Snippets, die aus technischen Gründen Inline-Scripts brauchen — Auslagern in `assets/` ist nicht möglich, weil Liquid-Variablen serverseitig in den Script-Body gerendert werden müssen.

| Datei | Inline-JS-Größe | Begründung |
| --- | --- | --- |
| `snippets/schema-breadcrumb.liquid` | 77 Zeilen | JSON-LD `<script type="application/ld+json">` für Breadcrumb-Strukturierte Daten |
| `snippets/schema-product.liquid` | 55 Zeilen | JSON-LD für Produkt-SEO |
| `snippets/schema-review.liquid` | 42 Zeilen | JSON-LD für Bewertungs-Aggregat |
| `snippets/schema-organization.liquid` | 37 Zeilen | JSON-LD für Organisations-Daten |
| `sections/seo-audit-dashboard.liquid` | 36 Zeilen | Admin-Tool, nicht im Customer-Path |
| `snippets/theme-strings.liquid` | 30 Zeilen | rendert `window.theme.strings` aus Liquid-Variablen — Pflicht inline |

**Empfehlung:** Diese sechs Files als gerechtfertigte Ausnahme markieren (z. B. via Kommentar `{%- # eslint-disable-next-line: rule-29-justified-jsonld -%}` sobald wir einen Custom-Check haben, oder schlicht als Exception in einer späteren `.theme-check.yml`-Iteration). Initial wird der bestehende Stand akzeptiert, kein Cleanup-Ticket nötig.

### 6.2 Empfehlungen für zukünftige Tickets (kein Cleanup-Sprint nötig)
- Beim Anlegen neuer Liquid-Sections die 500-Zeilen-Grenze (Regel 27) im Auge behalten — Custom-Check kann in einem späteren Sprint nachgezogen werden.
- Bei JSON-LD-Snippets, die wir neu anlegen: gleiches Muster wie die existierenden, klare Strukturierung, Liquid-Logik vor dem `<script>`-Tag bündeln.

## 7. Wenn ein Check unfair blockiert

1. **Prüfen ob es ein echter Verstoß ist.** Im Zweifel mit Reviewer absprechen.
2. **Wenn berechtigt blockiert** → Code anpassen, nicht den Check schwächen.
3. **Wenn falsch positiv** → entweder gezielt mit `eslint-disable-next-line <rule>` (mit Kommentar warum) bzw. theme-check `# theme-check-disable-next-line <Check>` deaktivieren, oder die Regel im Repo-Config anpassen — letzteres nur per PR und mit Begründung.
4. **Niemals** `LEFTHOOK=0` als Standardlösung verwenden.

## 8. Verweise

- Entwicklungsregeln 22–47 (`Entwicklungsregeln.pdf`)
- [Branching-Strategie](branching.md)
- [Branch-Protection-Settings](branch-protection.md)
- [Setup-Guide](setup.md)
- [PR-Template](../.github/PULL_REQUEST_TEMPLATE.md)
- ESLint-Doku: <https://eslint.org/docs/latest/rules/>
- Theme Check: <https://shopify.dev/docs/themes/tools/theme-check>
- Lefthook: <https://lefthook.dev/>
