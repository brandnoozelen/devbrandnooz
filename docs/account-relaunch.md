# Account-Relaunch (S-ACC-01)

Neuer, gebrandeter Account-Bereich für brandnooz im Stil der Adidas-Referenz:
linke Sidebar-Navigation + gamifizierter Punkte-Hero + Aktivitäts-Feed.
Umsetzung rein theme-seitig (Dawn-Basis), konform zu den Entwicklungsregeln 22–47.

## Dateien

| Datei | Rolle |
|---|---|
| `sections/main-account.liquid` | **Umgebaut**: 2-Spalten-Shell (Sidebar + Content). Rendert Hero, Aktivität, Orders. Section-Settings für Hero/Aktivität. |
| `snippets/account-sidebar.liquid` | Sidebar-Nav, aktiver Zustand via `request.path`, mobil zusammenklappbar. |
| `snippets/icon-account-nav.liquid` | Strichicons-Dispatcher für die Sidebar (DRY). |
| `snippets/account-points-hero.liquid` | Gamifizierter Punkte-Hero: Status-Ring, Tier-Badge, 2 Fortschrittsbalken, Bewertungen, CTA. |
| `snippets/account-progress-bar.liquid` | Wiederverwendbarer ARIA-Fortschrittsbalken. |
| `snippets/account-activity.liquid` | „Letzte Aktivitäten" mit Tabs (Default: Punkte). |
| `assets/component-brandnooz-account-dashboard.css` | Layout + Komponenten + Figma-Tokens. |
| `assets/brandnooz-account-points.js` | ES-Modul: Sidebar-Toggle, Progress/Ring, Tabs, Loyalty-Hook. |
| `locales/*.json` (31) | Neue `brandnooz.account.*`-Strings (DE/EN echt, Long-Tail leer). |
| `locales/*.schema.json` (21) | Neue Section-Schema-Strings (DE/EN, sonst EN-Fallback). |
| `snippets/brandnooz-account-greeting.liquid` | **Gelöscht** – durch Sidebar+Hero abgelöst (war nur in main-account genutzt). |

`templates/customers/account.json` bleibt unverändert (rendert `main-account`;
neue Section-Settings greifen über ihre Schema-Defaults).

## Datenquellen / Metafeld-Abhängigkeiten

Customer-Metafelder, Namespace **`brandnooz`** (nicht `loyalty` – im Live-Store
brandnooz-de verifiziert). Keine Hardcodes; fehlt ein Feld → sauberer Fallback.

| Anzeige | Metafeld | Status |
|---|---|---|
| Nooziepunkte-Balance | `brandnooz.loyalty_balance_cache` (integer) | **existiert live** ✅ |
| Referral (Sidebar „Freunde werben") | `brandnooz.referral_code` (text) | existiert live ✅ |
| Status-Punkte (Tier-Balken) | `brandnooz.status_points` (integer) | **TODO: Definition anlegen** |
| Tier-Schlüssel | `brandnooz.tier` (text: starter/bronze/silber/gold) | **TODO: Definition anlegen** |
| Anzahl Bewertungen | `brandnooz.reviews_count` (integer) | **TODO: Definition anlegen** |
| Aktivitäts-Feed | `brandnooz.activity_feed` (JSON-Liste) | **TODO: Definition anlegen**; Item-Schema `{ "date", "action", "points" }` |

Tier wird aus `tier` gelesen, sonst aus `status_points` abgeleitet.
Werte werden serverseitig gerendert **und** als `data-loyalty-target`-Container
ausgezeichnet → ein späteres Loyalty-JS-SDK (Okendo) kann sie überschreiben via
`window.brandnoozAccount.applyLoyaltyData({...})` oder CustomEvent `brandnooz:loyalty`.

### Tier-Schwellen (benannte Konstanten, Regel 43)

Gespiegelt in `account-points-hero.liquid` **und** `brandnooz-account-points.js`
– bei Änderung synchron halten. Platzhalter-Werte bis zur Loyalty-Programm-Konfig:

```
bronze_threshold  = 500
silber_threshold  = 1500
gold_threshold    = 3000
freebox_threshold = 1500   (Nooziepunkte → Gratis-Box)
```

## Marken-Tokens (Figma = Quelle der Wahrheit, Regel 31)

Aus Figma-File `rxNm3bpFWduVHsBjABGhUS`, „Color system" (Node 1:3501). Als CSS
Custom Properties in `.bn-account` definiert – **keine Inline-Hex** im Markup/JS.

| Token | Hex | Verwendung |
|---|---|---|
| BZ Dunkel Grün | `#004d43` | Primär dunkel (Hero-BG, Text) |
| BZ Hell Grün | `#25b590` | Akzent (Ring, CTA, Status-Balken) |
| BZ Off White | `#f6f6ec` | Flächen |
| BZ Dunkel Lilla | `#5d279e` | Gold-Tier, negativer Punkte-Delta |
| BZ Hell Lilla | `#de9bde` | Bronze-Tier, Gratis-Box-Balken |
| BZ Dunkel/Hell Blau | `#2286e6` / `#9decfb` | Silber-Tier, CTA-Hover |

Tier→Farbe-Mapping (auf die Palette gemappt, da Figma kein Bronze/Gold-Metall führt):
starter→mint, bronze→hell-lilla, silber→hell-blau, gold→dunkel-lilla.

## Navigations-Mapping (Sidebar)

| Label | Route | Quelle |
|---|---|---|
| Übersicht | `routes.account_url` | diese Seite |
| Meine Punkte | `/pages/meine-punkte` | LoyaltyLion/Okendo (TODO) |
| Freunde werben | `/pages/freunde-werben` | Referral (TODO) |
| Meine Bestellungen | `routes.account_url#bn-orders` | nativ (Orders-Liste auf /account) |
| Meine Produkttests | `/pages/produkttests` | MGT/Custom (TODO) |
| Mein Prime | `/pages/prime` | Membership (TODO) |
| Einstellungen | `routes.account_addresses_url` | nativ |
| Abmelden | `routes.account_logout_url` | nativ |

`/pages/*`-Links sind locale-sicher gebaut (`loc_root`-Helfer: `/` → ``, `/fr` → `/fr`).

## Architektur-Entscheidungen (Abweichungen vom Ticket-Wortlaut)

1. **Hero & Aktivität als Snippets statt eigenständige Sections.** Shopify kann
   Sections nicht verschachteln; eine Sidebar muss aber mit dem Content **einen**
   Grid-Container teilen. Daher rendert die einzige Section `main-account` die
   Sidebar + Snippets. Editierbare Knöpfe (CTA, Balken-Sichtbarkeit, Aktivitäts-
   Überschrift) liegen als gültige Plus-Settings auf `main-account` (BR-PLUS-01:
   alle Schema-Labels via `t:`-Keys).
2. **Asset-Namen** folgen der Repo-Konvention (`brandnooz-*.js`,
   `component-brandnooz-*.css`) statt der generischen Ticket-Namen
   `account.js`/`account.css`.
3. **Locale-Umfang**: Repo führt 31 Storefront- + 21 Schema-Locales (nicht „6").
   Neue Keys: DE/EN echt übersetzt, Long-Tail leer (Storefront) bzw. EN-Fallback
   (Schema) – etablierte Konvention, hält `MatchingTranslations` grün.
4. **Shared Utilities wiederverwendet**: `brandnooz-focus-trap.js`,
   `brandnooz-toast.js`, `brandnooz-color-utils.js` existieren – nicht neu gebaut.
5. **Branch-Basis**: aktueller HEAD (enthält Header-Account-Icon + #80–#87),
   nicht das veraltete `client/brandnooz`.

## New Customer Accounts — Standalone-Page (2026-06-15)

brandnooz-de läuft auf **New Customer Accounts**: `/account` macht **302 → gehostetes
Shopify-Portal** (`shopify.com/<id>/account`), das Liquid-Template
`templates/customers/account` wird **nicht** ausgespielt. Damit das Dashboard sichtbar ist:

- Shell als Snippet `account-dashboard.liquid` extrahiert (DRY).
- `sections/main-page-account.liquid` + `templates/page.konto.json` → Dashboard als
  normale Seite. `customer` ist unter New Accounts in Liquid verfügbar (Header nutzt das
  bereits), Metafelder via `storefront: PUBLIC_READ` lesbar.
- Shopify-Page **„Mein Konto"** (handle `mein-konto`, template `konto`) angelegt
  → erreichbar unter **`/pages/mein-konto`**.
- `main-account.liquid` rendert dieselbe Shell (greift nur, falls Store je auf Classic
  umstellt).

**Offen:** Header-Account-Icon zeigt weiter auf `routes.account_url` (Portal). Für
Discovery ggf. auf `/pages/mein-konto` umbiegen. Strategisch sauber wäre langfristig eine
**Customer Account UI Extension** (nativ für New Accounts) statt der Standalone-Page.

## Offene TODOs (Folge-Tickets)

- Metafeld-Definitionen `brandnooz.status_points`, `brandnooz.tier`,
  `brandnooz.reviews_count`, `brandnooz.activity_feed` im Live-Store anlegen.
- Inhalts-Seiten `/pages/meine-punkte`, `/pages/freunde-werben`,
  `/pages/produkttests`, `/pages/prime` (hängen an Okendo/Seal/Prime-Entscheidung).
- Loyalty-JS-SDK (Okendo) an `applyLoyaltyData`/`brandnooz:loyalty` andocken.
- Aktivitäts-Tabs „Kommentare"/„Medien" mit echten Quellen (Reviews/UGC) füllen.
- DE/EN-Übersetzungen der Long-Tail-Locales bei Bedarf nachziehen.

## Gotcha fürs Repo

theme-check (v3.94) **bricht das Parsing einer Datei ab**, wenn ein
`| filter` direkt in einem `{% render %}`-Argument steht (z. B.
`{% render 'x', label: 'k' | t %}`) → Folge-Offenses (UnusedAssign/OrphanedSnippet).
Lösung: gefilterte Werte vorher per `assign` in eine Variable legen.
