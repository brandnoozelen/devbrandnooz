# Matrixify-Setup für Brandnooz-Migration

> Sprint S2-T01 (2026-05-11). Schritt-für-Schritt-Anleitung für die Installation und Konfiguration von Matrixify auf dem Dev-Shop `devbrandnooz-bbcqxywm`, inklusive Test-Import-Plan und Logging-Konvention.

## 1. Was ist Matrixify und warum?

Matrixify (vormals „Excelify") ist die im Konzept-Doku Kap. 7 gesetzte Migrations-App für Brandnooz. Sie kann:

- **Bulk-Import** großer Datenmengen (Produkte, Kunden, Bestellungen, Discounts, Redirects) via CSV / XLSX / JSON
- **Bulk-Export** existierender Shopify-Daten im gleichen Format
- **Backup + Restore** des kompletten Shop-Inhalts
- **Differenzielle Updates** (Update-only, Merge, Upsert)
- **Async-Jobs** mit Reporting (sehr wichtig bei 5.911 Produkten / 432 k Kunden / 1,6 Mio. Orders)

Warum gerade Matrixify:
- Im Konzept-Doku Kap. 7 als Default-Tool gesetzt
- Erfahrungsschatz mit Multi-Millionen-Order-Migrationen
- Free-Tier reicht für initial Sample-Import (S2-T02), Bezahl-Tier nötig spätestens für S3 (Kunden + Orders)

## 2. Installation (User-Aktion)

1. Im Shopify-Admin des Dev-Shops anmelden: <https://admin.shopify.com/store/devbrandnooz-bbcqxywm>
2. Apps → Shopify App Store → **„Matrixify"** suchen
3. App installieren — Berechtigungen prüfen:
   - **Products, Variants, Inventory** (für Produkt-Migration)
   - **Customers** (für Kunden-Migration in S3)
   - **Orders** (für Order-Migration in S3)
   - **Metafields** (Pflicht — brandnooz nutzt extensiv Metafields, siehe `docs/old-system/mapping-spec.md`)
   - **Redirects** (für S11-T02 Redirect-Map-Import)
   - **Files / Media** (für Produkt-Bilder)
4. Nach Installation: Matrixify-Dashboard erscheint unter `https://admin.shopify.com/store/devbrandnooz-bbcqxywm/apps/excelify`
5. **Plan-Auswahl:** Free-Plan reicht für S2-T01 + S2-T02 (Sample-Imports < 10 Operations/Monat). Spätestens **vor S2-T05** (Voll-Import von 5.911 Produkten) auf **Basic** oder **Big** umstellen.

## 3. Konfiguration

### 3.1 Default-Settings im Matrixify-Dashboard

Im Matrixify-Dashboard → „Settings" folgende Werte setzen:

| Setting | Wert | Begründung |
| --- | --- | --- |
| Default identifier for Products | `Handle` | Stabile ID, ändert sich nicht bei Rename |
| Default identifier for Customers | `Email` | Standard-Shopify-Match |
| Default identifier for Orders | `Name` (Order-Number) | Im Format `#1001` |
| File encoding | `UTF-8` | Pflicht für deutsche Umlaute |
| CSV delimiter | `,` | Standard |
| Date format | `ISO 8601` (`YYYY-MM-DD`) | Eindeutig, sortierbar |
| Currency display | `EUR` | Brandnooz-Default |
| Auto-publish products on import | **aus** | Erst manuelle QA, dann publish |
| Send email notification on completion | **an** | An die Email-Adresse des Importierers |
| Keep import history | **365 Tage** | Audit-Trail für Migrations-Sprints |

### 3.2 Wichtige Schalter pro Import

Bei jedem Import-Run im Matrixify-UI folgende Felder beachten:

- **Operation:** `Add`, `Update`, `Upsert`, `Replace`, `Delete`
  - **Sample-Import S2-T02:** `Add` (Produkte sind neu im Dev-Shop)
  - **Delta-Migration S11-T01:** `Upsert` (Update wo es existiert, sonst Add)
  - **Voll-Migration S2-T05:** `Add` + Pre-Check „Existing Products = 0"
- **Skip empty values:** **an** — leere CSV-Felder überschreiben keine bestehenden Werte
- **Dry-Run preview:** **an** bei ersten Versuchen — Matrixify zeigt was passieren würde, ohne zu schreiben
- **Smart commands** (`SUBMIT`/`MERGE`/`HIDE`): pro Zeile setzbar, default Operation greift

## 4. Folder-Konvention für CSV-Files

Auf dem Repo unter `docs/migration/samples/` werden CSV-Templates und Sample-Files versioniert. Echte Voll-Exports kommen nicht ins Repo (Datenschutz, Größe), sondern direkt aus dem Live-Shop-DB-Export ins Matrixify-Upload.

```
docs/migration/
├── matrixify-setup.md          ← dieses Dokument
├── logging.md                  ← Audit-Trail-Konvention
├── samples/
│   ├── test-products-5.csv     ← Mini-Sample für S2-T01-Smoke-Test
│   ├── product-template.csv    ← (folgt S2-T02) leeres Template mit allen Brandnooz-Spalten
│   ├── metafields-schema.csv   ← (folgt S2-T03) Metafield-Definitionen
│   └── README.md               ← (folgt S2-T02) Erklärung pro Datei
```

## 5. Test-Import (S2-T01-Akzeptanz)

**Akzeptanzkriterium:** „Test-Import mit 5 Produkten erfolgreich".

### 5.1 Datei vorbereiten

Die Datei [`samples/test-products-5.csv`](samples/test-products-5.csv) enthält 5 fiktive Test-Produkte (deutlich erkennbar an Handle `s2-t01-test-*`), die nach erfolgreichem Smoke-Test im Dev-Shop wieder entfernt werden.

### 5.2 Import-Ablauf

1. Matrixify-Dashboard öffnen
2. **„New Import"** klicken → File `test-products-5.csv` hochladen
3. **Operation:** `Add`
4. **Dry-Run preview:** **an** (zuerst Vorschau)
5. „Run Preview" — prüfen ob alle 5 Zeilen erkannt werden, keine Validation-Errors
6. „Run Import" — Matrixify startet einen Async-Job
7. Notification kommt per Email; Import-Log via Matrixify-Dashboard einsehbar
8. **Verifikation:**
   - Im Admin: Products → 5 neue Produkte mit Handle `s2-t01-test-*` sichtbar
   - Im Theme: PDP-URL `/products/s2-t01-test-1` rendert ohne Fehler
   - Kein Theme-Editor-Eintrag verändert (S2-T01 berührt keinen Theme-Code)

### 5.3 Cleanup nach Smoke-Test

Sobald der Test erfolgreich war, die 5 Test-Produkte wieder entfernen:

1. Matrixify → New Export → Filter `Handle starts with s2-t01-test-`
2. Ergebnis als CSV runterladen (zur Doku)
3. Matrixify → New Import → gleiche CSV → Operation: `Delete`
4. Verifikation: Products-Liste enthält keine `s2-t01-test-*` mehr

Im Notfall können die 5 Test-Produkte auch manuell im Admin gelöscht werden.

## 6. Erwartete Findings (für S2-T02-Planung)

Vor dem ersten Import sollten folgende Punkte sichtbar sein:

- Matrixify erzeugt automatisch keine Metafields-Definitionen — die müssen separat angelegt werden (siehe **S2-T03** Metafield-Schema-Definition)
- Bei Variants ohne explizite SellingPlan-Spalte werden Selling Plans nicht angelegt — separater Import in **S8-T01** (Seal Subscriptions)
- Brand/Vendor-Filter funktioniert erst nach **S2-T04** (Brand/Vendor + Collection-Struktur)
- Image-URLs in der CSV werden async geladen; bei 5.911 Produkten wird das 30–60 Min dauern (S2-T05-Planung)

## 7. Workshop-Open-Punkte

1. **Welcher Matrixify-Plan ab S2-T05?** Big ($50/Monat) reicht für 5.911 Produkte; Pro ($200/Monat) braucht's erst bei den 1,6 Mio. Orders in S3.
2. **Image-Quelle:** liegen Brandnooz-Produkt-Bilder schon auf einem CDN, oder müssen sie aus Active-Storage extrahiert werden? Beeinflusst CSV-Spalten-Format (`Image Src` vs. `Image File`).
3. **Wer hat Matrixify-Admin-Zugang?** Pro-Plan-Lizenz ist pro Shop, nicht pro User — aber Operations können auditieren wer importiert hat (Audit-Trail).

## 8. Verweise

- Konzept-Doku Kap. 7 Drittanbieter (Matrixify gesetzt)
- [`logging.md`](logging.md) — Audit-Trail-Konvention für Migrations-Runs
- [`samples/test-products-5.csv`](samples/test-products-5.csv) — Test-Sample
- Sprint-Plan Tickets: S2-T02 (Sample-Import), S2-T03 (Metafields), S2-T04 (Brand/Vendor), S2-T05 (Voll-Import)
- Matrixify-Doku: <https://matrixify.app/getting-started/>
