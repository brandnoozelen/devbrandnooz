# CLAUDE.md — devbrandnooz (LeanTheme / Shopify OS 2.0)

## Verbindliches Regelwerk (Definition of Done)

Für **jede** Code-Änderung in diesem Repo gilt das vollständige Regelwerk in
[ENTWICKLERREGELN_LeanTheme.md](ENTWICKLERREGELN_LeanTheme.md) als verbindliche
Definition of Done — **Regeln 1–47 + Ergänzungen E1–E10**. Ein Ticket ist erst
„done", wenn keine Regel verletzt ist.

Bei Konflikt gelten die Original-Regeln 1–47 vor den Ergänzungen E1–E10.

### Phasen-Überblick
- **Phase I — Statik (1–21):** Verzeichnisstruktur, schlankes `theme.liquid`,
  JSON-Templates, `render` statt `include`, Logik in Snippets, max. 3 Ebenen
  Verschachtelung, `{% liquid %}`-Gruppierung, Whitespace-Kontrolle, Fallbacks,
  Escaping, keine N+1; Sektionen self-contained mit `name`/`class`/`presets`,
  `blocks` + `max_blocks`, `@app`-Block; Metafelder read-only + Existenzprüfung +
  README-Doku; `loading="lazy"` below-the-fold, `fetchpriority="high"` für LCP.
- **Phase II — Runtime (22–47):** Security (kein unsanitisiertes `innerHTML`,
  URL-Sanitizing, `https://`, `product | json` nur mit Feldauswahl); DRY (Shared
  Utilities prüfen, Section ≤500 Z., Inline-CSS ≤30 Z., Inline-JS ≤20 Z., keine
  globalen Funktionen); i18n (zero hardcoded Strings, alle 6 Locales, aria via t);
  Error Handling (`.catch()` + Feedback, kein leerer catch, `JSON.parse` in
  try/catch); A11y (Focus-Trap/ESC/aria, Keyboard, aria-live, kein `onclick`);
  Quality (ESLint 0 Errors, theme-check 0 Errors, Konstanten statt Magic Numbers,
  `===`); Git (`main` = sauberer Core, `client/[name]`-Branches, Pre-Merge-Checks).
- **Ergänzungen E1–E10:** Theme-Store Deceptive-Code-Policy, CWV-Budget
  (LCP<2,5s / CLS<0,1 / INP<200ms / Lighthouse≥80), `width`/`height`+`srcset`,
  Section Rendering API re-init, BEM + CSS Custom Properties, WCAG 2.1 AA konkret,
  DSGVO/Consent, ES-Module + Import Map, Vitest für Shared Utilities, Schema-Locales.

### 6 gepflegte Locales
`en` · `de.default` · `fr` · `es` · `it` · `nl` — jeder neue String sofort in
**allen sechs** (Werte + ggf. `*.schema.json`). Übrige Dawn-Locales bleiben unberührt.

## Arbeitsweise
- Im Plan/PR-Body die abgedeckten Regelnummern explizit referenzieren
  (z. B. „deckt Regel 31, 37, 40, E3 ab").
- Vor „fertig": Schnell-Checkliste am Ende von
  [ENTWICKLERREGELN_LeanTheme.md](ENTWICKLERREGELN_LeanTheme.md#L257) durchgehen.
- Push-Policy, Live-Push-Ablauf, Fallstricke und Projektstand: [docs/team/CLAUDE-KONTEXT.md](docs/team/CLAUDE-KONTEXT.md)
  (gemeinsames Gedächtnis beider Rechner; neue Erkenntnisse per PR dort ergänzen).
- Zwei Rechner arbeiten parallel: Spuren, Einzelbesitz-Dateien und „nur Rechner A pusht live“ siehe
  [docs/team/ARBEITSTEILUNG.md](docs/team/ARBEITSTEILUNG.md). Setup: [docs/team/ZWEITER-RECHNER-SETUP.md](docs/team/ZWEITER-RECHNER-SETUP.md).
- Aufgaben stehen im PPM-Tool, Space BR. Branch-Namen mit PPM-Nummer, z. B. `feature/br-37-…`.
