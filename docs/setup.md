# Lokales Dev-Setup

Dieses Dokument beschreibt das lokale Setup für die Theme-Entwicklung an `brandnoozelen/devbrandnooz`. Ziel: aus einem frischen macOS- oder Linux-System heraus innerhalb von ca. 30 Minuten lauffähiges `shopify theme dev` gegen die Dev-Instanz `brandnooze.net`.

## 1. Voraussetzungen

| Tool | Version | Zweck |
| --- | --- | --- |
| Git | ≥ 2.40 | Versionskontrolle |
| GitHub CLI (`gh`) | ≥ 2.40 | Authentifizierung gegen GitHub, einfacher Repo-Zugriff |
| Node.js | ≥ 20 LTS | Voraussetzung für Shopify CLI und ESLint |
| npm oder pnpm | aktuell | Paket-Installer |
| Shopify CLI | aktuell (≥ 3.66) | `shopify theme dev`, `push`, `pull`, `check` |
| Ruby | ≥ 3.0 | indirekt für ältere Shopify-CLI-Plugins |

Installation auf macOS via Homebrew:

```bash
brew install git gh node ruby
npm install -g @shopify/cli @shopify/theme
```

Installation auf Linux (Debian/Ubuntu): siehe Shopify-Doku unter <https://shopify.dev/docs/themes/tools/cli/install>.

## 2. GitHub-Zugang

Beide Brandnooz-GitHub-Accounts sind über `gh` im macOS-Keychain hinterlegt (`brandnoozelen` aktiv, `kashyap-Brandnooz` als zweiter Account für Read-Only-Zugriff auf den Live-Shop).

```bash
gh auth status                 # zeigt beide Accounts
gh auth setup-git              # Konfiguriert git als Credential-Helper
```

Falls `gh` zum ersten Mal eingerichtet wird:

```bash
gh auth login --hostname github.com --git-protocol https --web
```

Nach der Authentifizierung ist Push gegen `brandnoozelen/devbrandnooz` ohne weiteres Token-Handling möglich.

## 3. Repo klonen

```bash
cd ~/Desktop
gh repo clone brandnoozelen/devbrandnooz
cd devbrandnooz
git checkout client/brandnooz   # Default-Arbeitszweig (Branch wird in S0-T01 angelegt)
```

Optional zum Quervergleich der Live-Shop-Logik (read-only):

```bash
gh auth switch --user kashyap-Brandnooz
gh repo clone kashyap-Brandnooz/brandnooz-portal ~/Desktop/brandnooz-portal-readonly
cd ~/Desktop/brandnooz-portal-readonly
git remote set-url --push origin DISABLED_READ_ONLY_DO_NOT_PUSH
gh auth switch --user brandnoozelen
```

> ⚠️ Auf `kashyap-Brandnooz/brandnooz-portal` darf **niemals** gepusht werden — das ist der laufende Live-Shop. Die deaktivierte Push-URL ist die mechanische Absicherung.

## 4. Shopify-CLI-Konfiguration

Die Shopify CLI verbindet sich mit der Dev-Instanz `brandnooze.net`. Jede Entwicklerin / jeder Entwickler arbeitet auf einem eigenen Development-Theme, das via `shopify theme dev` automatisch angelegt und im Storefront unter einem Preview-Link bereitgestellt wird.

### 4.1 ENV-Variablen

Im Repo gibt es kein `.env` mit Geheimnissen. Der gewünschte Store wird per Flag übergeben oder als ENV gesetzt. Für ein konsistentes Setup empfiehlt sich folgender Eintrag in der eigenen Shell-Config (`~/.zshrc` oder `~/.bashrc`):

```bash
export SHOPIFY_FLAG_STORE="brandnooze.myshopify.com"
```

Optional, wenn ein persönliches Theme-Access-Token vorhanden ist (für CI oder automatisierte Pushes):

```bash
export SHOPIFY_CLI_THEME_TOKEN="<theme-access-token>"
```

> Theme-Access-Tokens werden über die Shopify-App „Theme Access" generiert. Tokens niemals in das Repo committen — sie gehören in den Keychain oder in `~/.config/brandnooz/tokens.env` (chmod 600).

### 4.2 Erstmaliger Login

```bash
shopify theme dev
```

Beim ersten Aufruf öffnet sich der Browser zum OAuth-Login mit dem Brandnooz-Shopify-Account. Anschließend wird das Development-Theme erzeugt und ein Preview-Link sowie eine Editor-URL ausgegeben.

## 5. Tägliche Kommandos

| Kommando | Wirkung |
| --- | --- |
| `shopify theme dev` | Lokaler Dev-Server mit Hot-Reload gegen Development-Theme |
| `shopify theme push --development` | Aktuelle Branch-Stände ins Development-Theme schieben |
| `shopify theme pull --live` | Schnellabgleich gegen das Live-Theme (nur lesend lokal) |
| `shopify theme check` | Static Analysis für Liquid + Theme-Settings (Regel 42) |
| `npm run lint` | ESLint über `assets/*.js` (Regel 41); Script wird in S0-T03 verdrahtet |
| `npm run locales:audit` | Locale-Diff-Skript (Regel 32); wird in S0-T04 / S0-T03 angelegt |

## 6. Empfohlener Pre-Commit-Lauf

Bis die Pre-Commit-Hooks aus S0-T03 produktiv sind, manuell vor jedem Commit ausführen:

```bash
shopify theme check
npm run lint
git diff --stat
```

Erst danach `git add` + `git commit`.

## 7. VS-Code-Empfehlungen

- Extension `Shopify.theme-check-vscode` (deckt Regel 42 im Editor)
- Extension `dbaeumer.vscode-eslint` (Regel 41)
- Extension `Shopify.shopify-liquid` (Liquid-Highlighting)
- Workspace-Settings: `editor.formatOnSave: true` für `*.liquid`, `*.js`, `*.css`
- Datei `claude_code_workspace.code-workspace` (optional) für gebündelte Settings

## 8. Häufige Probleme

| Problem | Lösung |
| --- | --- |
| `shopify theme dev` fragt jedes Mal nach Store | `SHOPIFY_FLAG_STORE` setzen (siehe 4.1) |
| Push schlägt mit 403 fehl | Token-Permissions prüfen: `Contents: Read and write` ist Pflicht (Fine-Grained PATs) |
| `gh` zeigt falschen Account beim Push | `gh auth switch --user brandnoozelen` |
| `shopify theme check` wirft Fehler in Dawn-Kern | Kein Quick-Fix — Issue im PR vermerken; Dawn-Update ggf. in eigenem Sprint planen |
| Locale-Audit failt | Fehlende Keys in den 6 Locale-Dateien ergänzen (Regel 32) |

## 9. Verweise

- `docs/branching.md` — Branch-Strategie
- `docs/branch-protection.md` — Branch-Protection-Settings
- `.github/PULL_REQUEST_TEMPLATE.md` — DoD-Checkliste
- Entwicklungsregeln 22–47 (`Entwicklungsregeln.pdf`)
- Shopify CLI Doku: <https://shopify.dev/docs/themes/tools/cli>
- Shopify Theme Check: <https://shopify.dev/docs/themes/tools/theme-check>
