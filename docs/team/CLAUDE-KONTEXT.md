# Gemeinsamer Claude-Kontext (Theme-Repo)

Stand: 15.12.2026 · Pflege: per PR, sobald ein Rechner etwas lernt, das der andere wissen muss.

Dieses Dokument ersetzt das lokale Auto-Gedächtnis von Claude Code, das nicht zwischen Rechnern
geteilt wird. Verbindliche Regeln stehen in [CLAUDE.md](../../CLAUDE.md) und
[ENTWICKLERREGELN_LeanTheme.md](../../ENTWICKLERREGELN_LeanTheme.md); hier stehen Stand,
Entscheidungen und Fallstricke.

## Arbeitsweise

- Alle Antworten, Berichte und Dokumente **auf Deutsch**.
- Vor jeder Umsetzung: **Reuse-Check** im Theme (bestehende Sections/Snippets erweitern statt
  parallel bauen) und Blick in den Altshop (`brandnooz-portal`, Rails, nur lesen).
- Neue Sections/Snippets im selben Ticket **verdrahten** (Template, Group oder Layout). Kein
  „manueller Folge-Schritt".
- Status immer belegt prüfen (Admin-API, `gh pr list --state all`), nie aus Tabellen übernehmen.

## Projektstand

| Was | Stand |
| --- | --- |
| Szenario | **C (gestaffelt), beschlossen 11.12.2026** |
| Go-Live | Sa 30.01.2027: Shop, Produkte, Kunden, Einzelkäufe |
| Abnahme | 11.–22.01., Go/No-Go 22.01., Freeze 25.–29.01. |
| Phase 2 | eigene Abo-App (Repo `brandnooz-sub-app`) ersetzt Altplattform + Seal; Treue, Prime |
| Abo-Stichtag | 21.03.2027 (Gate 15.01., Fallback 21.04.), Probelauf 21.02. |
| Aufgaben | PPM-Tool, Space BR: Sprints S1–S8 = BR-2…BR-9, Aufgaben BR-10…BR-81 |
| Repo vs. Live | seit 11.12. ist `main` == Live-Theme (PR #115, #116 + gezielter Push) |
| Offene PRs | #72 Produkttest-Seite (wartet auf Survey-App SV1, muss neu auf main) |

Live-Daten 11.12.: 5.985 Produkte (5.391 aktiv, davon 5.155 im Onlineshop veröffentlicht),
431.998 Kunden, Bestellungen aus dem Altbestand noch nicht importiert (ca. 1,05 Mio.).

## Shop und Theme

- Store `brandnooz-de.myshopify.com` (Shopify Plus, passwortgeschützt bis Go-Live).
- Live-Theme **`brandnooz` #140343935051**. Der alte Dev-Store `devbrandnooz-bbcqxywm` ist
  eingefroren und wird nicht mehr genutzt ([docs/branching.md](../branching.md) beschreibt noch
  den alten Ablauf mit Shopify-GitHub-Integration; der gilt nicht mehr).
- Admin-API-Token: `~/.config/brandnooz/tokens.env`, Variable **`SHOPIFY_ADMIN_TOKEN_PLUS`**
  (= brandnooz-de, App `brandnooz-admin-cli`). Seit 15.12.2026 (BR-16) erneuert und mit 28 Rechten,
  inkl. Weiterleitungen, Versand, Markets, Sprachen und Veröffentlichen. Neue Rechte: Scopes in der
  App-Konfiguration ergänzen, per `shopify app deploy` ausrollen, danach neu autorisieren.
  Der Schlüssel des eingefrorenen Dev-Stores (`SHOPIFY_ADMIN_TOKEN`) wird nicht mehr genutzt.
- GitHub: nur über den `gh`-Login (`gh auth status`), keine eigenen Tokens in `tokens.env`.
- `onlineStoreUrl` ist bei passwortgeschütztem Shop immer `null` – **kein** Maß für Sichtbarkeit.
  Richtig: `productsCount(query:"status:active AND published_status:published")`.
- Figma: fileKey `rxNm3bpFWduVHsBjABGhUS` (Box-Cards Node 1:60, Farben Node 1:3501).
  Figma-Tokens ≠ aktuelle Theme-Farben.

## Live-Push (nur Rechner A)

1. Nur gemergte Stände von `main`, nur mit `--only <datei>`.
2. Vorher die betroffenen Dateien live ziehen und vergleichen:
   `shopify theme pull --theme 140343935051 --only <datei> --path <tmp>` + `diff`.
   Unterschiede, die nicht vom eigenen PR kommen, erst nach Git holen.
3. **Nie** ohne `--only` pushen: überschreibt `templates/*.json` und `config/settings_data.json`
   und löscht Editor-Einstellungen.
4. `templates/*.json`, `settings_data.json`, `*-group.json` werden im Editor gepflegt: Richtung ist
   Live → Git, nicht umgekehrt.
5. `.liquid` vor zugehörigem JSON pushen, sonst entfernt Shopify unbekannte Settings.
6. **Locales:** ein Push ersetzt die ganze Datei. Keys aus anderen offenen Branches gehen verloren.
   Vor einem Locale-Push konsolidieren. `theme push --only locales` meldet teils Erfolg, ohne neue
   Keys zu schreiben: zuverlässig per Admin-API `PUT /admin/api/2024-10/themes/<id>/assets.json`
   und danach per GET prüfen.
7. Nach dem Push erneut ziehen und vergleichen.

## Fallstricke bei theme-check und Shopify-Validierung

- Filter direkt im `{% render %}`-Argument (`| t`) bricht das Parsing → falsche
  UnusedAssign/OrphanedSnippet. Erst per `assign` in eine Variable legen.
- Neue `t:`-Keys müssen in **allen ~52 Locales** existieren (MatchingTranslations = error):
  die 6 gepflegten übersetzen, die übrigen mit `""` für die Struktur.
- `range`-Settings brauchen mindestens 3 Schritte. Lokal grün, Server lehnt ab.
- `text`/`textarea` mit `"default": ""` → 422 beim Push. Optionale Felder ohne `default`-Key.
- In `main-product` akzeptiert der Plus-Validator in Block-Schemas nur `t:`-Keys.
- Shopify setzt beim Speichern im Admin einen `/* … */`-Kopfkommentar in Locale-Dateien; die CI
  entfernt ihn vor dem Parsen.

## Bausteine im Theme

- Warenkorb-Button: `snippets/brandnooz-cart-button.liquid` + CSS ist die einzige Quelle,
  Settings `settings.bn_cart_*`. `product-form.js` braucht zwingend `.loading-overlay__spinner`.
- Header: `sections/brandnooz-header.liquid` mit Mega-Menü aus `snippets/brandnooz-mega-nav.liquid`.
- Produktseite: gemeinsame Info-Spalte `snippets/bn-product-*`, `assets/bn-product.css`,
  Umschalter `bn_pdp_layout`, Locale-Namespace `sections.bn-product`.
- Marken-Seiten: 2.186 Metaobjekte `brand`, Template `templates/metaobject.brand.json`.
- Abo-Auswahl: `snippets/selling-plans.liquid` nutzt nur die Shopify-Standard-API und wird von der
  Abo-App weiterverwendet. Seal ist raus.

## Entscheidungen

- Bewertungen: Okendo (App installiert). Treuepunkte (Noozie-Punkte): Okendo oder eigene Lösung,
  **offen** (E4/NP1, BR-46).
- Tracking: Matomo statt GA4. Kunden-Messaging über Klaviyo; Moin.ai entfällt.
- Wishlist: kein Eigenbau, kommt später mit Customer-Account-Extension.
- Matrixify ist seit 29.05.2026 raus.
- Storefront-KI-Agent erst nach dem Go-Live.

## Repos

| Repo | Rolle | Schreiben |
| --- | --- | --- |
| `brandnoozelen/devbrandnooz` | Theme (dieses Repo), alter Name `brandnoozweb` | ja, per PR |
| `brandnoozelen/brandnooz-sub-app` | Abo-App (Phase 2) | ja |
| `brandnooz-portal` | Altshop (Rails + HAML) | **nein, nur lesen** |

## Shell

- zsh splittet `$var` ohne Anführungszeichen nicht in Wörter: `git diff -- $files` liefert dann
  stillschweigend nichts. `${(f)files}` verwenden oder PR-Status über `gh pr list --state all` prüfen.
