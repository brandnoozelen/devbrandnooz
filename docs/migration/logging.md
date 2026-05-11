# Migrations-Logging und Audit-Trail

> Sprint S2-T01 (2026-05-11). Konvention für die Dokumentation aller Migrations-Runs (Matrixify + manuelle Skripte).

## 1. Warum dokumentieren?

Über die Sprint-Plan-Phasen P2 (Migration Dry-Run) bis P6 (Cutover) werden **mehrere hundert** Migrations-Runs ablaufen:

- S2-T02 Sample-Import (50 Produkte)
- S2-T05 Voll-Produkt-Import (5.911 Produkte)
- S3-T01 Kunden-Sample (1.000)
- S3-T02 Kunden-Voll (432.079)
- S3-T03 / S3-T04 Bestellungen (1.046.186)
- S3-T05 Treuepunkte-Migration
- S8-T04 PAN-Migration (8.193 Abos)
- S11-T01 Delta-Migration
- S12-T02 Cutover-Freeze + finale Delta-Migration

Jeder dieser Runs erzeugt Artefakte (CSV / Logs / Error-Reports), die für **Compliance, Debugging und Rollback** vorgehalten werden müssen. Diese Konvention sichert, dass die Information findbar bleibt — auch Monate nach dem Cutover.

## 2. Konvention pro Migrations-Run

Pro Run wird folgender **Eintrag** im Repo unter `docs/migration/runs/` abgelegt (Ordner wird in S2-T02 angelegt, sobald der erste echte Import läuft):

```
docs/migration/runs/
├── 2026-05-12-s2-t01-test-import.md         ← Smoke-Test
├── 2026-05-14-s2-t02-sample-import-50.md    ← Produkt-Sample
├── 2026-05-20-s2-t05-voll-import.md         ← Voll-Import (großer Run)
└── …
```

Dateiname: `YYYY-MM-DD-<ticket-id>-<kurzbeschreibung>.md`

### 2.1 Pflicht-Inhalte pro Run-Doku

```markdown
# <Ticket-ID>: <Run-Beschreibung>

**Datum/Uhrzeit:** 2026-05-12 14:30 UTC
**Operator:** <name>
**Ticket:** S2-T01
**Operation:** Add / Update / Upsert / Replace / Delete
**Tool:** Matrixify / Custom-Skript / Shopify-CLI

## Quelle
- Input-File: <Pfad oder URL, ggf. SHA256 zur Audit-Sicherung>
- Anzahl Datensätze (erwartet): N

## Ziel
- Shopify-Shop: devbrandnooz-bbcqxywm
- Theme/Section: <falls relevant>

## Ergebnis
- Anzahl erfolgreich: N
- Anzahl fehlgeschlagen: N
- Anzahl uebersprungen: N
- Laufzeit: H:MM
- Matrixify-Job-ID: <ID>

## Failed-Records
<Liste der Failed-Records mit Fehlergrund, max. 20 Beispiele>

## Lessons Learned
<Was hat funktioniert, was muss in der nächsten Iteration anders>

## Verifikation
- [ ] Stichprobe (mind. 5 % der Datensätze) im Admin manuell verifiziert
- [ ] Zähler-Check: erwartet = tatsächlich
- [ ] Kein Theme-Editor-Eintrag versehentlich verändert (wo nicht erwartet)
- [ ] Etwaige Folge-Aktionen dokumentiert (Re-Import, Bug-Fix, etc.)
```

### 2.2 Failed-Records-Artefakte

Bei größeren Failed-Records-Listen (> 20 Einträge): separate CSV unter `docs/migration/runs/failed/<YYYY-MM-DD>-<ticket>-failed.csv` ablegen. Format identisch zum Input-File plus eine zusätzliche Spalte `Failure Reason`.

### 2.3 Was NICHT ins Repo gehört

- **Vollständige Input-Files** mit Echt-Kundendaten (Datenschutz + Repo-Size). Stattdessen: Hash + Pfad-Hinweis im Run-Doku.
- **Vollständige Order-Exports** > 1.000 Datensätze. Stattdessen: Aggregat-Reports.
- **Tokens / Credentials** unter keinen Umständen.

## 3. Matrixify-Job-IDs sichern

Matrixify generiert pro Job eine eindeutige ID (`Job ID`). Diese steht im Dashboard und in der Email-Notification. **Immer in der Run-Doku festhalten** — damit kann der Job auch noch Monate später im Matrixify-History-Tab wiedergefunden werden (Audit-Trail).

Beispiel:

```markdown
- Matrixify-Job-ID: `imp-2026-05-12-1430-xyz789`
- Matrixify-History: https://admin.shopify.com/store/devbrandnooz-bbcqxywm/apps/excelify/exports
```

## 4. Pre-Run-Checkliste

Vor jedem nicht-trivialen Run (alles > 50 Datensätze oder mit Update/Delete-Operation):

- [ ] Input-File via SHA256 gehashed (Audit-Sicherung)
- [ ] Backup des aktuellen Shopify-Stands via Matrixify-Export erstellt
- [ ] Dry-Run-Preview ausgeführt und gesichtet
- [ ] Operator hat Berechtigung für den Run (Admin-User mit App-Zugriff)
- [ ] Sprint-Plan-Ticket geöffnet, in dem dieser Run erwartet wird

## 5. Post-Run-Checkliste

Nach jedem Run:

- [ ] Run-Doku unter `docs/migration/runs/` angelegt
- [ ] Failed-Records-CSV exportiert (falls > 20 Einträge)
- [ ] Stichprobe verifiziert (mind. 5 % der Datensätze)
- [ ] Sprint-Plan-Ticket-Status aktualisiert
- [ ] Bei Fehler-Rate > 1 %: Issue im GitHub-Repo öffnen (`migration-rerun-needed`)

## 6. Rollback-Plan (für Voll-Migrationen)

Vor S2-T05 (Voll-Produkt-Import) und S3-T02/T04 (Kunden + Orders) **immer** ein vollständiges Matrixify-Backup des aktuellen Stands ziehen:

1. Matrixify-Dashboard → **„New Export"** → alle Produkte / Kunden / Orders → CSV
2. Datei lokal sichern unter `~/Desktop/brandnooz-backups/YYYY-MM-DD-<scope>.csv` (nicht im Repo!)
3. SHA256 hashen und Hash in der Run-Doku festhalten
4. Im Notfall: Matrixify → New Import → CSV → Operation `Replace` → Stand wieder hergestellt

## 7. Verweise

- [`matrixify-setup.md`](matrixify-setup.md) — Tool-Setup
- Sprint-Plan Tab `3_Sprints` für alle Migrations-Tickets P2–P6
- Mapping-Spec: [`../old-system/mapping-spec.md`](../old-system/mapping-spec.md) — was zu wem migriert wird
