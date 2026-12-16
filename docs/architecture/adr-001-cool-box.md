# ADR-001: Cool-Box-Vorauskauf-Mechanik

**Status:** Überholt (2026-12-14) — Seal verworfen, Abos über die eigene Abo-App (siehe Status-Tabelle)
**Kontext-Ticket:** S1-T02
**Zuständig:** Kashyap (laut Konzept-Doku Kap. 10.4)

## Status

| Datum | Status | Änderung |
| --- | --- | --- |
| 2026-05-11 | Proposed | Erste Iteration nach Alt-System-Audit |
| 2026-12-14 | Superseded | Seal ist verworfen. Abos und Cool Box laufen über die eigene Abo-App (Repo `brandnooz-sub-app`, Cool Box = BR-77). Option B ist damit hinfällig, siehe [`../subscriptions.md`](../subscriptions.md). |

## Context

Im Alt-System wird die Cool-Box-Mechanik als Kombination aus `Edition` (`box_type='cool'`), `BoxOffer` (`prepaid=true`, `number_of_contained_versions=3 oder 4`) und mehreren `OrderItem`s mit individuellem `delivery_on` umgesetzt (siehe [`../old-system/cool-box-mechanik.md`](../old-system/cool-box-mechanik.md)).

Die Kernanforderung — **mehrere unabhängige Lieferungen mit individuell wählbarem Liefertermin innerhalb eines Vorauskaufs** — gibt es in Standard-Shopify nicht. Wir brauchen eine bewusste Architektur-Entscheidung, weil Cool Box laut Konzept Top-Risiko #3 und in der Gap-Analyse rot markiert ist.

### Anforderungen aus dem Alt-System

1. Customer kauft im Voraus 3 oder 4 Boxen (rabattiert)
2. Pro Box wählt der Customer ein individuelles Liefer-Datum (Pin-Point-Date)
3. Pro Box kann eine separate Liefer-Adresse hinterlegt werden
4. Pro Box ist ein Geschenk-Modus möglich (Personal-Message + abweichende Empfänger-Adresse)
5. Customer kann Pin-Point-Date und Adresse bis zum Stichtag (X Tage vor Lieferung) im Self-Service ändern
6. Einzelne Lieferungen können pausiert / verschoben werden
7. Versand wird automatisch ausgelöst sobald `delivery_on <= today + lead_days`
8. Bestand der Cool-Box-Edition wird beim Vorauskauf reserviert (nicht erst beim Versand)

### Mengengerüst (Konzept-Doku Kap. 5.2)

- 8.193 aktive BNZ-Abos insgesamt; **nicht separat ausgewiesen, wie viele davon Cool Box sind**. Aus Tableau-Views („coolbox_trio") ableitbar, müsste vor S2 quantifiziert werden.
- Cool-Box-Editionen laufen seit 2019 (frühe Seeds, Bilder von „cool-box-maerz-2019" gefunden).

## Optionen

### Option A: Shopify Functions (Custom-App)

Eine eigene Shopify-App, geschrieben in TypeScript (Remix) oder Rust (Functions-API). Die App:

- Erweitert das Cart-Modell um Liefer-Daten-Picker (UI-Extension)
- Speichert die N Pin-Point-Dates als `cart_attribute` oder Cart-Property
- Nutzt **Shopify Subscription API** für den Vorauskauf-Charge
- Nutzt **Shopify Flow** oder eine eigene Background-Worker-App für die zeitgesteuerte Versand-Auslösung pro Pin-Point-Date
- Customer-Portal-Edits via App-Embedded-UI auf der Account-Page

**Aufwand**

| Bereich | PT |
| --- | --- |
| App-Setup (Remix + Shopify-Auth) | 3 |
| Cart-UI-Extension (Date-Picker, Adressen pro Lieferung) | 8 |
| Subscription-Anlage + Pre-Payment | 4 |
| Background-Worker für Versand-Auslösung | 5 |
| Customer-Portal-Edits (Date/Adresse ändern, pausieren) | 6 |
| Migration der Alt-Cool-Box-Subscriptions | 4 |
| QA + Integration mit Versand-Pipeline (Easy DHL) | 4 |
| **Summe** | **34 PT** |

Mit 20–30 % Risiko-Puffer: **40–45 PT**.

**Risiko**
- **Hoch.** Shopify-Functions-API ist relativ neu, Background-Worker für „Versand-Auslösung am Tag X" muss selbst gebaut und betrieben werden (kein Shopify-Native-Tool).
- App-Hosting + Monitoring + Logging zusätzlich.
- Bei Updates der Shopify-Subscription-API kann eigener Code brechen.

**UX-Qualität**
- **Sehr hoch.** Customer-Erfahrung kann 1:1 dem Alt-System entsprechen oder besser sein, weil wir alle UI-Elemente kontrollieren.

**Wartbarkeit**
- **Mittel.** Eigene App = eigene Code-Base + Deployment + Monitoring + Updates. Verlangt eine kontinuierliche Dev-Ressource. Bei Shopify-API-Breaking-Changes erforderlich, schnell zu reagieren.

### Option B: Seal Subscriptions mit Pro-Services-Erweiterung

Seal Subscriptions ist die im Konzept gewählte Subscription-App (Kap. 7, Tabelle „Drittanbieter"). Seal hat ein Prepaid-Modell, aber keine individuell wählbaren Liefer-Daten pro Lieferung.

Wir würden **Seal mit Pro-Services-Case** erweitern lassen:

- Seal aktiviert eine **Custom-Schedule-Property** pro Subscription
- Customer-Portal von Seal erweitert um Date-Picker pro nächste Lieferung
- Versand-Auslösung läuft über Seal's eigene Trigger
- Migration via Seal-Pro-Services (sie haben das laut Konzept noch nie gemacht — Risiko)

**Aufwand**

| Bereich | PT |
| --- | --- |
| Pro-Services-Case eröffnen + Anforderung schreiben | 2 |
| Custom-Schedule-Property + Seal-Integration | 0 (Seal macht's) |
| Theme-Integration der erweiterten UI (Date-Picker pro Lieferung in PDP + Account) | 6 |
| Adresse pro Lieferung — falls Seal das nicht supportet, eigener Hack via Cart-Property + Theme | 5 |
| Migration der Alt-Cool-Box-Subscriptions (über Seal-CSV-Import) | 3 |
| QA + Integration mit Versand-Pipeline | 3 |
| **Summe (eigene PT, ohne Seal-Aufwand)** | **19 PT** |

Mit 20–30 % Risiko-Puffer: **23–25 PT eigene PT**. **Plus Seal-Pro-Services-Kosten** (laut Konzept-Doku unbekannt, vermutlich 4–6 Wochen Vorlauf + 5-stelliger Betrag).

**Risiko**
- **Hoch.** Seal-Pro-Services-Vorgang ist im Konzept als „erstmalig durch Seal" markiert. Bei Verzug bricht der gesamte Subscription-Migrations-Pfad.
- Abhängigkeit von Seal-Roadmap und -Verfügbarkeit.
- Adresse pro Lieferung ist nicht garantiert — fallback wäre wieder Custom-Liquid.

**UX-Qualität**
- **Mittel-hoch**, je nachdem wie weit Seal die Customizing-Anforderung umsetzt. Date-Picker im Seal-Portal könnte funktional aber nicht hübsch sein.

**Wartbarkeit**
- **Hoch.** Logik liegt bei Seal — wir warten App-Updates. Wenig eigener Code.
- Aber: bei Seal-Schwächen oder Outages haben wir wenig Hebel.

### Option C: Drop-Approach mit virtuellem Guthaben

Beim Cool-Box-Kauf wird **kein Subscription**, sondern ein **virtuelles Guthaben** im Customer-Account erzeugt (Custom-Metafield `cool_box_credits = 3`).

- Customer kauft Cool-Box-Voucher (3er für 79 €)
- 3 „Credits" werden im Account-Metafield gespeichert
- Customer kommt jeden Monat wieder, wählt im PDP der nächsten Edition „Mit Cool-Box-Credit einlösen" → bekommt die Box gratis (100 %-Discount-Code auf Selling-Plan)
- Nach Einlösung wird `cool_box_credits` dekrementiert

**Aufwand**

| Bereich | PT |
| --- | --- |
| Cool-Box-Voucher-Product anlegen (regulärer Variant, kein Versand) | 1 |
| Metafield-Definition + Customer-Account-Snippet zur Anzeige | 2 |
| PDP-Logik „Mit Cool-Box-Credit einlösen" + Discount-Code-Generation | 4 |
| Migrations-Skript für bestehende Cool-Box-Subscriptions → Credits | 3 |
| QA | 2 |
| **Summe** | **12 PT** |

Mit Risiko-Puffer: **14–16 PT**.

**Risiko**
- **Niedrig.** Alles in Shopify-Standard-Konzepten — Metafield, Variant, Discount-Code. Kein Custom-Code, keine App.

**UX-Qualität**
- **Niedrig.** Customer muss aktiv kommen und einlösen. Verliert das „passive Vorfreude"-Erlebnis (Box kommt automatisch zum Wunsch-Termin).
- Pin-Point-Date wird zu „wann immer du einlöst" — Versand richtet sich nach Edition-Versand-Plan, nicht Customer-Wunsch.
- Adresse pro Lieferung nicht mehr individuell setzbar (Standard-Versand-Adresse).
- Geschenk-Modus verkompliziert: Customer müsste den Voucher-Code dem Beschenkten schicken.

**Wartbarkeit**
- **Sehr hoch.** Pure Shopify-Standard-Funktionalität.

## Bewertungs-Matrix

| Kriterium | A (Shopify Functions) | B (Seal Pro-Services) | C (Drop / Voucher) |
| --- | --- | --- | --- |
| Eigene PT | 40–45 | 23–25 + Seal-Kosten | 14–16 |
| Risiko | Hoch (Background-Worker) | Hoch (Seal-Lead-Time) | Niedrig |
| UX-Qualität | ★★★★★ (Alt-System-Parität) | ★★★★ | ★★ (UX-Verlust) |
| Wartbarkeit | Mittel | Hoch | Sehr hoch |
| Migrierbarkeit der 8k+ Alt-Abos | Hoch (eigene App kontrolliert Logik) | Mittel (Seal-CSV-Format unklar) | Hoch (Credit pro Customer) |
| Time-to-Launch | 8–10 Wochen | 10–14 Wochen (Seal-Vorlauf) | 3–4 Wochen |

## Decision (Empfehlung, nicht final)

**Vorschlag: Option B (Seal Pro-Services)** für MVP-Launch, mit der Option, später zu A zu migrieren wenn Seal-Limits sichtbar werden.

**Begründung:**
- Geringerer initialer Eigen-Aufwand → mehr PT für PDP / Migration / Checkout in den restlichen Sprints.
- UX-Parität zum Alt-System weitgehend gegeben (Pin-Point-Date + Adresse pro Lieferung).
- Seal ist ohnehin die Sub-App fürs Brandnooz-Abo-System (Konzept Kap. 7), die Abhängigkeit besteht eh.
- Migrationspfad zu A bleibt offen — A ist die strategische Langzeit-Option, falls Seal nicht skaliert oder Wartungs-Pain produziert.

**Gegen Option A:** Eigene Subscription-App ist ein bedeutender Wartungs-Overhead, der für ein Box-Versand-Unternehmen kein Kerngeschäft ist. Erst sinnvoll, wenn Seal nachweislich limitiert.

**Gegen Option C:** UX-Verlust ist zu groß. „Im Voraus 3 Boxen sichern, kommen automatisch zu meinem Wunsch-Termin" ist ein Verkaufsargument — wenn die Box nur als Gutschein-Code kommt, verliert das Produkt seinen Reiz.

## Consequences

Wenn wir Option B wählen:

- **Sofort:** Pro-Services-Case bei Seal eröffnen (S8-T03 im Sprint-Plan, kann vorgezogen werden, weil 4–6 Wochen Lead-Time).
- **Sprint S8:** Cool-Box-Integration mit Seal-Custom-Schedule-Property im Theme.
- **Risk-Mitigation:** Wenn Seal-Pro-Services scheitert oder zu spät kommt → Pivot zu Option A oder C (Migrationskosten ca. +10 PT).
- **Tech-Debt:** Cool-Box-Logik liegt verteilt (Seal für Schedule, Theme für UI, Custom-Liquid für Adresse). Spätere Refactorings müssen das berücksichtigen.
- **Migration:** 8.193 BNZ-Abos müssen via Seal-Pro-Services portiert werden (PAN-Migration, Konzept Kap. 1.4 Top-Risiko #2). Cool-Box-Anteil ist ein Subset davon — muss vor S2 quantifiziert werden.

Wenn wir später zu Option A wechseln:

- App-Migration ist nicht trivial, weil Subscription-Daten in Seal liegen.
- Customer-Portal-Wechsel erfordert Customer-Kommunikation.
- Wartungsaufwand verschiebt sich von „Vendor-Management" zu „eigener Code".

## Workshop-Bestätigung erforderlich

- Welche Option will Brandnooz tatsächlich? (Empfehlung B, aber Final-Entscheidung beim Kunden)
- Quantifizierung: wie viele der 8.193 BNZ-Abos sind Cool-Box?
- Adresse-pro-Lieferung: ist das Feature für Brandnooz-Geschäftsmodell wirklich kritisch oder „nice to have"?
- Lead-Time-Regel: zentral oder pro Edition?

## Verweise

- [`../old-system/cool-box-mechanik.md`](../old-system/cool-box-mechanik.md) — Audit des Alt-System-Codes
- [`../old-system/mapping-spec.md`](../old-system/mapping-spec.md) — Open-Punkt 2
- Konzept-Doku Kap. 1.4 (Top-Risiko #3) und Kap. 7 (Apps-Empfehlung)
- Sprint-Plan Tab `3_Sprints` Ticket S8-T07 (Cool-Box-Vorauskauf-Mechanik, 13 SP, „Blocked" auf S1-T02)
