# Report — Metafelder, Profilseite/Punkte & Okendo

> Datum: 2026-06-16 · Branch: `feature/account-relaunch`
> Zusammenfassung der Arbeiten an Customer-Metafeldern, Account-Demo-Daten und der Okendo-/Loyalty-Migration.

---

## 1. Metafelder im Live-Store (brandnooz-de) angelegt

**8 neue CUSTOMER-Definitionen** (Namespace `brandnooz`), als Import-Ziel für die Sync-App — nicht für die heutige Theme-Anzeige:

| Bereich | Feld | Typ | Storefront sichtbar |
|---------|------|-----|:---:|
| **Prime** | `prime_member` | boolean | ✅ |
| | `prime_since` | date | ✅ |
| | `prime_until` | date | ✅ |
| **Produkttests** | `active_product_tests` | json `{product,status,deadline}` | ✅ |
| | `product_tests_completed` | number_integer | ✅ |
| **Abos** | `subscription_status` | text (active/paused/cancelled) | ✅ |
| | `subscription_provider` | text (adyen/gocardless/paypal/diapay/manual) | ❌ admin-only |
| | `subscription_legacy_id` | number_integer | ❌ admin-only |

- **Zweck Prime:** Die Prime-Seite konnte Mitgliedschaft bisher gar nicht erkennen (statisches Angebots-Banner) → diese Felder erlauben Mitglied- vs. Angebots-Zustand.
- **Zweck Produkttests:** Tests-Seite ist heute Leerzustand („Daten liegen in MGT") → Import-Ziel für die Sync-App.
- **Zweck Abos:** `subscription_provider` ist v. a. für die **Re-Auth-Kampagne** der 6.189 Adyen/PayPal-Abonnenten relevant. ⚠️ Überschneidet sich mit Shopify Subscription Contracts + S3-Mapping — Caveat ist im Schema-Doc vermerkt, Quelle der Wahrheit bleiben die nativen Contracts.

**Live-Stand jetzt: 44 Definitionen total / 17 davon CUSTOMER** (vorher 36/9).

**Regel-19-Fix nebenbei:** 4 zuvor undokumentierte Account-Felder (`status_points`, `tier`, `reviews_count`, `activity_feed`) ins Schema-Doc nachgetragen → wieder regelkonform.

## 2. Profilseite & Punkte

Die Account-Seiten existierten schon (frühere Commits). Diese Session wurden sie **mit echten Daten bespielbar** gemacht:

- **Feld-Inventar verifiziert:** Welche Customer-Felder die Account-Snippets tatsächlich lesen — `account-points-hero` (loyalty_balance_cache, status_points, tier, reviews_count), `account-activity` (activity_feed), `account-page-referral` (referral_code). Ergebnis: **alle 6 existierten bereits live** (die „TODO Def"-Kommentare im Code waren veraltet).
- **Demo-Daten auf Konto** `messerschmidt@brandnooz.de` (gid 9234930794571) gesetzt: Name *Len*, **1.100 Nooziepunkte** (400 bis Gratis-Box), **1.850 Status-Punkte → Silber** (1.150 bis Gold), 12 Bewertungen, Referral `LEN2026`, 4 Aktivitäts-Einträge.
- **Tier-Schwellen** (Code-Konstanten, gespiegelt in JS): Bronze 500 / Silber 1.500 / Gold 3.000 / Gratis-Box 1.500.

→ Login mit dem Konto zeigt jetzt alle Unterseiten ohne Leerzustände. (Ein zweiter Demo-Kunde *„Demo Brandnooz"* / claude@brandnooz.de existiert aus früher parallel.)

## 3. Okendo / Loyalty-Migration

- **`loyalty_balance_cache`** = der Cache-Wert der **Okendo**-Loyalty-Balance fürs schnelle Theme-Rendering (Doku-Beschreibung von „Loyalty Lion" auf Okendo korrigiert).
- **Matching-Checkliste neu erstellt** ([../migration/loyalty-matching-checklist.md](../migration/loyalty-matching-checklist.md)) für den Import **MGT NooziePoints → Okendo**, gegründet auf die echten MGT-Felder:
  - E-Mail-Entschlüsselung (`email_ciphertext`/`email_bidx`), Quell-Saldo-Festlegung, Cutover-Freeze
  - Ausfiltern (gelöscht/Gast/Saldo ≤ 0/intern), E-Mail-Konflikte & Normalisierung
  - Shopify-Abgleich (Reihenfolge: Customer-Import **vor** Loyalty-Import), `legacy_customer_id`-Brücke
  - Saldo-/Tier-Mapping (einlösbar vs. Lifetime nicht verwechseln!), Reconciliation
  - 5 Output-Klärungslisten (`match_ok`, `conflict_email`, `dupes_shopify`, `missing_shopify`, `excluded`) + 5 offene Entscheidungen

## 4. Sonstiges

- **LeanTheme-Regelwerk angewendet** (Vorabend): `ENTWICKLERREGELN_LeanTheme.md` (1–47 + E1–E10) als verbindliche DoD, verdrahtet via neuer `CLAUDE.md`.
- **Commits** auf `feature/account-relaunch`: `f9ab6b0` (Regelwerk + CLAUDE.md), `11bc06b` (Checkliste + Metafeld-Doku).

## 5. Offen / als nächstes

- **Migrations-CSV-Export-Query** (MGT → email/points_balance/lifetime/vip_tier) — noch nicht gemacht.
- **Abo-Felder** mit [../subscriptions.md](../subscriptions.md)/S3 konsolidieren, bevor sie befüllt werden.
- **Regel-Audit** des Theme-Codes gegen `ENTWICKLERREGELN_LeanTheme.md` (geplant).

---

## Referenzen

- [docs/migration/metafields-schema.md](../migration/metafields-schema.md) — vollständiges Metafeld-Schema (44 Defs)
- [docs/migration/loyalty-matching-checklist.md](../migration/loyalty-matching-checklist.md) — Abgleich-Checkliste
- [docs/subscriptions.md](../subscriptions.md) — Subscription-Mapping (S3)
- [ENTWICKLERREGELN_LeanTheme.md](../../ENTWICKLERREGELN_LeanTheme.md) — Regelwerk / DoD
