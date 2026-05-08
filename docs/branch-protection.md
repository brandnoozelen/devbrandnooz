# Branch-Protection-Settings (Vorschlag)

Dieses Dokument beschreibt die empfohlenen Branch-Protection-Regeln für `main` und `client/brandnooz`. Die eigentliche Aktivierung erfolgt manuell in den Repo-Settings auf github.com (Settings → Branches → Add rule) durch eine Person mit Admin-Rechten auf `brandnoozelen/devbrandnooz`.

Grundlage: Entwicklungsregeln 41–47 (`Entwicklungsregeln.pdf`) und das Branching-Dokument (`docs/branching.md`).

## 1. Branch `main`

| Setting | Wert | Begründung |
| --- | --- | --- |
| Branch name pattern | `main` | exakter Name |
| Require a pull request before merging | **an** | kein direkter Push auf Theme-Core |
| Required approving reviews | **1** | Vier-Augen-Prinzip, ohne Review-Last zu produzieren |
| Dismiss stale pull request approvals when new commits are pushed | **an** | Reviews verlieren Gültigkeit bei Folge-Commits |
| Require review from Code Owners | aus (vorerst) | wird aktiviert, sobald `CODEOWNERS` gepflegt ist |
| Require status checks to pass before merging | **an** | erzwingt CI-Resultate |
| Require branches to be up to date before merging | **an** | verhindert veraltete Merges |
| Status checks (Required) | `eslint`, `theme-check` | siehe Pipeline; wird in S0-T03 verdrahtet |
| Require conversation resolution before merging | **an** | offene Review-Kommentare blockieren Merge |
| Require signed commits | aus (vorerst) | erst aktivieren, wenn alle Maintainer GPG/SSH-Signing eingerichtet haben |
| Require linear history | **an** | passt zu Squash-Merge-Strategie |
| Require deployments to succeed before merging | aus | keine Deploy-Gates auf Theme-Core |
| Lock branch | aus | normaler PR-Workflow soll möglich sein |
| Do not allow bypassing the above settings | **an** | gilt auch für Admins |
| Restrict who can push to matching branches | aus | Push ist ohnehin nur via PR möglich |
| Allow force pushes | **aus** | History bleibt unverändert |
| Allow deletions | **aus** | `main` darf nicht gelöscht werden |

## 2. Branch `client/brandnooz`

Identische Regeln wie `main` mit zwei Ausnahmen:

| Setting | Wert | Begründung |
| --- | --- | --- |
| Required approving reviews | **1** | gleicher Standard wie auf `main` |
| Require linear history | **an** | Squash-Merge bleibt der Default-Pfad |
| Status checks | `eslint`, `theme-check` | gleiche Checks wie auf `main` |
| Allow force pushes | **aus** | History bleibt nachvollziehbar |
| Allow deletions | **aus** | Hauptbranch des Brandnooz-Customizings |

Optional, sobald die Test-Suite umfangreicher wird:
- Status-Check `locale-audit` (prüft Regel 32: alle 6 Locales synchron)
- Status-Check `lighthouse-budget` (für Performance-Sprints, vorerst nicht blockierend)

## 3. Globale Repo-Settings (außerhalb der Branch-Protection)

- **Allowed merge buttons:** nur `Squash and merge`. `Merge commit` und `Rebase and merge` deaktivieren.
- **Automatically delete head branches:** aktivieren, damit Feature-Branches nach Merge automatisch entfernt werden.
- **Default branch:** `main` (Stand 2026-05-08 bereits korrekt).
- **CODEOWNERS:** Datei `.github/CODEOWNERS` wird gepflegt, sobald die Verantwortlichkeitsmatrix aus dem Konzept (Kap. 10.4) auf GitHub-User abgebildet ist.

## 4. Aktivierung — Schritt für Schritt

1. Auf github.com im Repo `brandnoozelen/devbrandnooz` → Settings → Branches → **Add branch ruleset** (oder „Add rule" im klassischen UI).
2. Branch name pattern `main` eintragen, oben stehende Settings übernehmen.
3. Speichern.
4. Schritt 2–3 für `client/brandnooz` wiederholen.
5. Settings → General → Pull Requests → nur `Allow squash merging` aktiviert lassen, `Automatically delete head branches` aktivieren.
6. Aktivierung im Sprint-Review festhalten (Akzeptanzkriterium für S0-T01: „Branch-Protection auf main aktiv").

## 5. Verweise

- Entwicklungsregeln 41–47 (`Entwicklungsregeln.pdf`)
- Branching-Strategie (`docs/branching.md`)
- PR-Template (`.github/PULL_REQUEST_TEMPLATE.md`)
- GitHub-Doku: <https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches>
