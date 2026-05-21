# Abos & Selling Plans (S8-T01)

Setup-Anleitung fuer **Seal Subscriptions** + Selling-Plan-Konfiguration + Theme-Integration des Selling-Plans-Pickers.

> Seal Subscriptions schreibt Selling Plans ueber die normale **Shopify Selling-Plans-API**. Das Theme rendert damit den Shopify-Standard — kein Seal-spezifischer Liquid-Code noetig.

## 1. Konzept-Ueberblick

```
Shopify Selling Plans (API)
        ▲
        │ verwaltet
        │
Seal Subscriptions (App)
        │
        ▼
brandnooz-Theme rendert:
  - snippets/selling-plans.liquid           (Picker auf PDP)
  - snippets/brandnooz-subscription-benefits.liquid  (Vorteile-Block)
  - assets/selling-plans.js                 (Custom-Element <product-subscriptions>)
  - assets/brandnooz-selling-plans.css      (Brand-Refresh-Styles)
```

Selling-Plan-Auswahl wird im hidden `<input name="selling_plan">` gespeichert und vom Cart-Add automatisch mit gesendet.

## 2. Seal Subscriptions installieren (Dev-Shop)

1. Im **Shopify-Admin** des Dev-Shops `devbrandnooz-bbcqxywm.myshopify.com` einloggen.
2. Apps → **Apps und Sales-Channels verwalten** → **Apps anpassen** → **Apps oeffentlich auffindbar machen**.
3. App-Store oeffnen, **Seal Subscriptions** suchen, installieren.
4. Plan auswaehlen (Free-Plan fuer Tests reicht).
5. Onboarding durchklicken (Customer-Portal-Domain bestaetigen, Mail-Sender, etc.).

> **Token rotieren**: Falls beim Install ein neuer Admin-API-Token fuer Seal erzeugt wird, **nicht ins Repo committen**. Zugriff laeuft ueber die App-Installation.

## 3. Selling-Plan-Groups anlegen (Akzeptanzkriterium 2)

Drei Groups, die das Sprintplan-AK erfuellen (monatlich / jaehrlich / vorausbezahlt):

### 3.1 Monatlich

| Feld | Wert |
| --- | --- |
| Name | `Monatlich liefern` |
| Selling-Plan-Option | `Liefere alle 1 Monat` |
| Billing-Frequenz | Jeden 1 Monat |
| Discount | 5 % auf Subscription-Price |
| Payment-Trigger | Bei jedem Versand |
| Cutoff | Keine |

### 3.2 Jaehrlich

| Feld | Wert |
| --- | --- |
| Name | `Jahres-Abo` |
| Selling-Plan-Optionen | `Liefere alle 12 Monate` |
| Billing-Frequenz | Jaehrlich (Pre-Paid einmalige Zahlung fuer 12 Boxen) |
| Discount | 10 % |
| Payment-Trigger | Pre-paid |

### 3.3 Vorausbezahltes Bundle

| Feld | Wert |
| --- | --- |
| Name | `3er-Bundle vorausbezahlt` |
| Selling-Plan-Option | `3 Boxen, alle 1 Monat` |
| Billing-Frequenz | Pre-paid (1 Zahlung fuer 3 Lieferungen) |
| Discount | 8 % |
| Payment-Trigger | Pre-paid |
| Cycle-Limit | 3 |

> Cool-Box-Vorauskauf (3er/4er-Bundle mit Pin-Point-Einloesung) ist ein eigenes Ticket — **S8-T07**. Hier nur die Standard-Prepaid-Mechanik.

## 4. Selling-Plan an Test-Produkt assignen

1. Im Dev-Shop einen Test-Produkt-Eintrag erstellen oder einen bestehenden waehlen (z. B. „Test Classic Box").
2. Im **Seal-Dashboard** unter **Products** das Produkt zu allen 3 Selling-Plan-Groups hinzufuegen.
3. Seal published die Selling-Plan-Allocations an die Shopify-API. **Sichtbar im Storefront** nach ~30 s.

## 5. Theme-Integration verifizieren

Das Theme rendert den Picker automatisch ueber das in `sections/main-product.liquid:116` verdrahtete Snippet:

```liquid
{% render 'selling-plans' %}
```

### Aufbau Snippet

`snippets/selling-plans.liquid`:
- Render-Bedingung: `product.selling_plan_groups.size > 0`
- 1 Radio fuer „Einmalkauf"
- 1 Radio pro Selling-Plan-Group
- 1 Select pro Group (falls > 1 Selling Plan in der Group)
- Benefits-Block via `{% render 'brandnooz-subscription-benefits' %}`

### JS-Verhalten

`assets/selling-plans.js`:
- Custom-Element `<product-subscriptions>`
- Radio-Change → schreibt `selling_plan`-Id ins hidden input
- Select-Change → schreibt Plan-Id + aktiviert zugehoeriges Radio
- Dispatch von `selling-plan-change` Event (fuer spaetere Listener)
- Bridge `window.getCurrentSellingPlanId()` fuer `assets/product-form.js`

### Locales

Alle UI-Strings unter `brandnooz.subscription.*` (DE+EN gepflegt, andere Sprachen als Skelett):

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

## 6. Test-Plan (Akzeptanzkriterium 3: Test-Abo laeuft)

Manueller QA-Lauf auf `devbrandnooz-bbcqxywm.myshopify.com` (oder Live-Theme via `?_=mo`).

### Case 1 — Einmalkauf
1. PDP des Test-Produkts oeffnen.
2. **Picker sichtbar** mit „Einmalkauf" vorausgewaehlt.
3. „In den Warenkorb" → Cart-Drawer zeigt **kein** Selling-Plan-Label.
4. Checkout → Bestellung wird als Standard-Order erzeugt.
5. ✅ Pass.

### Case 2 — Monatsabo
1. PDP oeffnen → Radio „Monatlich liefern" auswaehlen.
2. Rabatt (5 %) wird als Save-Badge angezeigt.
3. „In den Warenkorb" → Cart zeigt „Liefere alle 1 Monat" unter dem Artikel.
4. Checkout durchklicken (Seal-Test-Karte verwenden).
5. Nach Checkout: Im Seal-Dashboard erscheint ein neues Abo mit Status „Active".
6. ✅ Pass.

### Case 3 — Prepaid-Bundle
1. PDP oeffnen → Radio „3er-Bundle vorausbezahlt" auswaehlen.
2. Rabatt (8 %) als Save-Badge.
3. Cart zeigt „3 Boxen, alle 1 Monat".
4. Checkout: einmalige Zahlung fuer 3 Boxen.
5. Im Seal-Dashboard: Abo mit `cycles_remaining: 3`.
6. ✅ Pass.

### Edge-Cases
- Produkt ohne Selling Plans: Picker rendert **nicht** (Snippet checkt `selling_plan_groups.size > 0`).
- Group mit nur 1 Plan: Kein Select, nur Radio.
- Group ohne Discount: Kein Save-Badge.

## 7. Bekannte Limits / naechste Tickets

| Limit | Ticket |
| --- | --- |
| `product-form.js` nutzt noch `window.getCurrentSellingPlanId()` Bridge | S8-T02 (Custom-Element direkt) |
| Cool-Box-Vorauskauf mit Pin-Point-Datum noch nicht abgebildet | S8-T07 |
| PAN-Migration Adyen → Seal (8.193 Bestandsabos) | S8-T03 / S8-T04 |
| Prime-Membership (Geburtstagsbox, Early Delivery) | S8-T05 / S8-T06 |
| Customer-Portal-Theme-Integration | S7-T03/T04/T05 (Loyalty-Chain blockt) |

## 8. Wartung

- Neue Selling-Plan-Group? → Im Seal-Dashboard anlegen, an Produkt assignen. Kein Theme-Push noetig.
- Save-Badge-Schwelle aendern? → CSS-Token `--brandnooz-color-accent` in `theme.liquid` regelt Lime-Hintergrund.
- Neue Locale-Keys? → `brandnooz.subscription.*` in `de.default.json` + `en.json` pflegen, leere `""` in den anderen 25 Storefront-Locales (Audit `node scripts/locales-audit.cjs`).
