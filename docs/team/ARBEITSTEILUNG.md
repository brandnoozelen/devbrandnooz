# Arbeitsteilung: zwei Rechner, zwei Claude-Code-Accounts

Stand: 11.12.2026 · gilt bis zum Abo-Stichtag (21.03.2027)

Ab sofort arbeiten zwei Rechner mit je einem Claude-Code-Account gleichzeitig am Relaunch.
Damit sie sich nicht gegenseitig Arbeit überschreiben, hat jeder Rechner **eine eigene Spur**
(eigenes Repo bzw. eigene Dateien) und es gibt **genau einen Rechner, der live pusht**.

Aufgaben und Zuständigkeiten stehen im PPM-Tool, Space **BR** (https://ppm.brandnooz.de/brandnooz/p/BR).
Dieses Dokument regelt nur, *wo* und *wie* parallel gearbeitet wird.

## 1. Die zwei Spuren

| | Rechner A – Theme & Go-Live | Rechner B – Abo-App |
| --- | --- | --- |
| Repo | `brandnoozelen/devbrandnooz` (dieses Repo) | `brandnoozelen/brandnooz-sub-app` |
| Ziel | Go-Live Sa 30.01.2027 | Abo-Stichtag 21.03.2027 (Gate 15.01., Fallback 21.04.) |
| Shopify | Live-Theme #140343935051 (einziger Live-Pusher) + eigenes Dev-Theme | Shopify-App `shopify-abo`, Dev-Store, `shopify app dev` (nur B) |
| Hauptdateien | `sections/`, `snippets/`, `assets/`, `layout/`, `templates/`, `config/`, `locales/` | `apps/shopify-abo`, `packages/abo-core`, `packages/db`, Theme-App-Extension der App |
| GitHub-Label | `Rechner A` | `Rechner B` |

### Tickets je Spur (PPM, Stand 11.12.)

**Rechner A – Theme & Go-Live**

| PPM | Plan-Nr. | Aufgabe | Fällig |
| --- | --- | --- | --- |
| BR-16 | 6 | Zugangsschlüssel erneuern (GitHub, Shopify-Admin) | 15.12. |
| BR-17 | 7 | Neue Kundenkonten einrichten | 18.12. |
| BR-18 | 5 | Markets/Sprachen DE + EN | 18.12. |
| BR-25 | 40 | Blog-Artikel übernehmen | 18.12. |
| BR-41 | GH3 | Regel 45/46 klären | 18.12. |
| BR-30 | 59–63 | E-Mail, Cookie-Banner, Tracking | 08.01. |
| BR-38 | PS1 | Produktseiten, Varianten, Edition/Offer | 15.01. |
| BR-54 | 69 | Barrierefreiheit + Ladezeiten | 15.01. |
| BR-37 | TH1 | Komponenten nach Figma, Feinschliff | 22.01. |
| BR-55 | N7 | Fehlerbehebung aus der Abnahme | 22.01. |
| BR-64 | 74 | 48 h Bereitschaft nach Go-Live | 01.02. |
| BR-66 | N9 | Stabilisierung nach Go-Live | 12.02. |

**Rechner B – Abo-App**

| PPM | Plan-Nr. | Aufgabe | Fällig |
| --- | --- | --- | --- |
| BR-50 | AB4 | Grundgerüst (= Abo-App-Sprint A4 ff.) | 22.01. |
| BR-51 | GH4 | Seal-Bezüge im Theme zurückbauen (Ausnahme: im Theme-Repo, siehe 3.4) | 08.01. |
| BR-61 | AB5 | Kundenportal + Admin | 05.02. |
| BR-65 | AB6 | Abrechnungslauf am 21. | 19.02. |
| BR-69 | AB7 | Migrationswerkzeug Bestandsabos | 19.02. |
| BR-71 / 72 / 73 | AB8–AB10 | Kohorten-Umzug, Probelauf 21.02. | 12.03. |
| BR-77 | 30b | Cool-Box/Welpenschutz in der Abo-App | 12.03. |
| BR-80 / 81 | AB11, 46/47 | GoCardless-Vorlauf, Stichtag 21.03. | 21.03. |

Nicht-Code-Aufgaben (Shopify-Antrag BR-34, Fragen an Shopify BR-35, Abstimmungen) hängen an Personen,
nicht an einem Rechner.

## 2. Spielregeln

1. **Vor dem Start ein Ticket beanspruchen.** Im PPM-Ticket Status „In Arbeit" setzen und
   als Kommentar „Rechner A" oder „Rechner B" eintragen. Ein Ticket gehört immer nur einem Rechner.
2. **Immer frisch von `main` abzweigen.** `git fetch && git switch -c <branch> origin/main`.
   Vor jedem PR `git rebase origin/main`.
3. **Branch-Name mit PPM-Nummer:** `feature/br-37-figma-komponenten`, `fix/br-55-warenkorb-zaehler`.
4. **Kleine PRs, schnell mergen.** Ein PR pro Ticket bzw. Teilschritt, höchstens 1–2 Tage offen.
   Je länger ein Branch lebt, desto sicherer gibt es Konflikte.
5. **PR immer mit Label** `Rechner A` oder `Rechner B`. `gh pr list` zeigt dann sofort, wer woran arbeitet.
6. **Gegenseitig reviewen.** PRs der anderen Spur werden vom anderen Rechner kurz gegengelesen
   (Regel 47: Review durch zweite Person). Merge erst, wenn die CI grün ist.
7. **Nach jedem Merge:** im PPM-Ticket den PR verlinken und den Status anpassen.

## 3. Konfliktzonen im Theme-Repo

### 3.1 Nur Rechner A pusht live

Ins Live-Theme #140343935051 pusht **ausschließlich Rechner A**, und nur gemergte Stände von `main`:

```bash
shopify theme push --store brandnooz-de.myshopify.com --theme 140343935051 --allow-live \
  --only <datei> [--only <datei> …]
```

Niemals ohne `--only` (überschreibt Editor-Einstellungen in `templates/*.json` und
`config/settings_data.json`). Vor dem Push die betroffenen Dateien live ziehen und vergleichen
(siehe [CLAUDE-KONTEXT.md](CLAUDE-KONTEXT.md), Abschnitt Live-Push).

### 3.2 Dateien mit Einzelbesitz (nur Rechner A)

Diese Dateien werden auch im Shopify-Editor geändert oder sind bei parallelen Änderungen besonders
konfliktanfällig. Nur Rechner A ändert sie; braucht B etwas darin, kommt das als Notiz in den PR
oder ins PPM-Ticket, und A übernimmt es.

- `locales/*.json` und `locales/*.schema.json` (Live-Push ersetzt die ganze Datei)
- `config/settings_data.json`, `config/settings_schema.json`
- `templates/*.json`, `sections/*-group.json`
- `layout/theme.liquid`

### 3.3 Dev-Themes

Jeder Rechner nutzt `shopify theme dev` mit seinem eigenen Entwicklungs-Theme.
Nie das Dev-Theme des anderen Rechners oder ein unveröffentlichtes Team-Theme überschreiben.

### 3.4 Ausnahme GH4 (BR-51)

Rechner B baut die Seal-Bezüge im Theme zurück (`docs/subscriptions.md`, Seal-Hinweise) und hält
`snippets/selling-plans.liquid` für den App-Block der Abo-App bereit. Das passiert in einem kleinen
PR mit Label `Rechner B`; A reviewt und pusht danach live.

## 4. Wissen teilen (Claude-Gedächtnis)

Das Auto-Gedächtnis von Claude Code liegt nur lokal auf dem jeweiligen Rechner und wird nicht
geteilt. Gemeinsames Wissen steht deshalb im Repo:

- Theme: [docs/team/CLAUDE-KONTEXT.md](CLAUDE-KONTEXT.md) (Gotchas, Stand, Entscheidungen)
- Abo-App: `docs/CLAUDE-KONTEXT.md` im Repo `brandnooz-sub-app`

Neue Erkenntnisse, die der andere Rechner wissen muss (ein Fallstrick, eine Entscheidung),
kommen per PR in diese Datei, nicht nur ins lokale Gedächtnis.

## 5. Abstimmung

- **Täglich, 5 Minuten:** `gh pr list` in beiden Repos ansehen und im PPM-Board prüfen, ob sich
  Spuren berühren. Größere Änderungen an gemeinsamen Teilen kurz vorher ansagen.
- **Berührungspunkt Abo-App ↔ Theme:** Theme-App-Block der Abo-App (auf der Produktseite) und
  Kundenportal-Link im Konto. Änderungen daran spricht B mit A ab.
- **Termine mit beiden Spuren:** Gate Abo-App 15.01. (BR-56), Go/No-Go 22.01. (BR-60),
  Go-Live 30.01. (BR-63), Probelauf 21.02. (BR-72), Stichtag 21.03. (BR-81).
