# Branch-Strategie

Dieses Dokument legt den verbindlichen Git-Workflow für das `devbrandnooz`-Repo fest. Grundlage sind die Entwicklungsregeln 45–47 (siehe `Entwicklungsregeln.pdf`) und das Relaunch-Konzept v0.1, Kapitel 3.4 und 6.2.

## 1. Branch-Typen

| Branch | Zweck | Schreibrecht |
| --- | --- | --- |
| `main` | Sauberer Theme-Core auf Dawn-Basis. Kein client-spezifischer Code, keine Brandnooz-Daten, kein Theme-Branding. Soll jederzeit als unverschmutzte Theme-Vorlage dienen. | Nur via Pull Request, mind. 1 Review, Status-Checks grün. |
| `client/brandnooz` | Brandnooz-spezifische Customizings: Theme-Branding, brandnooz-Sections, Apps-Snippets, projektbezogene Locales-Anteile. | Nur via Pull Request, mind. 1 Review, Status-Checks grün. |
| `feature/<sprint>-<ticket>-<kurz>` | Arbeits-Branch für ein einzelnes Sprint-Ticket. Lebt nur bis zum Merge. | Direkter Push erlaubt, der Owner ist der Ticket-Verantwortliche. |

## 2. Workflow

```
feature/s0-t01-branching ──► client/brandnooz ──► main
        (Squash-Merge)        (Squash-Merge,       (nur wenn der Code
                               Default-Pfad)        Theme-Core-tauglich ist)
```

1. Neues Sprint-Ticket → `feature/<sprint>-<ticket>-<kurz>` von `client/brandnooz` abzweigen. Beispiel: `feature/s0-t01-branching`.
2. Implementieren, lokal testen (`shopify theme check`, ESLint, manuelle A11y-Prüfung), Commit-Messages auf Deutsch oder Englisch — innerhalb eines Branches konsistent.
3. Pull Request gegen `client/brandnooz` öffnen. Das PR-Template (`.github/PULL_REQUEST_TEMPLATE.md`) wird automatisch geladen. DoD-Checkliste vollständig durchgehen.
4. Review durch eine zweite Person, Korrekturen direkt im Feature-Branch.
5. Merge per **Squash-Merge** in `client/brandnooz`. Feature-Branch danach löschen.
6. Nur Code, der vollständig client-neutral und auf jedem Brandnooz-Theme nutzbar ist, wird in einem separaten PR von `client/brandnooz` nach `main` gehoben (z. B. neue shared Utilities, generelle A11y-Verbesserungen).

## 3. Was darf wohin?

### `main` (Theme-Core)
- Standard-Dawn plus generische Utilities (`focus-trap.js`, `color-utils.js`, `toast.js`)
- Architektur-Doku (`/docs/branching.md`, `/docs/setup.md`, `/docs/branch-protection.md`)
- PR-Template, ESLint-Config, theme-check-Config, CI-Workflows
- Locale-Skelette ohne brandnooz-spezifische Texte
- Theme-Settings ohne brandnooz-Werte
- **Nicht** auf `main`: Brandnooz-Logo, Brand-Farben in `settings_data.json`, Sections mit „brandnooz"-Branding, alle Konzept-/Sprint-Planungs-Dokumente.

### `client/brandnooz`
- Brandnooz-spezifische Sections (`section-brandnooz-hero.liquid` o. ä.)
- Theme-Settings mit Brand-Farben, Typografie, Logos
- Alle Locale-Strings mit Brandnooz-Inhalt
- App-Snippets (Seal, Loyalty Lion, Klaviyo, Judge.me, Freshdesk, Moin.ai, …)
- Brandnooz-spezifische Templates und Metafield-Schemas

## 4. Naming-Konvention für Feature-Branches

Schema: `feature/<sprint-id>-<ticket-id>-<kurzbeschreibung>`

- `<sprint-id>`: Kleinbuchstabe `s` + Sprint-Nummer, z. B. `s0`, `s5`, `s12`.
- `<ticket-id>`: Ticket-ID aus dem Sprint-Plan, z. B. `t01`, `t04`.
- `<kurzbeschreibung>`: Maximal 4 Wörter, Bindestrich-getrennt, Kleinbuchstaben.

Beispiele:
- `feature/s0-t01-branching`
- `feature/s4-t01-mega-menu`
- `feature/s8-t07-cool-box-vorauskauf`

Hotfixes außerhalb eines Sprints: `hotfix/<kurz>` (gleicher Workflow, Ziel ist `client/brandnooz`).

## 5. Merge-Strategie

- **Squash-Merge** ist der Default für alle Merges nach `client/brandnooz` und `main`. Eine Commit-Nachricht pro Ticket im Ziel-Branch.
- Squash-Commit-Message: `<sprint>-<ticket>: <Kurzfassung>` plus Body mit Akzeptanzkriterien-Verweis und ggf. Co-Author.
- Rebase- oder Merge-Commits werden nicht verwendet, um die History flach und ticket-zentriert zu halten.

## 6. Tags und Releases

- Pro Cutover-Kandidat wird auf `client/brandnooz` ein Tag `release/<sprint>-rc<n>` gesetzt (z. B. `release/s11-rc1` für den ersten UAT-Stand).
- Nach erfolgreichem Cutover Tag `release/live-<datum>` (z. B. `release/live-20260722`).
- Tags nie nachträglich verschieben.

## 7. Schutz und Pflege

- Branch-Protection-Regeln für `main` und `client/brandnooz` siehe `branch-protection.md`.
- Stale Feature-Branches (älter als 14 Tage ohne Aktivität) werden im Sprint-Review aufgeräumt.
- Niemals `--force` oder `--force-with-lease` auf `main` oder `client/brandnooz`. Auf Feature-Branches nur, solange noch kein Review läuft.

## 8. Verweise

- Entwicklungsregeln 45–47 (`Entwicklungsregeln.pdf`)
- Relaunch-Konzept v0.1, Kap. 3.4 + 6.2 (`brandnooz_relaunch_konzept.docx`)
- PR-Template (`.github/PULL_REQUEST_TEMPLATE.md`)
- Branch-Protection-Settings (`docs/branch-protection.md`)
- Lokales Dev-Setup (`docs/setup.md`)
