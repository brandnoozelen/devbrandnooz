# Customer Accounts (S7-T01)

## Entscheidung

Wir setzen auf **Customer Accounts 2.0 (CA2.0)** statt **Classic Customer Accounts**.

## Begruendung

| Kriterium | CA2.0 | Classic |
| --- | --- | --- |
| E-Mail-OTP-Login (Akzeptanzkriterium S7-T01) | nativ | nicht verfuegbar |
| Passwort-Pflege | entfaellt | Pflicht |
| Account-UI | Shopify-hosted (shop.app) | Theme-Liquid |
| Mobile-Optimierung | nativ, von Shopify gepflegt | manuell |
| Customizing | via Customer Account UI Extensions (App) | direkt im Theme |
| Migration Bestandskunden | OTP, kein Passwort-Reset noetig | E-Mail-Reset-Aufforderung |

Akzeptanzkriterium 2 ("Login via E-Mail-OTP") schliesst Classic aus.

## Aktivierungs-Schritt (Shopify-Admin)

1. Shopify-Admin → **Settings → Customer accounts**
2. Unter "Login experience" auf **"New customer accounts"** umstellen
3. Speichern

Nach Aktivierung leitet Shopify alle Account-Klicks auf `shop.app/account` weiter. Theme-Templates `templates/customers/*.json` werden im normalen Flow nicht mehr aufgerufen — sie bleiben aber als Fallback und fuer Storefront-eigene Elemente (z.B. eingeloggter Greeting im Cart) relevant.

## Was im Theme passiert

Standard-Dawn-Templates bleiben unveraendert. Brandnooz-Anpassungen sind minimal-invasiv:

- `snippets/brandnooz-account-greeting.liquid` — eingeloggter-Customer-Greeting mit Quick-Links (Bestellungen, Adressen, Logout) auf `templates/customers/account.json`. Wird ueber `routes.account_*_url` verlinkt und nicht hart-kodiert.
- `snippets/brandnooz-login-trust.liquid` — Trust-Hint auf der Login-Seite, bereitet auf den OTP-Flow vor.
- `assets/component-brandnooz-account.css` — 15 Zeilen Brandnooz-Look (Tokens), Mobile-first (1-spaltig → 3-spaltig ab 750px).

Beide Snippets sind no-op wenn Customer nicht eingeloggt (Greeting) bzw. werden statisch auf der Login-Page gezeigt (Trust).

## Migration vom Alt-System Customer-Portal

Das Brandnooz-Live-Shop-Portal (`app/controllers/customer_portal/`) hat ueber 20 Controller fuer addresses, customers, box_offers (Abos), order_items, order_process, payment_profiles, profile, vouchers, cancellations etc. Die Mapping-Strategie:

| Alt-System | CA2.0 / Shopify |
| --- | --- |
| addresses_controller | nativ in CA2.0 (Multiple Addresses S7-T06) |
| customers_controller | nativ in CA2.0 |
| order_items_controller, order_process | nativ Order-Detail (S7-T02: Re-Order) |
| box_offers_controller (Abos) | Shopify Subscriptions App (Sprint 12) |
| payment_profiles | Shopify Payments + Subscriptions |
| vouchers | Loyalty Lion (S7-T03) + Discount-Codes |
| cancellations | Subscriptions-App |
| chat_bots, dia_pay, adyen, gocardless | aus Shopify-Bordmitteln / Shopify Payments |

## Out-of-Scope dieses Tickets

- Bestellhistorie + Re-Order → S7-T02
- Loyalty Lion + Punkte-Anzeige → S7-T03
- Punkte-Migration → S7-T04
- Adress-Verwaltung (Mehrfach) → S7-T06
- Customer Account UI Extension (Hydrogen-Account) → Sprint 12, eigenes Ticket

## A11y / DoD-Coverage

- R22 (kein unsanitiziertes innerHTML): nur Liquid-Rendering
- R26 (Reuse): Standard-Dawn-Templates unveraendert, eigene Brandnooz-Elemente als Snippets
- R28 (CSS): 15 Zeilen externe Datei, keine Inline-CSS-Bloecke
- R31/R32 (i18n strict): 4 neue Keys `brandnooz.account.{quick_link_orders, quick_link_addresses, quick_link_logout, login_trust_subtext}` in 31 Storefront-Locales
- R33 (aria via t): aria-label aus `welcome_heading`
- R37/R40 (A11y): semantisches `<nav>` + `aria-labelledby`, kein onclick, Buttons mit min-height 4.4rem
- R45 (Theme-Core sauber): keine Client-Daten
