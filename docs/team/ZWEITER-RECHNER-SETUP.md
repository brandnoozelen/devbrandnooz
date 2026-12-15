# Zweiten Rechner einrichten

Stand: 11.12.2026

Mit dieser Anleitung kann ein zweiter Rechner mit eigenem Claude-Code-Account auf dem aktuellen
Stand weiterarbeiten. Code und Doku liegen vollständig auf GitHub. Was **nicht** auf GitHub liegt
(Zugangsdaten, lokale Planungsdateien), steht in Abschnitt 4 und wird auf sicherem Weg übertragen.

Wer was macht: [ARBEITSTEILUNG.md](ARBEITSTEILUNG.md).

## 1. Werkzeuge

Git, GitHub CLI, Node 20 und Shopify CLI wie in [docs/setup.md](../setup.md), Abschnitt 1.
Für die Abo-App zusätzlich: `pnpm` (`npm i -g pnpm`), PostgreSQL 18 und Docker (siehe dortige `CLAUDE.md`).

Claude Code installieren und mit dem **zweiten** Account anmelden.

## 2. GitHub

```bash
gh auth login --hostname github.com --git-protocol https --web
gh auth setup-git
```

Der Account braucht Schreibrecht auf `brandnoozelen/devbrandnooz` und `brandnoozelen/brandnooz-sub-app`.

## 3. Repos klonen

```bash
cd ~/Desktop
gh repo clone brandnoozelen/devbrandnooz
gh repo clone brandnoozelen/brandnooz-sub-app "bnz subscription app"

cd devbrandnooz && npm install          # installiert auch die Git-Hooks (lefthook)
cd "../bnz subscription app" && pnpm install
```

Optional, nur lesend: der Altshop `brandnooz-portal` (Rails) als Referenz. Die Repo-Adresse kommt vom Rails-Team.

```bash
gh repo clone <altshop-repo> ~/Desktop/brandnooz-portal-readonly
git -C ~/Desktop/brandnooz-portal-readonly remote set-url --push origin DISABLED
```

Das Altshop-Repo ist **read-only**: nie pushen.

## 4. Was auf sicherem Weg übertragen wird (nicht über GitHub)

| Was | Wohin | Wofür |
| --- | --- | --- |
| `tokens.env` | `~/.config/brandnooz/tokens.env` | Shopify-Admin-API (`SHOPIFY_ADMIN_TOKEN_PLUS` = Live-Store brandnooz-de, Stand 15.12.2026). GitHub läuft über `gh auth login`, nicht über Tokens |
| `.env`, `.env.server` der Abo-App | Projektordner `bnz subscription app/` | lokale DB, Shopify-App, Server-Daten |
| `referenz/` der Abo-App | Projektordner `bnz subscription app/referenz/` | wawisys-Code als Kopiervorlage (nur lesen) |
| SSH-Schlüssel `abo_hetzner`, `abo_deploy` | `~/.ssh/` | nur wenn dieser Rechner den Abo-Server betreut |

Übertragen per AirDrop, Passwort-Manager oder verschlüsseltem USB-Stick. Nie per Mail, Slack oder Git.
Rechte danach setzen: `chmod 600 ~/.config/brandnooz/tokens.env ~/.ssh/abo_*`.

Planungsdateien liegen bewusst nicht im Repo (`.gitignore`, Regel 45). Aktuelle Quellen:

- Aufgaben, Termine, Zuständigkeiten: PPM-Tool, Space BR
- Sprintplan `Brandnooz_Sprintplan_Relaunch_KW50_v5.xlsx` und Konzept-Dokumente: über das
  gemeinsame Laufwerk teilen, nicht per Git
- Entscheidungsvorlage 14.12.: Claude-Doc, vom Ersteller freigeben lassen

## 5. Shopify

```bash
cd ~/Desktop/devbrandnooz
shopify theme list --store brandnooz-de.myshopify.com    # Login im Browser
shopify theme dev  --store brandnooz-de.myshopify.com    # eigenes Dev-Theme dieses Rechners
```

Live-Pushes macht nur Rechner A (siehe [ARBEITSTEILUNG.md](ARBEITSTEILUNG.md), 3.1).
Für die Abo-App: `shopify app dev` nur auf Rechner B.

## 6. Claude Code vorbereiten

Das lokale Gedächtnis des ersten Rechners wird nicht übertragen. Zum Start in jedem Repo sagen:

> Lies CLAUDE.md, docs/team/ARBEITSTEILUNG.md und docs/team/CLAUDE-KONTEXT.md und arbeite als Rechner B.

In der Abo-App entsprechend `CLAUDE.md` und `docs/CLAUDE-KONTEXT.md`.

## 7. Prüfen

```bash
cd ~/Desktop/devbrandnooz && git log -1 --oneline && shopify theme check --fail-level error
cd ~/Desktop/"bnz subscription app" && pnpm check
```

Beide Befehle grün = der Rechner ist fertig eingerichtet.
