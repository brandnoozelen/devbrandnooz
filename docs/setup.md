# Lokales Dev-Setup

Schritt-für-Schritt-Anleitung, um `brandnoozelen/devbrandnooz` lokal lauffähig zu machen und gegen den Shopify-Plus-Store `brandnooz-de.myshopify.com` zu entwickeln. Funktioniert auf **macOS**, **Linux** und **Windows**.

> Der historische Dev-Store `devbrandnooz-bbcqxywm.myshopify.com` (45 Tickets durch BR-Refresh) wurde am 2026-05-26 als Sandbox eingefroren. Aktive Theme-Arbeit läuft seitdem ausschließlich gegen den Plus-Store.

> Faustregel: Wer bei Schritt 8 (`shopify theme dev`) einen Preview-Link im Browser sieht, ist fertig.

## 1. Voraussetzungen

Folgende Tools werden in passender Version benötigt. Eine Zeile pro Tool, getrennt nach Plattform.

| Tool | Version | macOS | Linux (Debian/Ubuntu) | Windows |
| --- | --- | --- | --- | --- |
| Git | ≥ 2.40 | `brew install git` | `sudo apt install git` | <https://git-scm.com/download/win> |
| GitHub CLI (`gh`) | ≥ 2.40 | `brew install gh` | `sudo apt install gh` (siehe <https://cli.github.com/>) | `winget install --id GitHub.cli` |
| Node.js | 20 LTS | `brew install node@20` | NodeSource-Repo, siehe <https://nodejs.org/> | `winget install OpenJS.NodeJS.LTS` |
| Shopify CLI | ≥ 3.66 | `npm install -g @shopify/cli @shopify/theme` | (gleicher Befehl) | (gleicher Befehl) |
| Ruby | ≥ 3.0 | `brew install ruby` | `sudo apt install ruby-full` | (siehe Hinweis 2) |

**Hinweise zur Plattform:**

1. Auf Windows wird **PowerShell 7+** oder **Git Bash** dringend empfohlen. Reines `cmd.exe` verschluckt einige Shopify-CLI-Outputs.
2. Ruby wird von einigen älteren Shopify-CLI-Plugins benötigt, ist für `shopify theme dev`/`push`/`check` aber nicht zwingend. Wer Ruby vermeiden will, kann es vorerst weglassen und nur installieren, falls ein Befehl meckert.
3. Auf Linux/WSL die Shopify CLI nicht via `apt` ziehen — nur über `npm` ist sie aktuell.

## 2. GitHub-Zugang einrichten

Beide Brandnooz-GitHub-Accounts liegen im macOS-Keychain (`brandnoozelen` aktiv, `kashyap-Brandnooz` als Zweit-Account für den Live-Shop). Status prüfen:

```bash
gh auth status
gh auth setup-git
```

Falls `gh` zum ersten Mal eingerichtet wird:

```bash
gh auth login --hostname github.com --git-protocol https --web
```

Damit Push/Pull ohne weiteres Token-Handling funktionieren.

## 3. Repo klonen

```bash
cd ~/Desktop                         # macOS/Linux
# oder: cd %USERPROFILE%\Desktop     (Windows cmd)
# oder: cd $HOME/Desktop             (Windows PowerShell)

gh repo clone brandnoozelen/devbrandnooz
cd devbrandnooz
```

`main` ist der Arbeitszweig — Feature-Branches werden von hier abgezweigt (siehe [`docs/branching.md`](branching.md)). Theme-Push erfolgt **manuell via Shopify CLI** (siehe Abschnitt 7) — es gibt **keine** automatische Shopify-GitHub-Integration mehr. Hintergrund: am 2026-05-15 hat ein GitHub-synced Theme-Draft destruktive Bot-Commits gegen `main` gepusht (u.a. `config/settings_schema.json` von 1777 auf 0 Zeilen reduziert). Seitdem ist Git die Source-of-Truth, der CLI-Push erfolgt parallel zum Merge.

## 4. Live-Shop als Read-Only-Quelle (optional, empfohlen)

Damit Funktionen aus dem laufenden System verglichen / übernommen werden können (Pre-Sprint-Check, siehe [`docs/branching.md`](branching.md) Kap. 1):

```bash
gh auth switch --user kashyap-Brandnooz
gh repo clone kashyap-Brandnooz/brandnooz-portal ~/Desktop/brandnooz-portal-readonly
cd ~/Desktop/brandnooz-portal-readonly
git remote set-url --push origin DISABLED_READ_ONLY_DO_NOT_PUSH
gh auth switch --user brandnoozelen
```

> ⚠️ Auf `kashyap-Brandnooz/brandnooz-portal` wird **niemals** gepusht — das ist der laufende Live-Shop. Die deaktivierte Push-URL ist die mechanische Absicherung.

## 5. NPM-Dependencies installieren

```bash
cd ~/Desktop/devbrandnooz
npm install
```

Das installiert ESLint und alles, was in `package.json` als `devDependencies` steht. Die Shopify CLI bleibt global, weil sie nicht theme-spezifisch ist.

## 6. ENV-Variablen anlegen

```bash
cp .env.example .env                  # macOS/Linux
copy .env.example .env                # Windows cmd
Copy-Item .env.example .env           # Windows PowerShell
```

Anschließend `.env` öffnen und befüllen. Pflicht ist nur `SHOPIFY_FLAG_STORE`. Tokens werden dort **nicht** abgelegt — sie kommen entweder aus dem `gh`-Keyring (Git-Operationen) oder aus dem OAuth-Flow der Shopify CLI.

`.env` ist in `.gitignore` und darf das Repo nie verlassen.

## 7. Verfügbare npm-Scripts

| Script | Aufruf | Wirkung |
| --- | --- | --- |
| Dev-Server | `npm run theme:dev` | Hot-Reload-Preview gegen Development-Theme |
| Push | `npm run theme:push` | Aktuellen Stand ins Development-Theme schieben |
| Theme-Check | `npm run theme:check` | Static Analysis (Liquid/JSON/CSS) — Regel 42 |
| Lint | `npm run lint` | ESLint über `assets/**/*.js` — Regel 41 |

## 8. Erster Lauf

```bash
npm run theme:dev
```

Beim ersten Aufruf öffnet sich der Browser, dort den Brandnooz-Shopify-Account autorisieren. Anschließend gibt die CLI zwei Links aus:

- **Preview-Link** (`https://brandnooz-de.myshopify.com/?preview_theme_id=…`)
- **Editor-Link** (`https://brandnooz-de.myshopify.com/admin/themes/…/editor`)

Solange `npm run theme:dev` läuft, werden lokale Änderungen automatisch ins Development-Theme synchronisiert. Beenden mit `Ctrl + C`.

## 9. Vor jedem Commit

Bis die Pre-Commit-Hooks aus **S0-T03** verdrahtet sind, manuell laufen lassen:

```bash
npm run lint
npm run theme:check
git diff --stat
```

Erst danach `git add` + `git commit`. Pull Request gegen `main` öffnen — das PR-Template lädt automatisch und enthält die Definition-of-Done-Checkliste (Regeln 22–47).

## 10. VS-Code-Empfehlungen

| Extension | Zweck |
| --- | --- |
| `Shopify.theme-check-vscode` | Theme-Check direkt im Editor (Regel 42) |
| `Shopify.shopify-liquid` | Liquid-Highlighting + Snippets |
| `dbaeumer.vscode-eslint` | ESLint-Integration (Regel 41) |
| `streetsidesoftware.code-spell-checker` | Tippfehler-Check (für Locale-Strings nützlich) |

Empfohlene Workspace-Settings (`.vscode/settings.json` — kommt in einem späteren Sprint):

```jsonc
{
  "editor.formatOnSave": true,
  "[liquid]": { "editor.defaultFormatter": "Shopify.shopify-liquid" },
  "[javascript]": { "editor.defaultFormatter": "dbaeumer.vscode-eslint" }
}
```

---

## FAQ — häufige Probleme und Lösungen

### A. Authentifizierung & Tokens

**`shopify theme dev` öffnet keinen Browser / hängt im Login.**
Auf einem System ohne grafische Oberfläche (z. B. Remote-Server oder WSL ohne X-Server) funktioniert der OAuth-Flow nicht. Lösung: lokal arbeiten, oder `SHOPIFY_CLI_THEME_TOKEN` aus einem Theme-Access-Token setzen.

**`git push` schlägt mit `403 Write access to repository not granted` fehl.**
Der GitHub-Token hat keine Schreibrechte. Auf <https://github.com/settings/personal-access-tokens> den passenden Fine-Grained PAT öffnen und unter **Repository permissions → Contents** auf **Read and write** stellen. Der Token-Wert ändert sich dabei nicht.

**`gh` zeigt den falschen Account beim Push.**
```bash
gh auth switch --user brandnoozelen
gh auth status   # bestätigt aktiven Account
```

**Cached GitHub-Credentials im macOS Keychain stören.**
```bash
security delete-internet-password -s github.com
```
Anschließend `git push` erneut — `gh` liefert frische Credentials.

### B. Shopify CLI

**`shopify theme dev` fragt jedes Mal nach dem Store.**
`SHOPIFY_FLAG_STORE` in `.env` setzen oder dauerhaft in der Shell-Config (`~/.zshrc`, `~/.bashrc`, `$PROFILE` in PowerShell) exportieren.

**`shopify theme check` zeigt Errors aus Dawn-Kerncode.**
Kein Quick-Fix. Issue im PR vermerken; Dawn-Update wird in einem eigenen Sprint geplant.

**Hot-Reload aktualisiert das Browserfenster nicht.**
- Browser-Cache aushebeln (Hard-Reload mit `Cmd/Ctrl + Shift + R`)
- Sicherstellen, dass kein Adblocker den `_shopify-events`-Stream blockiert
- Bei JSON-Locale-Files muss `theme:dev` neu gestartet werden — die werden teilweise nicht hot-replaced

**`Failed to push: theme files have changed`.**
Auf der Storefront wurde am Theme via Theme-Editor weitergebaut. Erst `shopify theme pull --development` ziehen, lokal mergen, dann erneut pushen.

### C. Node, NPM, Globs

**`npm install` schlägt mit `EACCES` (Linux) fehl.**
Niemals mit `sudo` lösen. Stattdessen `nvm` oder die Node-Distribution auf den eigenen User umziehen lassen. Anleitung: <https://github.com/nvm-sh/nvm>.

**`npm run lint` findet keine Dateien (Windows).**
Globs werden auf Windows von `cmd` nicht expandiert. Da das Glob in `package.json` in Anführungszeichen steht (`"assets/**/*.js"`), löst ESLint es selbst auf — das funktioniert auch unter Windows. Wenn nicht: PowerShell oder Git Bash verwenden statt `cmd.exe`.

**Locale-Audit failt (Regel 32).**
Es fehlen Keys in mindestens einer der 6 Locale-Dateien. Vor dem Commit alle Locales auf Vollständigkeit prüfen — leere Strings (`""`) für noch nicht übersetzte Werte sind erlaubt, fehlende Keys nicht.

### D. Plattform-spezifisches

**macOS: `gatekeeper` blockiert die Shopify CLI.**
```bash
sudo xattr -d com.apple.quarantine $(which shopify)
```

**Linux/WSL: Browser-OAuth findet localhost nicht.**
WSL2 → `wsl --update`. Bei klassischem WSL1 ist nur Token-basiertes Login zuverlässig.

**Windows: `npm run theme:dev` öffnet den Edge-Browser, gewünscht ist Chrome.**
Default-Browser in den Windows-Einstellungen umstellen — die Shopify CLI nutzt den OS-Default.

---

## 11. Verweise

- [Branching-Strategie](branching.md)
- [Branch-Protection-Settings](branch-protection.md)
- [PR-Template](../.github/PULL_REQUEST_TEMPLATE.md)
- Entwicklungsregeln 22–47 (`Entwicklungsregeln.pdf`)
- Shopify CLI Doku: <https://shopify.dev/docs/themes/tools/cli>
- Shopify Theme Check: <https://shopify.dev/docs/themes/tools/theme-check>
- ESLint: <https://eslint.org/docs/latest/use/getting-started>
