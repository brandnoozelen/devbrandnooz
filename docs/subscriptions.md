# Abos & Selling Plans

Wie das Theme Abos darstellt und wo die Abo-Logik liegt.

Stand: 14.12.2026 (BR-51 / GH4). Seal Subscriptions ist als Abo-Lösung verworfen. Abos laufen
ab dem Stichtag 21.03.2027 über die **eigene Abo-App** (Repo `brandnoozelen/brandnooz-sub-app`,
Shopify-App `shopify-abo`). Bis dahin laufen Bestandsabos weiter über die Altplattform.

> Die Abo-App legt Selling Plans über die normale **Shopify Selling-Plans-API** an. Das Theme
> rendert nur den Shopify-Standard (`product.selling_plan_groups`) und enthält keinen
> App-spezifischen Code. Der Picker funktioniert deshalb mit jeder App, die diese API nutzt.

## 1. Aufbau

```
Shopify Selling Plans (API)
        ▲
        │ legt an und pflegt
        │
Abo-App shopify-abo (Repo brandnooz-sub-app)
        │
        ▼
brandnooz-Theme rendert:
  - snippets/selling-plans.liquid                    (Picker)
  - snippets/brandnooz-subscription-benefits.liquid  (Vorteile-Block)
  - assets/selling-plans.js                          (Custom-Element <product-subscriptions>)
  - assets/brandnooz-selling-plans.css               (Styles)
```

Die Auswahl landet im versteckten `<input name="selling_plan">` und wird beim Hinzufügen zum
Warenkorb automatisch mitgeschickt.

Verdrahtet ist der Picker an zwei Stellen:

- `sections/main-product.liquid` (Standard-Produktseite): `{% render 'selling-plans' %}`
- `snippets/bn-product-plans.liquid` (brandnooz-Produktseite): `{% render 'selling-plans', product: product %}`

Ob die Abo-App für die Produktseite zusätzlich einen eigenen Theme-App-Block mitbringt oder nur
diesen Picker nutzt, ist noch offen. Ungetestet laut `docs/CLAUDE-KONTEXT.md` im Repo der Abo-App.
Änderungen an diesem Berührungspunkt stimmt Rechner B mit Rechner A ab
([team/ARBEITSTEILUNG.md](team/ARBEITSTEILUNG.md), Abschnitt 5).

## 2. Snippet `selling-plans.liquid`

- Rendert nur, wenn `product.selling_plan_groups.size > 0`
- 1 Radio für „Einmalkauf"
- 1 Radio pro Selling-Plan-Group
- 1 Select pro Group, falls die Group mehr als einen Plan hat
- Vorteile-Block via `{% render 'brandnooz-subscription-benefits' %}`

## 3. JS-Verhalten (`assets/selling-plans.js`)

- Custom-Element `<product-subscriptions>`
- Radio-Change schreibt die `selling_plan`-Id ins versteckte Feld
- Select-Change schreibt die Plan-Id und aktiviert das zugehörige Radio
- Löst das Event `selling-plan-change` aus
- Bridge `window.getCurrentSellingPlanId()` für `assets/product-form.js`

## 4. Locales

Alle UI-Strings liegen unter `brandnooz.subscription.*`:

| Key | DE | EN |
| --- | --- | --- |
| `picker_legend` | Kaufoption waehlen | Choose purchase option |
| `subscription_default_label` | Abonnement | Subscription |
| `delivery_interval_label` | Lieferrhythmus | Delivery interval |
| `save_percent_html` | `{{ percent }}% sparen` | `Save {{ percent }}%` |
| `benefits_heading` | Deine Abo-Vorteile | Subscription benefits |
| `benefit_shipping` | Versand inklusive | Shipping included |
| `benefit_flexible` | Jederzeit pausieren oder beenden | Pause or cancel anytime |
| `benefit_save_html` | Bis zu `{{ percent }}%` sparen | Save up to `{{ percent }}%` |

Locale-Dateien ändert nur Rechner A ([team/ARBEITSTEILUNG.md](team/ARBEITSTEILUNG.md), 3.2).

## 5. Prüfen

Sobald die Abo-App Selling Plans an ein Testprodukt gehängt hat:

1. **Einmalkauf:** Picker sichtbar, „Einmalkauf" vorausgewählt. Im Warenkorb erscheint kein
   Selling-Plan-Label.
2. **Abo:** Plan wählen, Rabatt erscheint als Save-Badge. Im Warenkorb steht der Plan-Name unter
   dem Artikel. Nach dem Checkout legt die Abo-App den Vertrag an.
3. **Randfälle:** Produkt ohne Selling Plans zeigt keinen Picker. Eine Group mit nur einem Plan
   hat kein Select. Eine Group ohne Rabatt hat kein Save-Badge.

## 6. Seal-Reste im Live-Theme (Aufgabe für Rechner A)

Seal ist im Theme-Code nicht mehr referenziert, mit zwei Ausnahmen. Beide bleiben, solange die
Seal-App im Shop installiert ist:

| Wo | Was | Wann entfernen |
| --- | --- | --- |
| `config/settings_data.json` | App-Embed `seal-subscriptions/blocks/subscription-script-append`, aktiv | Wird beim Deinstallieren der App bzw. Abschalten des Embeds im Editor entfernt, dann Live → Git |
| `assets/bn-product.css` | Blendet das Seal-Widget (`.sealsubs-*`) auf der Produktseite aus | Erst nach Deinstallation von Seal, sonst erscheint das Widget doppelt |

Vor der Deinstallation klären, ob Seal im Live-Shop Selling Plans angelegt hat: Diese
verschwinden mit der App, und betroffene Produkte verlieren dann ihre Abo-Option. Ebenfalls offen:
Seal-Vertrag/Kosten kündigen (BR-51).

## 7. Zuständige Tickets (PPM, Space BR)

| Thema | Ticket |
| --- | --- |
| Grundgerüst der Abo-App | BR-50 (AB4) |
| Kundenportal + Admin | BR-61 (AB5) |
| Abrechnungslauf am 21. | BR-65 (AB6) |
| Migration der Bestandsabos | BR-69 (AB7), BR-71–73 (AB8–AB10) |
| Cool-Box / Welpenschutz | BR-77 |
| Stichtag 21.03.2027 | BR-80 / BR-81 |

## 8. Wartung

- Neue Selling-Plan-Group? Wird in der Abo-App angelegt. Kein Theme-Push nötig.
- Farbe des Save-Badges? CSS-Token `--brandnooz-color-accent` in `theme.liquid` (Rechner A).
- Neue Locale-Keys? `brandnooz.subscription.*` in allen 6 gepflegten Locales, übrige Locales mit
  `""` (Audit `node scripts/locales-audit.cjs`). Nur Rechner A.
