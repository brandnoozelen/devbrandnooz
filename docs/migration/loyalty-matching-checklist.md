# Loyalty-Migration — Matching- & Abgleich-Checkliste

> Zweck: Vor dem Loyalty-Import (MGT NooziePoints → Okendo) den Kunden-Abgleich sauber durchführen, damit kein Punkte-Saldo verloren geht, falsch zugeordnet oder doppelt vergeben wird.
> Grundlage: MGT-Schema-Befunde (`customers` = 432.079 Datensätze, Loyalty 100 % Eigenbau) — siehe Memory `reference_portal_schema_findings.md`.
> Verwandt: [`metafields-schema.md`](metafields-schema.md), [`../old-system/mapping-spec.md`](../old-system/mapping-spec.md).

Matching-Schlüssel ist die **E-Mail-Adresse** (Okendo-Balance hängt am Shopify-Customer, der über E-Mail importiert wird). Alle Prüfungen unten zielen darauf, diesen Schlüssel sauber, eindeutig und kollisionsfrei zu machen.

---

## 0. Voraussetzungen (vor dem Export)

- [ ] **E-Mail entschlüsseln:** MGT speichert `email_ciphertext` (+ Blind-Index `email_bidx`), nicht im Klartext. Export-Query muss über die Rails-Decryption laufen (Lockbox/attr_encrypted), **nicht** direkt auf der DB-Spalte — sonst kommt Ciphertext raus.
- [ ] **Quell-Saldo festlegen:** Welches Feld ist der Wahrheitswert? Kandidaten: `points_balance` (laufender Saldo), `points_score`, `points_cache`, `legacy_points_score`. → Entscheidung dokumentieren; Empfehlung: `points_balance` = aktueller einlösbarer Saldo, `points_score` = Lifetime/Status-Punkte.
- [ ] **Stichtag (Cutover) fixieren:** Punkte-Snapshot zu genau einem Zeitpunkt ziehen; danach im Alt-System keine Punkte-Mutationen mehr (Freeze), sonst Drift zwischen Export und Go-Live.

## 1. Datensätze ausfiltern (was NICHT importiert wird)

- [ ] **Gelöschte Kunden:** `deleted_at IS NOT NULL` → ausschließen.
- [ ] **Gäste:** `guest = 1` → in der Regel kein echtes Konto / kein Login. Entscheidung: ausschließen, oder nur mit Saldo > 0 als „pending"-Fall behandeln.
- [ ] **Nicht bestätigte Konten:** `confirmation_token` gesetzt + nie bestätigt → markieren (Saldo evtl. halten, aber nicht aktiv importieren bis Bestätigung).
- [ ] **Null-/Negativ-Salden:** Saldo ≤ 0 → kein Import nötig (Okendo-Default = 0). Negativsalden gesondert prüfen (Daten-Anomalie?).
- [ ] **Test-/Mitarbeiter-Konten:** interne `@brandnooz.de`-Adressen, QA-Accounts → von echten Kunden trennen (Tag `internal`), nicht in Saldo-Reports mischen.

## 2. E-Mail-Konflikte & Normalisierung

- [ ] **Normalisieren:** `email = lowercase(trim(email))` vor jedem Vergleich. Führende/abschließende Leerzeichen und Groß/Kleinschreibung sind die häufigsten falschen „Nicht-Treffer".
- [ ] **`unconfirmed_email` vs. `email`:** Kunde hat E-Mail-Wechsel angestoßen, aber nicht bestätigt → entscheiden, welche Adresse als Schlüssel gilt (Empfehlung: bestätigte `email`).
- [ ] **Mehrere MGT-Kunden, gleiche E-Mail:** Aggregations-Regel definieren (Salden summieren? jüngsten Account gewinnen lassen?). → Pro Gruppe **einen** Ziel-Saldo bilden, Quell-IDs in `legacy_customer_id` protokollieren.
- [ ] **Plus-Adressierung / Aliase:** `name+tag@domain` ggf. als denselben Kunden behandeln — nur wenn fachlich gewollt; sonst belassen.
- [ ] **Ungültige E-Mails:** Syntax-Check (Regex) + leere Adressen → in „Klärungsliste", nicht importieren.

## 3. Abgleich gegen Shopify (Ziel-System)

- [ ] **Shopify-Kunde existiert?** Pro normalisierter E-Mail in Shopify suchen (`customers?query=email:...` / Bulk).
  - [ ] **Treffer:** Okendo-Balance auf diesen Customer setzen.
  - [ ] **Kein Treffer:** Kunde wurde (noch) nicht migriert → Saldo kann nicht landen. Entscheidung: Customer-Import nachziehen **vor** Loyalty-Import, oder in „Orphan-Liste".
- [ ] **Reihenfolge erzwingen:** Customer-Migration **vor** Loyalty-Import abschließen — sonst entstehen verwaiste Salden.
- [ ] **`legacy_customer_id` als Brücke:** Bereits importierte Shopify-Kunden tragen `brandnooz.legacy_customer_id`. Cross-Check E-Mail-Match ↔ Legacy-ID-Match — Abweichungen sind Warnsignale (falsche Zuordnung / E-Mail nachträglich geändert).
- [ ] **Shopify-Dubletten:** Mehrere Shopify-Kunden mit derselben E-Mail (sollte nicht vorkommen, aber durch Mehrfach-Importe möglich) → vor Loyalty-Import mergen.

## 4. Saldo- & Tier-Übertragung

- [ ] **Feld-Mapping festlegen** (Export-Spalten → Okendo):
  - `points_balance` → Okendo Points Balance (einlösbar)
  - `points_score` / Lifetime → Okendo „points earned lifetime" (Tier-Berechnung)
  - `vip_tier` → Okendo-Tier (Mapping-Tabelle, s. u.)
- [ ] **Tier-Mapping-Tabelle** MGT → Okendo/Theme (`starter` / `bronze` / `silber` / `gold`) explizit festschreiben. Theme-Schwellen aktuell: Bronze 500, Silber 1.500, Gold 3.000 Status-Punkte (`account-points-hero.liquid`). → Mit Okendo-Tier-Logik konsolidieren, damit Import-Tier und gerechnetes Tier nicht auseinanderlaufen.
- [ ] **Rundung/Einheit:** MGT-Punkte = ganze Punkte? Okendo erwartet Integer. Keine Nachkommastellen einschleppen.
- [ ] **Lifetime vs. einlösbar nicht verwechseln** — sonst bekommen Kunden ihren historischen Gesamtwert als einlösbares Guthaben (teurer Fehler).

## 5. Validierung nach dem Import (Reconciliation)

- [ ] **Summen-Abgleich:** Σ Punkte MGT-Export == Σ Punkte in Okendo (± bekannter ausgefilterter Anteil). Differenz erklären, nicht ignorieren.
- [ ] **Stichprobe (n ≥ 20):** Top-Salden + Zufallsstichprobe + Tier-Grenzfälle manuell in Okendo + im Theme-Account prüfen.
- [ ] **Orphan-Report:** Anzahl Salden ohne Shopify-Match → muss 0 sein oder begründet (Customer-Import-Lücke).
- [ ] **0→0-Kontrolle:** Kunden ohne Saldo dürfen keinen Geister-Saldo bekommen.
- [ ] **Tier-Konsistenz:** Importiertes Tier == vom Theme aus Status-Punkten gerechnetes Tier (sonst falsche Badge/Progress-Anzeige).

## 6. Klärungslisten (Output des Abgleichs)

Der Abgleich-Lauf soll diese CSV-Reports erzeugen:

| Report | Inhalt | Aktion |
| --- | --- | --- |
| `match_ok.csv` | E-Mail eindeutig in MGT **und** Shopify | → Import |
| `conflict_email.csv` | mehrere MGT-Kunden / unconfirmed / Alias-Verdacht | manuelle Entscheidung |
| `dupes_shopify.csv` | mehrere Shopify-Kunden gleiche E-Mail | Merge vor Import |
| `missing_shopify.csv` | MGT-Saldo, kein Shopify-Kunde | Customer-Import nachziehen |
| `excluded.csv` | gelöscht / Gast / Saldo ≤ 0 / intern | kein Import (Audit-Trail) |

---

## Offene Entscheidungen (vor Start zu klären)

1. Quell-Saldo-Feld endgültig: `points_balance` vs. `points_cache` vs. `points_score`?
2. Gäste mit Saldo > 0: importieren oder verfallen lassen?
3. Aggregations-Regel bei E-Mail-Dubletten in MGT (summieren vs. jüngster gewinnt)?
4. Tier-Quelle: aus MGT importieren **oder** im Theme/Okendo aus Lifetime neu berechnen (eine Quelle der Wahrheit)?
5. Verfall/Expiry: hat MGT Punkte-Verfallsdaten, die nach Okendo müssen?
