# ADR-008: Abweichung von Regel 45/46 — `main` ist das brandnooz-Theme, kein `client/brandnooz`-Branch

**Stand:** 2026-12-16
**Status:** Akzeptiert (bis nach dem Go-Live)
**Kontext-Ticket:** BR-41 (Plan-Nr. GH3)
**Zuständig:** Len Messerschmidt, daniele fontaniello

## Status

| Datum | Status | Änderung |
| --- | --- | --- |
| 2026-05-09 | Faktisch umgesetzt | Theme-Reset auf Standard-Dawn, `main` als einziger produktiver Branch (Hinweis in `docs/branching.md`) |
| 2026-12-16 | Akzeptiert | Abweichung als bewusste Entscheidung festgehalten, Umbau auf nach den Go-Live verschoben |

## Kontext

Die Entwicklungsregeln verlangen:

- **Regel 45:** `main` = sauberer Theme-Core, keine client-spezifischen Daten.
- **Regel 46:** client-spezifische Änderungen nur in `client/[name]`-Branches.

Im Repo sieht es anders aus:

- Alle brandnooz-Sections, Snippets, Assets und Locales liegen direkt auf `main`. Das Theme wird nur für einen Kunden gebaut (brandnooz). Einen wiederverwendbaren Theme-Core gibt es nicht.
- Der Branch `client/brandnooz` ist seit 2026-06-01 verwaist (letzter Commit: ADR-007). Er liegt 65 Commits hinter `main`, und 225 Dateien weichen ab.
- `main` ist der Stand, der ins Live-Theme von brandnooz-de (#140343935051) gepusht wird (nur Rechner A, nur mit `--only`, siehe `docs/team/CLAUDE-KONTEXT.md`).

`client/brandnooz` jetzt wieder aufzusetzen, hieße: den Code in Core und Kunde trennen, alle offenen PRs umbiegen und den Push-Ablauf ändern. Das wäre sechs Wochen vor dem Go-Live (30.01.2027) ein Risiko ohne Nutzen für den Relaunch.

## Entscheidung

1. **Bis nach dem Go-Live gilt:** `main` ist das brandnooz-Theme. Regel 45/46 ist für dieses Repo bewusst ausgesetzt. Alle anderen Regeln (1–44, 47, E1–E10) gelten unverändert.
2. **`client/brandnooz` wird nicht mehr benutzt.** Es werden keine Commits und keine PRs mehr gegen diesen Branch gemacht. Er bleibt nur als Archiv stehen, bis über das Löschen entschieden ist (vorher als Tag `archive/client-brandnooz-2026-06-01` sichern).
3. **Was trotzdem gilt (Sinn von Regel 45):** Keine Secrets, Kundendaten, Shop-Exporte oder internen Dokumente im Repo. Das Repo ist öffentlich (seit 2026-12-15).
4. **Nach dem Go-Live** wird neu entschieden, ob ein wiederverwendbarer Theme-Core gebraucht wird (z. B. für einen weiteren Shop). Nur dann lohnt die Trennung Core/Kunde.

## Konsequenzen

- PR-Template, Regel 46: Branch-Naming `feature/br-<nr>-<kurz>` zählt als erfüllt. Regel 45 wird mit Verweis auf dieses ADR als „ausgesetzt“ markiert, sofern der PR keine Secrets oder Daten enthält.
- `docs/branching.md` beschreibt den tatsächlichen Ablauf (Live-Push von Rechner A, PPM-Nummern im Branch-Namen).
- Wiedervorlage: erste Woche nach dem Go-Live.
