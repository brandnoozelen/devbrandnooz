# Entwicklerregeln – LeanTheme (Shopify OS 2.0)

> **Zweck:** Verbindliches Regelwerk für alle Sprints (Cleanup **und** Feature) der LeanTheme-Entwicklung.
> Dient als Arbeitsanweisung für VS Code Agent Mode (`CLAUDE.md` / `AGENTS.md`) und als Review-Standard für jeden PR.
> **Stand:** Konsolidierung aus `entwicklerregeln.pdf` (Regeln 22–47) + `Shopify_Entwicklungsregeln_Rekonstruktion.pdf` (Regeln 1–21 + Harmonisierung).
> **Sprache:** Doku/Kommunikation Deutsch · Code, Dateinamen & technische Bezeichner Englisch.

---

## Überblick: Das harmonisierte 47-Regel-Werk

Das Regelwerk ist **hierarchisch** aufgebaut: erst die statischen Grundlagen (Struktur, Liquid, Sektionen, Daten), dann die dynamischen Laufzeitaspekte (Sicherheit, UX, Qualität). Erst wenn die Statik steht, greifen Runtime-Regeln sauber.

| Phase | Bereich | Regeln | Primäres Ziel |
|-------|---------|--------|---------------|
| **I** | Statische Architektur | 1–11 | Semantisches Markup, saubere Liquid-Datenstrukturen, kein serverseitiger Overhead |
| **I** | Daten & Sektionen | 12–21 | Modulare, händlergestützte Komponenten + Core-Web-Vitals-Optimierung |
| **II** | Laufzeit & Sicherheit | 22–30 | XSS-Schutz, strikte CSS/JS-Grenzen, keine globalen Variablen |
| **II** | Lokalisierung & UX | 31–40 | WCAG 2.1 AA, Error Handling, vollständige i18n |
| **II** | Qualität & Deployment | 41–47 | Automatisierte Quality Gates + sauberes Git-Branching |

---

## Phase I · Statische Architektur (Regeln 1–11)

### Projektstruktur (1–3)

**1. Standard-Verzeichnisstruktur strikt einhalten** – `assets/`, `blocks/`, `config/`, `layout/`, `locales/`, `sections/`, `snippets/`, `templates/` ohne Ausnahme.
*Warum:* Native Kompatibilität mit Shopify CLI, Theme Check und Deployment-Pipelines.

**2. `layout/theme.liquid` schlank halten** – Globale CSS/JS-Bibliotheken bedingt oder asynchron laden.
*Warum:* Verkürzt den kritischen Rendering-Pfad, verhindert Render-Blockaden beim initialen HTML-Parsing.

**3. `templates/` ausschließlich als JSON (OS 2.0)** – Keine veralteten `.liquid`-Templates für Seitenvorlagen.
*Warum:* Volle Flexibilität des Theme-Editors; keine hartcodierten Seitenstrukturen.

### Liquid-Templating (4–11)

**4. `render` statt `include`** – Der veraltete, ungesicherte `include`-Tag ist verboten.
*Warum:* Strikte Variablen-Isolierung (Sandbox) → Snippet als Pure Function → Caching/Parallelisierung, niedrigere TTFB.

**5. Komplexe Logik in Hilfs-Snippets auslagern** – Algorithmische Filter/Zuweisungen raus aus JSON-Templates und Hauptlayouts.
*Warum:* Trennt Markup (Struktur) von Datenverarbeitung, verbessert Lesbarkeit.

**6. Verschachtelung `if`/`for` max. 3 Ebenen tief.**
*Warum:* Verhindert exponentielle Render-Zeiten serverseitig, senkt kognitive Komplexität.

**7. Aufeinanderfolgende Liquid-Anweisungen in einem `{% liquid %}`-Block gruppieren.**
*Warum:* Eliminiert unnötigen Whitespace im HTML, strukturiert Logikblöcke.

**8. Whitespace-Kontrolle (`{%- -%}`, `{{- -}}`) in performance-kritischen Bereichen** – insbesondere in Schleifen.
*Warum:* Reduziert HTML-Payload, optimiert die Datenübertragung zum Client.

**9. Fallback-Wert für jede dynamische Ausgabe-Variable** – z. B. `{{ variable | default: 'Fallback' }}`.
*Warum:* Verhindert leere/kaputte Ausgaben bei unvollständigen Datenmodellen.

**10. Benutzereingaben & unkontrollierte Daten nie ungefiltert ausgeben** – Maskierungsfilter `escape`, `strip_html` anwenden.
*Warum:* Verhindert XSS/Code-Injection auf der serverseitigen Render-Ebene.

**11. Keine N+1-Abfragen in Schleifen** – Keine relationalen Objekt-Traversierungen innerhalb iterativer Loops.
*Warum:* Verhindert serverseitige Timeouts und TTFB-Einbrüche bei großen Katalogen.

---

## Phase I · Daten & Sektionen (Regeln 12–21)

### Sektionen & Blöcke (12–16)

**12. Alle merchant-editierbaren Bereiche über JSON-Schema** – Text-/Bilddaten nie hartcodieren.
*Warum:* Vollständige i18n + händlergestützte Anpassbarkeit ohne Code-Eingriff.

**13. Jedes Sektions-Schema braucht `name`, `class` und `presets`.**
*Warum:* Auffindbarkeit, Strukturierung und sofortige Platzierung im Customizer.

**14. Sektionen self-contained konzipieren** – Keine Abhängigkeit zu globalen Styles/Skripten.
*Warum:* Dynamisches Nachladen über die Section Rendering API ohne UI-Bruch.

**15. Wiederholende Elemente als `blocks`, `max_blocks` restriktiv limitieren.**
*Warum:* Verhindert unbegrenztes DOM-Wachstum, schützt den Customizer vor Live-Rendering-Verzögerungen.

**16. App-Blöcke standardmäßig vorsehen** – `"blocks": [{ "type": "@app" }]` im Schema.
*Warum:* Saubere App-Integration ohne Modifikation des Core-Theme-Codes; rückstandsfreie Deinstallation.

### Metafelder & Daten (17–19)

**17. Metafelder/Metaobjekte nur lesend (Read-Only) im Theme-Code.**
*Warum:* Verhindert unbefugte Manipulation von Backend-Datenstrukturen über Client-Skripte.

**18. Metafeld-Zugriff über statische Pfade + Existenzprüfung vor jeder Ausgabe.**
*Warum:* Vermeidet Liquid-Laufzeitfehler bei unvollständigen Produktdatenmodellen.

**19. Alle genutzten Metafeld-Namespaces & Keys im README dokumentieren.**
*Warum:* Nachvollziehbarkeit für Folgesprints, fehlerfreie Katalog-Im-/Exporte.

### Performance (20–21)

**20. Below-the-fold-Bilder mit `loading="lazy"`.**
*Warum:* Reduziert initiales Datenvolumen, spart mobile Bandbreite.

**21. LCP-Kandidaten (Above-the-fold) nie lazy** – stattdessen `fetchpriority="high"`.
*Warum:* Senkt LCP drastisch (Conversion ≈ −7 % pro zusätzlicher LCP-Sekunde), verbessert Suchmaschinen-Ranking.

---

## Phase II · Laufzeit & Sicherheit (Regeln 22–30)

### Security (22–25)

**22. NIEMALS `innerHTML` mit unsanitisiertem Input** – Immer `textContent`, `<template>` + `cloneNode()` oder `DOMParser`.

**23. Alle URL-Parameter sanitisieren** – `encodeURIComponent`, URL-Validierung.

**24. Externe Scripts immer über `https://`.**

**25. `{{ product | json }}` nur mit expliziter Feldauswahl** – nie das vollständige Objekt ausgeben.

### DRY & Architektur (26–30)

**26. Vor jeder neuen Section Shared Utilities prüfen** – z. B. `focus-trap.js`, `color-utils.js`, `toast.js`.

**27. Keine Section über 500 Zeilen** – bei Überschreitung in Partials aufteilen.

**28. Kein Inline-CSS über 30 Zeilen** – ab 30 Zeilen externe CSS-Datei.

**29. Kein Inline-JS über 20 Zeilen** – ab 20 Zeilen externe JS-Datei.

**30. Keine globalen Funktionen** – alles in IIFE oder ES-Module wrappen.

---

## Phase II · Lokalisierung & UX (Regeln 31–40)

### Internationalisierung (31–33)

**31. ZERO hardcoded User-Facing-Strings** – JS: `window.theme.strings` · Liquid: `| t`-Filter.

**32. Jeder neue String sofort in allen 6 Locale-Dateien** (EN, DE, FR, ES, IT, NL).

**33. `aria-label`s immer über Translation Keys.**

### Error Handling (34–36)

**34. Jeder Fetch/`.then()` braucht ein `.catch()` mit User-Feedback** (Toast oder Inline-Meldung).

**35. Keine leeren `catch`-Blöcke** – Minimum `console.error` + ggf. Fallback-UI.

**36. `JSON.parse()` immer in `try/catch`.**

### Accessibility (37–40)

**37. Jedes Modal/Drawer:** Focus-Trap (shared `focus-trap.js`), ESC zum Schließen, `aria-hidden`-Toggle.

**38. Jede interaktive Komponente: Keyboard-Support** (Enter/Space).

**39. Jede asynchrone Änderung: `aria-live`-Region oder SR-Announcement.**

**40. Keine `onclick`-Handler im HTML** – immer `addEventListener`.

---

## Phase II · Qualität & Deployment (Regeln 41–47)

### Code Quality (41–44)

**41. ESLint: 0 Errors bei jedem PR**, Warnings unter 10.

**42. `shopify theme check`: 0 Errors bei jedem PR.**

**43. Magic Numbers in benannte Konstanten auslagern.**

**44. `===` statt `==`** (kein eqeqeq).

### Git & Deployment (45–47)

**45. `main` = sauberer Theme-Core** – keine client-spezifischen Daten.

**46. Client-Branches `client/[name]`** – nur dort client-spezifische Änderungen.

**47. Vor jedem Merge:** `shopify theme check` + ESLint + manuelle A11y-Prüfung.

---

## Toolchain & Automatisierung (Quality Gates)

Regeln werden **nicht manuell** geprüft, sondern über automatisierte Gates erzwungen.

**Pre-Commit (Husky Git-Hook):**
```
[ Lokaler Commit ]
   │  Husky
   ▼
1. ESLint Check          ──(Fehler)──► Commit abgelehnt
2. Shopify Theme Check
   │ (erfolgreich)
   ▼
   Commit erlaubt
```
- **Theme Check** meldet Verstöße gegen Regel 4 (`include`), 8 (Whitespace) und 11 (N+1).
- **ESLint** prüft u. a. Regel 22 (unsanitisiertes `innerHTML`) und 30 (globale Funktionen).

**CI/CD bei Pull Request:**
```
GitHub PR
   ▼
1. Lighthouse CI   ──(LCP > 2.5s / Perf < 80)──► Merge gesperrt
2. Review-Freigabe
   │ (erfolgreich)
   ▼
   Merge frei
```

**Feature-Workflow:**
```bash
git checkout main
git pull origin main
git checkout -b feature/lcp-optimierung

# Lokale Prüfung vor PR
shopify theme check
npm run lint

git add .
git commit -m "Performance: Preload LCP hero image above the fold"
git push origin feature/lcp-optimierung
```

---

## Ergänzungen (LeanTheme-spezifisch · über die 47 Regeln hinaus)

> Diese Punkte sind **nicht** Teil der Original-PDFs, ergänzen das Regelwerk aber für das konkrete Ziel „Theme-Store-Submission + A-Grade-Codebase". Bei Konflikt gelten die Regeln 1–47 als verbindlich.

**E1. Theme Store Deceptive Code Policy (Requirement 8) – hart einhalten.**
Keine fiktiven Countdowns, keine fake Lagerbestände, keine simulierte Social Proof. CRO-Features dürfen nur **echte** Daten anzeigen. → Blocker für die Submission.

**E2. Core-Web-Vitals-Budget verbindlich:** LCP < 2,5 s (mobil), CLS < 0,1, INP < 200 ms, Lighthouse Performance ≥ 80. Ergänzt Regel 20/21 und das CI-Gate.

**E3. Bilder immer mit `width`/`height` + `srcset`/`image_url`-Filter.**
Reserviert Layout-Platz vorab → verhindert CLS. Ergänzt Regel 20/21.

**E4. Section Rendering API berücksichtigen:** Sektions-JS muss nach AJAX-Reload re-initialisierbar sein (`shopify:section:load` / `:unload`-Events). Direkte Folge von Regel 14.

**E5. CSS-Naming konsequent BEM + CSS Custom Properties** für dynamische Werte (statt Inline-Styles). Stützt Regel 28 und die Self-Containment-Regel 14.

**E6. WCAG 2.1 AA konkret:** Kontrast ≥ 4,5:1 (Text), sichtbarer Fokus-Ring, Skip-Link, sinnvolle Heading-Hierarchie. Macht die Regeln 37–39 messbar.

**E7. DSGVO/EU-Kontext:** kein Tracking ohne Consent, keine personenbezogenen Daten in `localStorage` ohne Rechtsgrundlage. Relevant durch die 6 EU-Locales.

**E8. ES-Module + Import Map statt globalem Scope** (deckt Regel 30 ab); Section-Manager-Pattern + DOM-Helpers als Shared Utilities.

**E9. Tests als Sicherheitsnetz:** Neue Shared Utilities erhalten Unit-Tests (Vitest); `npm test` muss vor jedem Release grün sein.

**E10. Schema-Locale-Dateien (`*.schema.json`)** für Editor-Strings nutzen (IETF-Tags, z. B. `de.schema.json`). Ergänzt Regel 12/31.

---

## Schnell-Checkliste vor jedem PR

- [ ] `shopify theme check` → 0 Errors
- [ ] `npm run lint` (ESLint) → 0 Errors, < 10 Warnings
- [ ] `npm test` → grün
- [ ] Keine `innerHTML`/`onclick`/globalen Funktionen (22, 30, 40)
- [ ] Alle neuen Strings in allen 6 Locales + über `| t` / `window.theme.strings` (31, 32)
- [ ] Jeder Fetch hat `.catch()` + User-Feedback (34)
- [ ] Modals/Drawers: Focus-Trap, ESC, `aria-live` (37–39)
- [ ] Bilder: lazy unterhalb / `fetchpriority="high"` für LCP + `width`/`height` (20, 21, E3)
- [ ] Keine Deceptive-CRO-Features (E1)
- [ ] Manuelle A11y-Prüfung (Tastatur + Screenreader-Spotcheck) (47)
- [ ] Keine Client-Daten im `main`-Branch (45, 46)
