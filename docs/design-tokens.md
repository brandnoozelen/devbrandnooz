# Design-Tokens

Dieses Dokument beschreibt die Brandnooz-Design-Tokens (Farben, Typografie, Layout, Radien) und wie sie im Theme verdrahtet sind.

> **Status (2026-05-09, S0-T05):** Die hier dokumentierten Werte sind **Platzhalter** auf Basis des Brandnooz-Brand-Refresh-Decks (April 2026). Die finalen Werte (insbesondere die exakten Hex-Codes und das gewählte Logo aus V1/V2/V3) werden nachgezogen, sobald sie aus Figma final freigegeben sind.

## 1. Wie funktionieren Tokens in diesem Theme?

Standard-Dawn nutzt einen mehrschichtigen Tokens-Ansatz:

1. **`config/settings_schema.json`** definiert WELCHE Tokens existieren (22 Bereiche: Logo, Colors, Typography, Layout, Buttons, Variant-Pills, Inputs, Cards, Collection-Cards, Blog-Cards, Content-Containers, Media, Popups, Drawers, Badges, Styles, Brand-Information, Social-Media, Search-Input, Currency-Format, Cart, Theme-Info).
2. **`config/settings_data.json`** enthält die WERTE — als Presets (`Default`, `Brandnooz`) und ein `current`-Feld, das das aktive Preset benennt.
3. **`assets/base.css`** verdrahtet die Tokens über CSS Custom Properties (`--color-foreground`, `--color-background`, `--gradient-*` etc.) in die Liquid-Templates.
4. **Theme-Editor** (Shopify Admin) erlaubt nicht-technische Edits dieser Werte — Änderungen committen sich automatisch via GitHub-Sync zurück nach `main`.

Heißt: für einen Token-Wechsel reicht eine Änderung in `settings_data.json`. Kein Liquid- oder CSS-Code muss angefasst werden.

## 2. Aktive Brandnooz-Tokens

### 2.1 Farben

| Token | Wert | Verwendung |
| --- | --- | --- |
| `colors_accent_1` | `#F47A2C` | Brandnooz-Primary, warmes Orange — CTAs, Hover-Akzente, Highlights |
| `colors_accent_2` | `#2D2A26` | Tiefes Anthrazit — Headlines, Trust-Elemente, Footer |
| `colors_text` | `#2D2A26` | Body-Text |
| `colors_background_1` | `#FFFFFF` | Default-Hintergrund (Weiß) |
| `colors_background_2` | `#F8F4ED` | Sand / Cream — Sekundär-Hintergrund (warm, weich) |
| `colors_outline_button_labels` | `#2D2A26` | Outline-Button-Text |
| `colors_solid_button_labels` | `#FFFFFF` | Solid-Button-Text auf Accent-Hintergrund |

Gradients sind absichtlich leer — wir setzen auf solide Flächen für klares Branding.

### 2.2 Typografie

| Token | Wert | Quelle |
| --- | --- | --- |
| `type_header_font` | `work_sans_n7` (Work Sans Bold) | Shopify Font-Library, frei lizenziert |
| `type_body_font` | `work_sans_n4` (Work Sans Regular) | Shopify Font-Library |
| `heading_scale` | 100 % | Standard-Skalierung |
| `body_scale` | 100 % | Standard-Skalierung |

Work Sans wurde gewählt, weil:
- Klare humanistische Linien (passt zu „Marken zum Entdecken"-Ton)
- Sehr hohe Lesbarkeit auch bei kleinen Body-Größen
- Frei bei Google Fonts — keine Lizenz-Sorgen für die Niederlassungs-Sprachen

### 2.3 Layout

| Token | Wert |
| --- | --- |
| `page_width` | 1400 px |
| `spacing_sections` | 60 px |
| `spacing_grid_horizontal` | 20 px |
| `spacing_grid_vertical` | 20 px |
| `logo_width` | 140 px |

### 2.4 Radien (Corner-Treatment)

| Token | Wert | Wirkung |
| --- | --- | --- |
| `buttons_radius` | 8 px | Weiche Buttons (modern, ohne Pill-Look) |
| `inputs_radius` | 8 px | Konsistent zu Buttons |
| `variant_pills_radius` | 40 px | Pill-Form für Variant-Picker |
| `card_corner_radius` | 12 px | Cards leicht stärker gerundet als Buttons |

## 3. Wie ändere ich einen Token?

### 3.1 Über den Theme-Editor (für Nicht-Technische)
1. Shopify Admin → Online Store → Themes → `185906364735` → „Customize"
2. Linke obere Ecke: Theme-Settings (Zahnrad-Icon)
3. Bereich auswählen (z. B. „Colors"), Wert ändern, oben rechts „Speichern"
4. Shopify-GitHub-Integration committet die Änderung automatisch nach `main`

### 3.2 Über Code (für Bulk-Änderungen)
1. Branch `feature/<sprint>-<ticket>-tokens-update` von `main`
2. `config/settings_data.json` editieren — entweder im `presets.Brandnooz`-Block oder ein neues Preset anlegen
3. Local-Preview: `npm run theme:dev`
4. Pull Request gegen `main`, Squash-Merge
5. Shopify-Sync zieht den neuen Stand

### 3.3 Wechseln zwischen Presets
- `current: "Brandnooz"` → aktive Tokens
- `current: "Default"` → wechselt zurück auf Standard-Dawn-Defaults (für QA / Vergleich)

## 4. Verfügbare Tokens (vollständige Liste — Standard-Dawn-Schema)

Das Standard-Dawn-Schema bietet 127 individuelle Tokens. Auszug der wichtigsten Bereiche:

| Bereich | Token-Beispiele |
| --- | --- |
| Logo | `logo`, `logo_width` |
| Colors | `colors_accent_1`, `colors_accent_2`, `colors_text`, `colors_background_1`, `colors_background_2`, `gradient_*` |
| Typography | `type_header_font`, `type_body_font`, `heading_scale`, `body_scale` |
| Layout | `page_width`, `spacing_sections`, `spacing_grid_horizontal`, `spacing_grid_vertical` |
| Buttons | `buttons_radius`, `buttons_border_thickness`, `buttons_border_opacity`, `buttons_shadow_*` |
| Variant Pills | `variant_pills_*` |
| Inputs | `inputs_radius`, `inputs_border_*`, `inputs_shadow_*` |
| Cards | `card_color_scheme`, `card_style`, `card_corner_radius`, `card_border_*` |
| Collection / Blog Cards | analoge Properties wie Cards |
| Content Containers | `text_boxes_*`, `popups_*` |
| Media | `media_*` |
| Drawers | `drawer_*` |
| Badges | `badge_*` |
| Styles | `animations_hover_elements`, `animations_reveal_on_scroll` |
| Cart | `cart_type`, `cart_color_scheme`, `cart_*` |

Vollständig einsehbar in `config/settings_schema.json`.

## 5. Backlog / nicht final

- **Logo-Variante final** (V1, V2 oder V3 aus dem Brand-Refresh-Deck) — sobald entschieden, Asset hochladen via `logo`-Setting im Theme-Editor (passt automatisch in `settings_data.json`).
- **Exakte Brand-Hex-Codes** aus Figma — wenn das Brand-Team final-freigegeben hat, Werte oben in `settings_data.json` ersetzen.
- **Eigene Web-Fonts** statt Work Sans (falls die Brand-Identity ein eigenes Type-System fordert) — Asset hochladen via `assets/`-Ordner und `font-face`-Definition in `assets/base.css`.

## 6. Verweise

- [Branching-Strategie](branching.md)
- [Setup-Guide](setup.md)
- [Code-Quality-Workflow](code-quality.md)
- [Translations](translations.md)
- Brand-Refresh-Deck: `brandnooz 260407.pdf` (lokal, 49 Seiten, in `.gitignore`)
- Shopify-Doku zu Theme-Settings: <https://shopify.dev/docs/storefronts/themes/architecture/config>
- Shopify Font-Library: <https://shopify.dev/docs/themes/architecture/settings/fonts>
