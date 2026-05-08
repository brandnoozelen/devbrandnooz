# Übersetzungen / i18n

Dieses Dokument beschreibt den Workflow für neue User-Facing-Strings. Grundlage sind die Entwicklungsregeln 31–33 (siehe `Entwicklungsregeln.pdf`):

- **Regel 31** — ZERO hardcoded User-Facing-Strings. JS via `window.theme.strings`, Liquid via `| t`-Filter.
- **Regel 32** — Jeder neue String wird sofort in **allen 6 Locale-Dateien** angelegt.
- **Regel 33** — `aria-label`s laufen ausschließlich über Translation-Keys.

## 1. Locale-Dateien

| Datei | Sprache | Status | Rolle |
| --- | --- | --- | --- |
| `locales/de.default.json` | Deutsch | gepflegt | **Default-Locale** für brandnooz.de |
| `locales/en.json` | Englisch | gepflegt | erste Folge-Sprache, wird parallel mitübersetzt |
| `locales/es.json` | Spanisch | Skelett | Keys vorhanden, Werte leer |
| `locales/fr.json` | Französisch | Skelett | Keys vorhanden, Werte leer |
| `locales/it.json` | Italienisch | Skelett | Keys vorhanden, Werte leer |
| `locales/nl.json` | Niederländisch | Skelett | Keys vorhanden, Werte leer |

Zusätzlich existiert pro Sprache eine `*.schema.json`-Datei für Theme-Editor-Beschriftungen (Section-Settings, Theme-Settings).

> Das `.default`-Suffix markiert die Standard-Sprache. Es darf nur ein einziges `*.default.json` geben, sonst meldet die Shopify-CLI einen Fehler.

## 2. Namespaces

```
locales/de.default.json
├── general          ← Shopify-Defaults
├── accessibility    ← Shopify-Defaults
├── customer         ← Shopify-Defaults
├── products         ← Shopify-Defaults
├── cart             ← Shopify-Defaults
├── … (insgesamt 31 Top-Level-Namespaces aus Standard-Dawn)
└── brandnooz        ← brandnooz-spezifische Strings
    ├── header       ← Header, Navigation, Account-Login, Punkte-Anzeige
    ├── footer       ← Newsletter, Trust-Elemente, Legal-Links
    ├── cart         ← Cart-Drawer, Upsell, Versandkosten-Schwelle, Geschenk-Verpackung
    ├── account      ← Customer-Accounts-2.0-Texte, Punkte-Karte, Abo-Verwaltung
    ├── cool_box     ← Cool-Box-Vorauskauf-Mechanik (Pin-Point-Date, Bundle-Auswahl, Einlösung)
    └── subscription ← Abo-Modelle, Prime-Benefits, Frequenz-Auswahl
```

Verwendung im Liquid:

```liquid
<button type="button">{{ 'brandnooz.cool_box.add_to_cart_button' | t }}</button>
```

Verwendung im JS — über `window.theme.strings`, das aus `snippets/theme-strings.liquid` befüllt wird:

```js
showToast(window.theme.strings.brandnoozCartShippingThresholdReached);
```

## 3. Workflow für neue Strings

1. **Neuer Key beschlossen** (z. B. `brandnooz.checkout.express_aria_label`).
2. **Alle 6 Locale-Dateien öffnen** und den Key an derselben Stelle in der Hierarchie einfügen.
   - DE und EN: mit Übersetzung befüllen.
   - ES / FR / IT / NL: mit leerem String `""` füllen — fehlende Keys sind verboten, leere Werte sind erlaubt.
   - **Reihenfolge in den Dateien gleich halten**, damit die Diffs lesbar bleiben.
3. **Im Liquid / JS** den neuen Key über `| t` bzw. `window.theme.strings` referenzieren — niemals den Klartext hardcoden.
4. **Locale-Audit lokal laufen lassen**:
   ```bash
   node scripts/locales-audit.js
   ```
   Das Skript prüft sowohl die Storefront-Locales (`*.json`) als auch die Schema-Locales (`*.schema.json`) auf Schlüssel-Synchronität und meldet fehlende oder zu viele Keys mit Datei + Pfad.
5. **CI** läuft das gleiche Audit (siehe `.github/workflows/ci.yml`, Job `locales-audit`) bei jedem PR.
6. **Übersetzung der noch leeren Sprachen** ist ein Folge-Ticket (z. B. wenn eine Marktöffnung ansteht). Bis dahin fallen leere Strings auf die Default-Locale zurück.

## 4. Brandnooz-spezifische Konventionen

- **Namespace-Prefix `brandnooz.*`**: alles, was nicht aus Standard-Dawn kommt, lebt unter diesem Prefix. Damit bleibt erkennbar, was bei einem Dawn-Update überschrieben werden darf und was nicht.
- **`{{ variable }}`-Platzhalter**: Liquid-Style innerhalb der JSON-Strings — Shopify rendert sie zur Laufzeit. Beispiel: `"Noch {{ amount }} bis zur kostenlosen Lieferung"`.
- **Pluralformen**: über die Shopify-Konvention `key.one` / `key.other` (Beispiel: Standard-Dawn-Keys `cart.label.item.one` / `cart.label.item.other`).
- **`aria-label`-Keys**: enden möglichst mit `_aria_label`, damit man sie in einer Code-Suche schnell findet. Beispiel: `brandnooz.cart.remove_item_aria_label`.
- **Keine Punkte am Satzende für Buttons** (Cart-CTA, Account-Buttons). Punkte nur in vollständigen Sätzen (Hilfe-Texte, Beschreibungen).
- **Du-Form auf DE** — passt zur brandnooz-Brand-Voice (vgl. Brand-Refresh-Deck V1/V2/V3).

## 5. Theme-Strings für JS — `snippets/theme-strings.liquid`

JS-Code darf nicht direkt auf die Locale-Dateien zugreifen. Stattdessen werden alle JS-relevanten Keys einmal pro Page-Load in `window.theme.strings` serialisiert. Das passiert in `snippets/theme-strings.liquid` (Inline-Script, gerechtfertigte Ausnahme zu Regel 29 — siehe `docs/code-quality.md` Kap. 6.1).

Wenn ein neuer brandnooz-Key in JS gebraucht wird:

1. Key wie oben in allen 6 Locale-Dateien anlegen.
2. In `snippets/theme-strings.liquid` einen Eintrag der Form
   ```liquid
   "brandnoozCartShippingThresholdReached": {{ 'brandnooz.cart.shipping_threshold_reached' | t | json }},
   ```
   ergänzen.
3. Im JS via `window.theme.strings.brandnoozCartShippingThresholdReached` zugreifen.

Naming-Konvention: camelCase im JS-Objekt, Punkt-Pfad-Mapping zum Liquid-Key. So bleibt der Bezug erkennbar.

## 6. Bestehender Stand (S0-T04)

- **Standard-Dawn-Keys**: 632 Storefront-Keys + 399 Schema-Keys, vollständig in allen 6 Sprachen.
- **brandnooz-Namespace**: 76 Keys, in DE und EN inhaltlich befüllt, in ES/FR/IT/NL als leeres Skelett.
- **Audit-Status**: `locales-audit.js` meldet OK (alle 6 synchron).

## 7. Verweise

- Entwicklungsregeln 31–33 (`Entwicklungsregeln.pdf`)
- [Code-Quality-Workflow](code-quality.md)
- [Branching-Strategie](branching.md)
- Audit-Skript: `scripts/locales-audit.js`
- Shopify-Doku zu Theme-Translations: <https://shopify.dev/docs/storefronts/themes/architecture/locales/storefront-locale-files>
