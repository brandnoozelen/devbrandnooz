# Branch-Strategie

Dieses Dokument legt den verbindlichen Git-Workflow für das `devbrandnooz`-Repo fest. Grundlage sind die Entwicklungsregeln 45–47 (siehe `Entwicklungsregeln.pdf`) und das Relaunch-Konzept v0.1.

> **Stand 2026-12-16:** Regel 45/46 ist bis nach dem Go-Live bewusst ausgesetzt, siehe [ADR-008](decisions/ADR-008-abweichung-regel-45-46.md). `client/brandnooz` wird nicht mehr benutzt.
>
> **Aktueller Ablauf (ersetzt die Abschnitte 1, 2 und 6 dort, wo sie abweichen):**
> - Branch-Namen tragen die PPM-Nummer: `feature/br-<nr>-<kurz>` (Shop, Space BR). Für die Abo-App gilt deren eigenes Repo (Space BSAS).
> - Live-Theme ist brandnooz-de, Theme #140343935051. Nur Rechner A pusht live, immer mit `--only` (siehe [`team/CLAUDE-KONTEXT.md`](team/CLAUDE-KONTEXT.md) und [`team/ARBEITSTEILUNG.md`](team/ARBEITSTEILUNG.md)). Der frühere Dev-Store `devbrandnooz-bbcqxywm` und dessen GitHub-Sync sind eingefroren.
> - Branch-Protection für `main` ist **nicht aktiv** (Stand 2026-12-16). [`branch-protection.md`](branch-protection.md) ist ein Vorschlag.

> **Hinweis (2026-05-09):** Die Strategie wurde nach dem Theme-Reset auf Standard-Dawn vereinfacht. Vorher gab es einen separaten `client/brandnooz`-Branch als „Customizing-Layer". Da das Theme jetzt direkt auf Brandnooz zugeschnitten gebaut wird (kein wiederverwendbarer Theme-Core), ist `main` der einzige produktive Branch.

## 1. Branch-Typen

| Branch | Zweck | Schreibrecht |
| --- | --- | --- |
| `main` | Produktiver Theme-Stand. Mit der Shopify-Dev-Instanz `devbrandnooz-bbcqxywm` über die Shopify-GitHub-Integration verbunden — jeder Push zieht automatisch in das verbundene Theme. | Nur via Pull Request, mind. 1 Review, Status-Checks grün. |
| `feature/<sprint>-<ticket>-<kurz>` | Arbeits-Branch für ein einzelnes Sprint-Ticket. Lebt nur bis zum Merge. | Direkter Push erlaubt, Owner ist die Ticket-Verantwortliche. |
| `hotfix/<kurz>` | Hotfix außerhalb eines Sprints. Gleicher Workflow wie Feature-Branches. | Direkter Push erlaubt. |

## 2. Workflow

```
feature/s5-t01-pdp-template ──► main
        (Squash-Merge)
```

1. Neues Sprint-Ticket → `feature/<sprint>-<ticket>-<kurz>` von `main` abzweigen. Beispiel: `feature/s5-t01-pdp-template`.
2. Implementieren, lokal testen (`shopify theme check`, ESLint, manuelle A11y-Prüfung). Commit-Messages auf Deutsch oder Englisch — innerhalb eines Branches konsistent.
3. Pull Request gegen `main` öffnen. Das PR-Template (`.github/PULL_REQUEST_TEMPLATE.md`) lädt automatisch und enthält die Definition-of-Done-Checkliste (Regeln 22–47).
4. Review durch eine zweite Person, Korrekturen direkt im Feature-Branch.
5. Merge per **Squash-Merge** in `main`. Feature-Branch danach löschen (Repo-Setting „Automatically delete head branches" macht das automatisch).
6. **Shopify-GitHub-Integration sync't den Theme-Stand auf das verbundene Theme** (`devbrandnooz-bbcqxywm` Store, Theme `185906364735`) binnen ~1 Minute nach dem Merge. Kein manueller Theme-Push nötig.

## 3. Naming-Konvention für Feature-Branches

Schema: `feature/<sprint-id>-<ticket-id>-<kurzbeschreibung>`

- `<sprint-id>`: Kleinbuchstabe `s` + Sprint-Nummer, z. B. `s0`, `s5`, `s12`.
- `<ticket-id>`: Ticket-ID aus dem Sprint-Plan, z. B. `t01`, `t04`.
- `<kurzbeschreibung>`: Maximal 4 Wörter, Bindestrich-getrennt, Kleinbuchstaben.

Beispiele:
- `feature/s0-t05-design-tokens`
- `feature/s4-t01-mega-menu`
- `feature/s8-t07-cool-box-vorauskauf`

Hotfixes: `hotfix/<kurz>` (z. B. `hotfix/cart-counter`).

Doku-/Cleanup-Branches ohne Ticket-Bezug: `feature/<kurz>` ist erlaubt (z. B. `feature/cleanup-after-theme-reset`).

## 4. Merge-Strategie

- **Squash-Merge** ist der einzig erlaubte Merge-Typ. Eine Commit-Nachricht pro Ticket im Ziel-Branch.
- Repo-Setting (Settings → Pull Requests): nur „Allow squash merging" aktiviert, „Allow merge commits" und „Allow rebase merging" deaktiviert. Plus „Automatically delete head branches" aktiviert.
- Squash-Commit-Message: `<sprint>-<ticket>: <Kurzfassung>` plus Body mit Akzeptanzkriterien-Verweis und ggf. Co-Author.

## 5. Tags und Releases

- Pro Cutover-Kandidat wird auf `main` ein Tag `release/<sprint>-rc<n>` gesetzt (z. B. `release/s11-rc1` für den ersten UAT-Stand).
- Nach erfolgreichem Cutover Tag `release/live-<datum>` (z. B. `release/live-20260722`).
- Tags nie nachträglich verschieben.

## 6. Schutz und Pflege

- Branch-Protection-Regeln für `main` siehe [`branch-protection.md`](branch-protection.md).
- Stale Feature-Branches (älter als 14 Tage ohne Aktivität) werden im Sprint-Review aufgeräumt.
- Niemals `--force` oder `--force-with-lease` auf `main`. Auf Feature-Branches nur, solange noch kein Review läuft.

## 7. Verweise

- Entwicklungsregeln 45–47 (`Entwicklungsregeln.pdf`)
- PR-Template (`.github/PULL_REQUEST_TEMPLATE.md`)
- Branch-Protection-Settings (`docs/branch-protection.md`)
- Lokales Dev-Setup (`docs/setup.md`)
