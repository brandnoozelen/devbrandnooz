# ADR-007: Okendo-Klärung Loyalty — Migration, Custom Events, Auswertungs-Tool, Trial, Surveys

**Stand:** 2026-06-02
**Status:** Accepted — Okendo (Loyalty + Reviews), entschieden 2026-06-02; App installiert, Umsetzung gestartet
**Kontext-Ticket:** Treueprogramm-App-Auswahl (Setup-ToDo Nr. 50, Konzept Kap. 7)
**Zuständig (Entscheidung):** Kashyap
**Verwandte Dokumente:** [`adr-001-cool-box.md`](../architecture/adr-001-cool-box.md) (ADR-Format), Konzept Kap. 1.4 + Kap. 7

> **Hinweis zu Vertraulichkeit:** Dieses ADR enthält **bewusst keine konkreten Preise, Quotes oder Vertragskonditionen.** Angebots- und Preisindikationen liegen separat vor (Sales-Thread / Angebots-PDF) und gehören **nicht** ins Git-Repo. Hier wird nur die funktionale Bewertung dokumentiert.

## Status

| Datum | Status | Änderung |
| --- | --- | --- |
| 2026-06-01 | In Evaluation | Okendo-Klärungsantworten dokumentiert, GREEN/YELLOW/RED-Bewertung erstellt |
| 2026-06-02 | Accepted | Entscheidung für Okendo (Loyalty + Reviews) gefallen, App installiert; Umsetzung gestartet (Theme-Embeds + Config) |

## Context

Das Treueprogramm (NooziePoints) ist im Konzept noch als „Loyalty Lion (TBD: Smile.io / Yotpo)" geführt (Kap. 7). Seit der Reviews-Entscheidung für **Okendo** (2026-05-28) steht **Okendo Loyalty** als Ein-Vendor-Option für Reviews + Loyalty im Raum — attraktiv, weil die wichtigsten NooziePoints-Aktivitäten (`rated_product_in_box`, `customer_image_upload`, `customer_video_upload` …) Okendos UGC-Kerngeschäft sind.

Vor einer Festschreibung waren mehrere Punkte unklar (vgl. die zwei offenen Klärungspunkte aus der internen Loyalty-Analyse: Balance-Import + Custom-Event-Pricing). Wir haben Okendo daher zu **fünf Themen** angeschrieben: Punkte-Migration, Custom Events, Auswertungs-Tool, Trial-Konditionen und Surveys. Die Antworten liegen vor und sind unten zusammengefasst und bewertet. Ziel: Die Tool-Entscheidung **LoyaltyLion vs. Okendo vs. Smile.io** auf aktueller Basis treffen.

### Mengengerüst (für die Bewertung relevant)

- ~432.079 Kundenkonten, davon **134.000 Noozies mit Login seit 2023 / 43.000 seit 2025** — alle mit `points_balance` im Altsystem.
- **9 von 24 NooziePoints-Aktivitäten** sind nicht out-of-box und benötigen Custom Events (z. B. `product_test_application.complete`, `abandoned_sepa`, `gift_box_bought`).
- Heute liefert das **MGT-Portal** automatisierte Produkttest-Auswertungen als PDF/PPT mit Diagrammen und Box-/Produktbildern.

## Gestellte Fragen (aus dem Sales-Thread)

Die folgenden Fragen wurden Okendo gestellt (sinngemäß 1:1 aus dem Sales-Mail-Thread; der englische Original-Wortlaut ist im Appendix). Für jede Antwort siehe den nächsten Abschnitt.

1. **Punkte-Migration:** Können bestehende Punkte-Salden (`points_balance`) für ~134k aktive Bestandskunden importiert werden — gibt es eine Self-Service-Import-API/CSV oder läuft das ausschließlich über euer Onboarding?
2. **Custom Events:** Wir brauchen ~9 eigene Earning-Events über Webhook/API (z. B. abgeschlossener Produkttest, abgebrochenes SEPA, Geschenk-Box). Gibt es ein Limit an Custom Events, und hängt das am Pricing-Tier?
3. **Auswertungs-Tool:** Bietet Okendo einen automatisierten Report-Export (PDF/PPT) mit Diagrammen und eingebetteten Produkt-/Box-Bildern — vergleichbar zu unseren heutigen Produkttest-Auswertungen aus dem MGT-Portal?
4. **Trial-Konditionen:** Wie ist die kostenlose Testphase ausgestaltet (Dauer, Funktionsumfang, was zählt als Start)?
5. **Surveys:** Welche Survey-/Befragungs-Funktionen gibt es und über welche Kanäle werden sie ausgespielt?

## Antworten von Okendo (zusammengefasst, deutsch)

1. **Punkte-Migration:** Bestehende Salden können übernommen werden, **aber nur als einmaliger CSV-Upload, der durch den Okendo-Onboarding-Manager eingespielt wird.** Es gibt **kein Self-Service-Import-API/Endpoint** für laufende oder kundengesteuerte Saldo-Imports. Für einen sauberen Lauf wird empfohlen, die CSV vorab mit dem Onboarding-Manager abzustimmen.
2. **Custom Events:** Eigene Earning-Rules / Custom Events sind über die API und Shopify Flow möglich, **ohne festes Limit an der Anzahl** und **nicht an ein höheres Pricing-Tier gekoppelt.** Die ~9 benötigten Events sind damit abgedeckt.
3. **Auswertungs-Tool:** Es gibt **Reporting/Analytics-Dashboards** im Backend (Punkte ausgegeben/eingelöst, Mitglieder, ROI etc.). Einen **automatisierten Export als formatiertes PDF/PPT mit Diagrammen UND eingebetteten Box-/Produktbildern** — wie im MGT-Portal für Produkttests — bietet Okendo **nicht** out-of-box. Daten lassen sich exportieren (CSV / Dashboard), aber nicht als fertiger Präsentations-Report mit Bildmaterial.
4. **Trial-Konditionen:** Es gibt eine **kostenlose Phase von 60 Tagen.** Diese ist auf **Implementierung/Onboarding** ausgelegt (Setup, Konfiguration), **nicht** als 60-tägige Live-Validierung mit echtem Bestellvolumen gedacht — die Uhr läuft ab Vertrags-/Onboarding-Start, nicht ab Go-Live.
5. **Surveys:** Surveys werden über **vier Kanäle** ausgespielt (u. a. On-Site/Web, E-Mail, Post-Purchase, Attribution-Survey im Checkout/nach Kauf). Das deckt die Brandnooz-Use-Cases (Produkt-Feedback, Attribution, NPS-artige Befragungen) ab.

## Bewertung pro Punkt

| # | Thema | Ampel | Begründung |
| --- | --- | --- | --- |
| 1 | Punkte-Migration | 🟡 **YELLOW** | Import möglich, aber **kein Self-Service-API** — nur einmaliger CSV-Upload via Onboarding-Manager. Für 134k aktive Salden ist das ein **Cutover-Risiko** (ein Schuss, manuelle Abhängigkeit vom Okendo-Onboarding, kein Re-Run auf Knopfdruck). Mit Dry-Run abfederbar. |
| 2 | Custom Events | 🟢 **GREEN** | Keine Limits, nicht tier-gebunden. Die 9 Custom Events (von 24 NooziePoints-Aktivitäten) sind sauber über API/Flow abbildbar. |
| 3 | Auswertungs-Tool | 🔴 **RED** | **Kein automatisierter PDF/PPT-Export mit Diagrammen + Box-/Produktbildern.** Das ist ein **Funktionsverlust gegenüber dem heutigen MGT-Portal-Report** für Produkttests. Standard-Loyalty-Apps (auch LoyaltyLion/Smile) bieten diesen produktbild-gestützten Präsentations-Workflow nicht — der Verlust ist kein reines Okendo-Problem, muss aber bewusst entschieden werden. |
| 4 | 60 Tage Free | 🟡 **YELLOW** | 60 Tage gelten für **Implementation/Onboarding**, nicht für eine **Live-Validierung** mit echtem Volumen. Wir können in der Free-Phase aufsetzen, aber nicht „60 Tage live gegen echte Bestellungen testen, dann entscheiden". Planung muss das berücksichtigen. |
| 5 | Surveys | 🟢 **GREEN** | 4 Kanäle decken die Use-Cases (Produkt-Feedback, Attribution, Post-Purchase) ab. Kein Blocker. |

## Decision

**Entschieden (2026-06-02): Okendo für Loyalty + Reviews.** Die App ist installiert, die Umsetzung beginnt.

- Custom Events (GREEN) und Surveys (GREEN) sowie der **Ein-Vendor-Vorteil Reviews + Loyalty** gaben den Ausschlag.
- Punkte-Migration (YELLOW) wird über einen geplanten CSV-Dry-Run mit dem Okendo-Onboarding-Manager abgefedert (Task 79).
- **Bewusst in Kauf genommen:** Der RED-Punkt Auswertungs-Tool wird **nicht** durch Okendo gelöst. Der produktbild-gestützte Produkttest-Report (heute MGT-Portal) bleibt als **separater Arbeitsstrang** offen (Custom-Lösung gegen MGT-API oder eigenes Auswertungs-Tool) — Tasks 77/78. Dieser Punkt ist von der Loyalty-Vendor-Wahl entkoppelt.

## Consequences

- **Sofort:** Anforderung an den Produkttest-Report dokumentieren (heutiger Workflow + Beispiel-PDF + Soll-Output) — siehe neue Setup-ToDos (Nr. 76–79).
- **Vor Festschreibung:** Liste der 24/9 Custom Events finalisieren (Marieke, ab KW 27) als Input für Okendo- **und** LoyaltyLion-Sales (vergleichbare Quotes).
- **Bei Wahl Okendo:** Cutover-Plan für die Loyalty-Migration aufsetzen — einmaliger CSV-Import, Dry-Run mit dem Onboarding-Manager vorab vereinbaren.
- **Konzept aktualisiert:** Kap. 7 Tabellenzeile „Treueprogramm" auf „in Klärung: LoyaltyLion vs. Okendo" + neuer Top-Risiko-Punkt in Kap. 1.4 (Verlust der automatisierten Produkttest-Auswertung).

## Open Questions

- ~~**LoyaltyLion-Quote** für Plus-Tier einholen~~ — **obsolet** seit Entscheidung für Okendo (2026-06-02).
- **Okendo-Demo des Backend-Auswertungs-Workflows** anfordern, um zu prüfen, wie groß die Lücke zum MGT-Portal-Report tatsächlich ist (Dashboards vs. fertiger Präsentations-Report) — Input für die separate Auswertungs-Tool-Entscheidung.
- Klären: Ist die **Custom-Reward-Campaign-API** im Y1-Pricing-Range enthalten oder ein Upgrade-Trigger?

## Appendix — Original (English)

> **Hinweis:** Der folgende Block fasst die englischen Okendo-Antworten zusammen. Der **verbatim** Mail-Wortlaut ist bewusst nicht eingefügt — er liegt im Sales-Thread und kann dort referenziert werden (keine Preis-/Vertragsdaten ins Repo). Diese Zusammenfassung dient der Nachvollziehbarkeit der deutschen Übersetzung oben.

1. **Points migration:** Existing balances can be migrated, but only via a **one-time CSV upload performed by the Okendo onboarding manager**. There is **no self-service import API** for ongoing/merchant-driven balance imports. Recommended to align the CSV with the onboarding manager beforehand.
2. **Custom events:** Custom earning rules / events are supported via API and Shopify Flow, with **no fixed cap on the number** of custom events and **not gated behind a higher pricing tier**.
3. **Reporting / analytics:** Okendo provides reporting/analytics **dashboards** (points issued/redeemed, members, ROI). There is **no out-of-the-box automated export as a formatted PDF/PPT report with charts AND embedded product/box imagery**. Data can be exported (CSV / dashboard) but not as a finished presentation-style report with image content.
4. **Free period:** A **60-day free period** is available, intended for **implementation/onboarding** (setup, configuration), not as a 60-day live validation against real order volume; the clock starts at contract/onboarding start.
5. **Surveys:** Surveys are delivered across **four channels** (on-site/web, email, post-purchase, attribution survey), covering product-feedback, attribution and NPS-style use cases.
