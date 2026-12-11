# Pull Request

## Ticket
- PPM-Ticket: <!-- z. B. BR-37 --> · Rechner: <!-- A (Theme & Go-Live) oder B (Abo-App), dazu Label setzen -->
- Sprint / Ticket-ID: <!-- z. B. S4-T01 -->
- Sprint-Ziel (Tab `3_Sprints`): <!-- aus dem Sprint-Plan -->
- Akzeptanzkriterien aus dem Sprint-Plan erfüllt: [ ]

## Beschreibung
<!-- Was ändert dieser PR und warum? Verlinke ggf. Konzept-Doku / ADR. -->

## Reuse-Check (vor jedem Sprint Pflicht)
- [ ] Theme `devbrandnooz` (Standard-Dawn-Basis) durchsucht — vorhandene Sections / Snippets / Utilities geprüft
- [ ] Live-Shop `brandnooz-portal-readonly` durchsucht (für Business-Logik-Vergleich; Code ist Rails+HAML, nicht 1:1 portierbar)
- Reuse-Notiz (kurz): <!-- z. B. "Logik aus app/services/shipping_calculator.rb übernommen, neu in Liquid umgesetzt; ähnliche Section in Standard-Dawn nicht vorhanden" -->

## Test-Plan
- [ ] Lokal getestet mit `shopify theme dev`
- [ ] Manuelle A11y-Prüfung (Tab-Reihenfolge, ESC, Screen-Reader-Stichprobe)
- [ ] Mobile + Desktop verifiziert
- [ ] Edge-Cases / Fehlerzustände durchgespielt

## Screenshots / Videos
<!-- Bei UI-Änderungen: vorher / nachher, mobil und desktop. -->

---

## Definition of Done — Entwicklungsregeln 22–47

> Quelle: `Entwicklungsregeln.pdf` und Sprint-Plan Tab `5_Definition-of-Done`.
> Jede Box muss vor Merge angekreuzt sein. Nicht zutreffend → mit `[N/A]` markieren und kurz begründen.

### Security (22–25)
- [ ] **22** Kein `innerHTML` mit unsanitisiertem Input — nur `textContent`, `<template>` + `cloneNode`, oder `DOMParser`
- [ ] **23** Alle URL-Parameter sanitisiert (`encodeURIComponent`, URL-Validierung)
- [ ] **24** Externe Scripts ausschließlich über `https://`
- [ ] **25** `{{ product | json }}` nur mit expliziter Feldauswahl, nie das vollständige Objekt

### DRY & Architektur (26–30)
- [ ] **26** Vor neuen Sections geprüft, ob Shared Utilities (`focus-trap.js`, `color-utils.js`, `toast.js`) wiederverwendet werden können
- [ ] **27** Keine Section über 500 Zeilen — sonst Aufteilung in Partials
- [ ] **28** Kein Inline-CSS über 30 Zeilen — sonst externe CSS-Datei
- [ ] **29** Kein Inline-JS über 20 Zeilen — sonst externe JS-Datei
- [ ] **30** Keine globalen Funktionen — alles in IIFE oder ES-Module

### Internationalisierung (31–33)
- [ ] **31** Null hardcoded User-Facing-Strings — JS via `window.theme.strings`, Liquid via `| t`-Filter
- [ ] **32** Jeder neue String in **allen 6 Locale-Dateien** angelegt
- [ ] **33** `aria-label`s ausschließlich über Translation Keys

### Error Handling (34–36)
- [ ] **34** Jeder `fetch`/`.then()` hat ein `.catch()` mit User-Feedback (Toast oder Inline-Meldung)
- [ ] **35** Keine leeren `catch`-Blöcke — mindestens `console.error` plus Fallback-UI
- [ ] **36** `JSON.parse()` immer in `try`/`catch`

### Accessibility (37–40)
- [ ] **37** Modal/Drawer mit Focus-Trap (`focus-trap.js`), `Esc` schließt, `aria-hidden`-Toggle
- [ ] **38** Jede interaktive Komponente mit Keyboard-Support (`Enter`/`Space`)
- [ ] **39** Asynchrone Änderungen mit `aria-live`-Region oder Screen-Reader-Announcement
- [ ] **40** Keine `onclick`-Handler im Markup — immer `addEventListener`

### Code Quality (41–44)
- [ ] **41** ESLint: 0 Errors, ≤ 10 Warnings
- [ ] **42** `shopify theme check`: 0 Errors
- [ ] **43** Magic Numbers in benannte Konstanten ausgelagert
- [ ] **44** Strikter Vergleich `===` statt `==` (eqeqeq)

### Git & Deployment (45–47)
- [ ] **45** `main` bleibt sauberer Theme-Core — keine client-spezifischen Daten in diesem PR auf `main`
- [ ] **46** Branch-Naming `client/[name]` bzw. `feature/<sprint>-<ticket>-<kurz>` eingehalten
- [ ] **47** Vor Merge: `shopify theme check` + ESLint + manuelle A11y-Prüfung gelaufen

---

## Hinweise für den Review
<!-- Was sollte besonders geprüft werden? Wo sind offene Punkte? -->

## Folgetickets / Tech-Debt
<!-- Falls beim Bauen Folgearbeiten aufgefallen sind, hier verlinken. -->
