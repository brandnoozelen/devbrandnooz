# ADR-002: Cookie-Consent + Google Consent Mode v2

**Status:** Proposed (2026-05-12)
**Kontext-Ticket:** S10-T01
**Zuständig:** Brandnooz (Datenschutz-Verantwortung beim Shop)

## Context

DSGVO und ePrivacy-Richtlinie verlangen vor dem Setzen nicht-essentieller Cookies und Tracking-Pixel eine **aktive Einwilligung** des Users („Opt-In"). Google Consent Mode v2 ist ab 2024 zusätzlich für Google-Ads/Analytics-Reporting in der EU verpflichtend.

Wir brauchen einen **Cookie-Consent-Banner**, der:
1. Vor jedem Tracking aktiv wird
2. Vier Kategorien anbietet (Necessary / Analytics / Marketing / Personalization)
3. Google Consent Mode v2 Signale via `gtag('consent', ...)` sendet
4. Speichert User-Choice persistent (DSGVO erlaubt First-Party-Storage ohne Consent für „strictly necessary")

## Decision

**Eigener Custom-Banner in `sections/brandnooz-consent-banner.liquid` für MVP-Launch**, mit klarem Migrationspfad zu einem **zertifizierten IAB-TCF-CMP** (Usercentrics oder Cookiebot) vor Production-Cutover.

### Begründung Custom-Banner für MVP
- Sofort einsatzfähig ohne externe App-Abhängigkeit
- Volle Kontrolle über UX (Brand-Treue, A11y, Performance)
- Google Consent Mode v2 funktioniert mit unserer eigenen Implementation, weil wir die `gtag('consent', ...)`-Calls selbst senden
- Für Dev-Shop / Testing absolut ausreichend

### Begründung Migration zu zertifiziertem CMP vor Live-Schaltung
- **IAB TCF v2.2** (Transparency & Consent Framework) ist ein eigenes Protokoll, das DSGVO + ePrivacy-konforme Consent-Signale an Hunderte von Drittanbietern (Werbe-Netzwerke, Analytics-Provider) sendet. Eigene Implementation ist nicht-trivial:
  - Vendor-Liste mit ~1.000 Anbietern (IAB Europe Global Vendor List)
  - CMP-ID-Registrierung bei IAB Europe
  - Audit-Trail-Anforderungen
  - Regelmäßige Updates der TCF-Spezifikation
- Zertifizierte CMPs übernehmen Vendor-Management, Audit-Trail, A11y-Zertifizierungen, Update-Pflege
- **Konzept-Doku Kap. 7** nennt **Usercentrics oder Cookiebot** als gesetzten Stack

## Implementation (S10-T01)

### Komponenten
- **`snippets/brandnooz-consent-init.liquid`** — Inline-Script im `<head>` (kommt VOR allen Tracking-Scripts). Setzt Google-Consent-Mode-v2-Defaults auf `denied` und lädt ggf. gespeicherten Stand aus localStorage.
- **`sections/brandnooz-consent-banner.liquid`** — Modaler Bottom-Banner mit 4 Kategorien + 3 Action-Buttons (Alle akzeptieren / Nur notwendige / Auswahl speichern). Plus Reopen-Button (Floating, unten links).
- **`assets/brandnooz-consent-banner.js`** — Custom-Element mit Action-Handlern, `gtag('consent', 'update', {...})`, localStorage-Persistenz.
- **`assets/brandnooz-consent-banner.css`** — Mobile-First Bottom-Sticky Banner mit Brand-Treue.

### Datenmodell (localStorage)
```json
{
  "decided_at": "2026-05-12T14:30:00.000Z",
  "consent": {
    "ad_storage": "granted",
    "ad_user_data": "granted",
    "ad_personalization": "granted",
    "analytics_storage": "granted",
    "functionality_storage": "granted",
    "personalization_storage": "denied",
    "security_storage": "granted"
  },
  "categories": {
    "necessary": true,
    "analytics": true,
    "marketing": true,
    "personalize": false
  }
}
```

### Kategorie → Google-Signal-Mapping
| Brandnooz-Kategorie | Google-Consent-Signal | Default |
| --- | --- | --- |
| `necessary` (Pflicht, immer granted) | `functionality_storage`, `security_storage` | granted |
| `analytics` | `analytics_storage` | denied |
| `marketing` | `ad_storage`, `ad_user_data`, `ad_personalization` | denied |
| `personalize` | `personalization_storage` | denied |

### Aktivierung im Theme
1. **Einbindung im `<head>`** der `layout/theme.liquid` (vor allen Tracking-Scripts):
   ```liquid
   {%- render 'brandnooz-consent-init' -%}
   ```
2. **Banner-Section im Theme-Editor** unter Header-Group oder Footer-Group hinzufügen (siehe `enabled_on.groups`).
3. **GTM-Container / GA4** so konfigurieren, dass Tags die Consent-Settings respektieren (Standard-GTM-Tag-Type „Google Analytics: GA4" hat ein „Consent Settings"-Feld pro Tag).

## Was Custom-Banner NICHT macht

- ❌ Kein IAB TCF v2.2 `__tcfapi` (Bibliotheks-Standard für Vendor-Werbe-Netzwerke). Drittanbieter wie programmatic Ad-Networks brauchen das.
- ❌ Keine Vendor-Liste (IAB GVL).
- ❌ Kein Audit-Trail von Consent-Decisions (nur localStorage, keine Server-seitige Speicherung).
- ❌ Keine Geolokations-basierte Banner-Logik (z. B. „Banner nur in EU anzeigen"). Bei Bedarf via Edge-Function nachrüstbar.
- ❌ Keine A/B-Tests fürs Banner-Design.

Für all das → **zertifiziertes CMP** vor Live-Schaltung.

## Migration zu Usercentrics oder Cookiebot

Im Sprint **S10-T01 Folge-Ticket (Post-MVP oder eigener Sub-Sprint)**:

1. CMP-Account anlegen (Usercentrics oder Cookiebot)
2. Vendor-Liste konfigurieren (welche Apps wir nutzen: GA4, Meta Pixel, Klaviyo, Loyalty Lion, etc.)
3. CMP-Script in `<head>` einbinden (ersetzt `brandnooz-consent-init` Snippet)
4. Unsere Custom-Banner-Section deaktivieren (Schema-Toggle hinzufügen oder Section entfernen)
5. CMP-internes Mapping zu Google Consent Mode v2 prüfen (Usercentrics + Cookiebot bieten beide den automatischen Sync)
6. Audit-Trail im CMP aktivieren (Server-Seitig Consent-Records)
7. Banner-Look-and-Feel im CMP-Admin an Brand anpassen

Aufwand: ca. 2–3 PT (Account-Setup + Vendor-Mapping + Audit-Test).

## Aufwand-Bewertung MVP-Custom

| Bereich | PT |
| --- | --- |
| Section + Inline-Init-Snippet | 0.5 |
| JS (Custom-Element + localStorage + gtag) | 1.0 |
| CSS + Mobile-Layout | 0.5 |
| Locales (14 Strings × 31 Locales, DE+EN befüllt) | 0.25 |
| Doku + ADR | 0.25 |
| **Summe** | **2.5 PT** |

## Consequences

- ✅ MVP-Launch ist DSGVO-funktional (Consent Mode v2 funktioniert, Tracking blockt vor Consent)
- ⚠️ Nicht vollständig IAB-TCF-konform — vor Production-Schaltung **muss** ein zertifiziertes CMP eingebunden werden
- ⚠️ Kein Server-seitiger Audit-Trail — Beweispflicht im DSGVO-Streitfall möglicherweise schwierig (für MVP-Dev-Shop akzeptabel)
- ✅ Migration zu CMP ist klar geplant, technisch sauberer Cut über `brandnooz-consent-init.liquid`-Snippet

## Verweise

- Konzept-Doku Kap. 7 (Cookie-Consent-Banner: Usercentrics oder Cookiebot)
- Sprint-Plan Tab `3_Sprints` Ticket S10-T01
- Google Consent Mode v2: <https://developers.google.com/tag-platform/security/concepts/consent-mode>
- IAB TCF v2.2: <https://iabeurope.eu/tcf-2-2/>
- DSGVO Art. 7 + ePrivacy-Richtlinie für Consent-Anforderungen
- Cookiebot: <https://www.cookiebot.com/>
- Usercentrics: <https://usercentrics.com/>
