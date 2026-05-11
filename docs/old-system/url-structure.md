# URL-Struktur Alt-System + Redirect-Map-Schema

> Sprint S1-T04 (2026-05-11). Quelle: `~/Desktop/brandnooz-portal-readonly/config/routes/customers.rb` + `friendly_id_slugs`-Tabelle + S3-Sitemaps.

## 1. URL-Pattern-Übersicht

### 1.1 Statische Seiten (deutsche Slugs)

| Alt-URL | Inhalt | Shopify-Ziel | Hinweis |
| --- | --- | --- | --- |
| `/` | Homepage | `/` | Direkt |
| `/kontakt` | Kontaktformular | `/pages/kontakt` | Page mit Form-App |
| `/nutzungsbedingungen-agb` | AGB | `/policies/terms-of-service` | Shopify-Standard-Policy |
| `/nutzungsbedingungen-produkttests` | Spezial-AGB Produkttest | `/pages/agb-produkttests` | Eigene Page (Shopify hat nur 1 Standard-Policy) |
| `/datenschutzerklaerung` | Datenschutz | `/policies/privacy-policy` | Shopify-Standard-Policy |
| `/verschenken` | Geschenk-Übersicht | `/pages/verschenken` | Page mit Gift-Boxes-Collection |
| `/impressum` | Impressum | `/policies/legal-notice` ODER `/pages/impressum` | Shopify hat kein Impressum-Policy in DE; eigene Page |

### 1.2 Produkt-Routen (dynamisch, slug-basiert)

| Alt-URL-Pattern | Inhalt | Shopify-Ziel-Pattern |
| --- | --- | --- |
| `/box-bestellen/{box_offer_slug}` | BoxOffer-PDP | `/products/{handle}` |
| `/produkt-test` | Produkttest-Übersicht | `/pages/produkttest` |
| `/produkt-test/{slug}` | Produkttest-Detail | `/pages/produkttest-{handle}` ODER Custom-App-Route |
| `/produkte/{slug}` (Sitemap) | Einzelprodukt-Seite | `/products/{handle}` |

> **Mapping-Hinweis:** Brandnooz nutzt `/box-bestellen/` für Box-Editionen — Shopify zwingt aber `/products/` als Pfad-Prefix. Daher Redirect-Map pro existierendem Box-Slug.

### 1.3 Customer-Portal (eingeloggter Bereich)

In Shopify übernimmt **Customer Accounts 2.0** den ganzen `/account/*`-Bereich. Custom-Routen werden nicht direkt portiert, sondern als Account-Templates oder via App.

| Alt-URL | Inhalt | Shopify-Ziel |
| --- | --- | --- |
| `/profil` | Customer-Dashboard | `/account` (CA 2.0) |
| `/profil/meine_punkte` | Nooziepunkte-Stand | `/account` mit Loyalty-Lion-Widget |
| `/profil/freunde_werben` | Referral-Programm | `/account/referrals` (Loyalty-Lion) |
| `/profil/prime-mitgliedschaft` | Prime-Mitgliedschaft | `/account/membership` (Bold/Appstle) |
| `/profil/meine_bestellungen` | Bestellhistorie | `/account/orders` (Shopify-Standard) |
| `/profil/meine_lieferungen` | Parcels/Versand-Tracking | `/account/orders` + Tracking-App |
| `/profil/meine_abos` | Subscriptions | `/account/subscriptions` (Seal-Portal) |
| `/meine_boxen/{order_item_id}` | Einzelne Box-Detailseite | `/account/orders/{order_id}` (Order-Detail) |
| `/kuendigungen/{id}` | Kündigungs-Flow | `/account/subscriptions/{id}/cancel` (Seal) |
| `/abo-kuendingungen` | Kündigungs-Form | Subscription-Portal von Seal |

### 1.4 Bereits existierende Redirects im Alt-System

Diese Redirects sind in `routes/customers.rb` hardcoded und müssen nach Shopify übernommen werden:

```
/product_tests          → /produkt-test
/product_tests/*path    → /produkt-test/*path
/classic                → /box-bestellen/classic-box
/genuss                 → /box-bestellen/genuss-box
```

In Shopify dann (nach Box-Slug-Mapping):

```
/product_tests          → /pages/produkttest
/classic                → /products/classic-box
/genuss                 → /products/genuss-box
```

### 1.5 Webhooks und Sitemaps (nicht öffentlich)

| Alt-URL | Inhalt | Shopify-Ziel |
| --- | --- | --- |
| `/sitemaps/sitemap.xml` (auf S3) | XML-Sitemap | `/sitemap.xml` (Shopify-Standard, auto-generiert) |
| `/sitemaps/produkte.xml` (auf S3) | Produkt-Sitemap | Im Standard-Sitemap enthalten |
| `/sitemaps/box_offers.xml` (auf S3) | Box-Offer-Sitemap | Im Standard-Sitemap enthalten |
| `/webhooks/gocardless`, `/webhooks/adyen`, `/webhooks/diapay` | Payment-Webhooks | Shopify-Payments-Webhooks (intern) |

## 2. Slug-Historie aus `friendly_id_slugs`

Die Tabelle `friendly_id_slugs` speichert pro Sluggable (Edition, BoxOffer, Product) eine Historie aller alten Slugs. Beispiel-Schema:

```
id | slug                      | sluggable_id | sluggable_type | scope     | created_at
1  | wellness-box-alt          | 42           | BoxOffer       | null      | 2018-03-15
2  | wellness-box              | 42           | BoxOffer       | null      | 2020-07-21
3  | wellness-beauty-box       | 42           | BoxOffer       | null      | 2024-11-02
```

→ Aktueller Slug ist Eintrag mit jüngstem `created_at`. Die historischen sind für 301-Redirects relevant — beim Aufruf von `/box-bestellen/wellness-box-alt` muss Shopify auf `/products/wellness-beauty-box` umleiten.

## 3. Redirect-Map-Schema (CSV)

Shopify-Standard: Bulk-Import via Matrixify oder via `/admin/redirects.csv`.

Spaltenformat:

```csv
Redirect from,Redirect to
/box-bestellen/wellness-box,/products/wellness-beauty-box
/box-bestellen/wellness-box-alt,/products/wellness-beauty-box
/classic,/products/classic-box
/genuss,/products/genuss-box
/product_tests,/pages/produkttest
/kontakt,/pages/kontakt
/nutzungsbedingungen-agb,/policies/terms-of-service
/datenschutzerklaerung,/policies/privacy-policy
/impressum,/pages/impressum
```

**Optional erweiterbar** für Audit-Trail (Matrixify-Format):

```csv
Path,Target,ID,Command
/box-bestellen/wellness-box,/products/wellness-beauty-box,,MERGE
/box-bestellen/wellness-box-alt,/products/wellness-beauty-box,,MERGE
```

## 4. Daten-Quellen-Strategie

### 4.1 Box-Offer-Slugs

```sql
-- Live-Shop-DB
SELECT slug, '/box-bestellen/' || slug AS old_url,
       '/products/' || replace(slug, '-', '-') AS new_url
FROM box_offers
WHERE deleted_at IS NULL
ORDER BY id;
```

Plus historische Slugs:

```sql
SELECT fis.slug AS old_slug, bo.slug AS current_slug
FROM friendly_id_slugs fis
JOIN box_offers bo ON bo.id = fis.sluggable_id
WHERE fis.sluggable_type = 'BoxOffer'
  AND fis.slug != bo.slug;
```

### 4.2 Product-Slugs

```sql
SELECT slug, '/produkte/' || slug AS old_url,
       '/products/' || slug AS new_url
FROM products
WHERE deleted_at IS NULL;
```

Plus historische via `friendly_id_slugs` mit `sluggable_type = 'Product'`.

### 4.3 Sitemap-Crawl (Fallback)

Falls DB-Zugang vor S2 nicht möglich: Crawl der S3-Sitemaps:

```bash
curl -s "{s3_endpoint}/{bucket}/sitemaps/sitemap.xml" \
  | xmllint --xpath '//url/loc/text()' - \
  > all-urls.txt
```

Gibt alle aktiven URLs als Plain-Liste.

## 5. Beispiel-Redirect-Map mit echten Slug-Beispielen

Aus `app/controllers/concerns/customer_portal/seasonal_actions.rb` und `db/seeds.rb` extrahiert:

```csv
Redirect from,Redirect to
/box-bestellen/winterzauberbox-2025,/products/winterzauberbox-2025
/box-bestellen/winterzauberbox-xl-2025,/products/winterzauberbox-xl-2025
/box-bestellen/winterzauber-box-bundle-2025,/products/winterzauber-box-bundle-2025
/box-bestellen/sweet-winter-bundle-2025,/products/sweet-winter-bundle-2025
/box-bestellen/cool-box-trio-gratis-winterzauber,/products/cool-box-trio-gratis-winterzauber
/box-bestellen/geschenke-wohlfuehlbox-fuer-sie-2025,/products/geschenke-wohlfuehlbox-fuer-sie-2025
/box-bestellen/geschenke-wohlfuehlbox-fuer-ihn-2025,/products/geschenke-wohlfuehlbox-fuer-ihn-2025
/box-bestellen/wellness-winter-box-winterzauber,/products/wellness-winter-box-winterzauber
/box-bestellen/winter-beauty-box-2025,/products/winter-beauty-box-2025
/box-bestellen/wohlfuehl-winter-box-2025,/products/wohlfuehl-winter-box-2025
/box-bestellen/classic-box,/products/classic-box
/box-bestellen/genuss-box,/products/genuss-box
/box-bestellen/niceria-snack-box,/products/niceria-snack-box
/box-bestellen/cool-box-edition,/products/cool-box-edition
/classic,/products/classic-box
/genuss,/products/genuss-box
/product_tests,/pages/produkttest
/produkt-test,/pages/produkttest
/kontakt,/pages/kontakt
/nutzungsbedingungen-agb,/policies/terms-of-service
/nutzungsbedingungen-produkttests,/pages/agb-produkttests
/datenschutzerklaerung,/policies/privacy-policy
/verschenken,/pages/verschenken
/impressum,/pages/impressum
/profil,/account
/profil/meine_punkte,/account
/profil/freunde_werben,/account
/profil/prime-mitgliedschaft,/account
/profil/meine_bestellungen,/account/orders
/profil/meine_lieferungen,/account/orders
/profil/meine_abos,/account/subscriptions
```

Final-Erstellung erfolgt in Sprint **S11-T02** (URL-Redirect-Map einspielen). S1-T04 liefert nur das **Schema + Methode**.

## 6. Cutover-Implikationen

Beim DNS-Switch `brandnooz.de` → Shopify (Sprint S12-T03) müssen die Redirects **vorher** in Shopify eingespielt sein, sonst 404 auf Bestands-URLs aus Google-Index. Reihenfolge:

1. **S1-T04:** Schema + Methode definiert (dieses Ticket)
2. **S11-T01/T02:** Full-Slug-Export aus Live-Shop-DB + Matrixify-Import in Shopify
3. **S12-T02:** Letzte Delta-Migration aller seit S11-T01 neuen Slugs
4. **S12-T03:** DNS-Switch (Redirects sind bereits aktiv im Shopify-Backend)
5. **S12-T04:** Smoke-Test: Stichprobe 100 alter URLs ergibt 301 → korrekte neue URL

## 7. Workshop-Open-Punkte

1. **Customer-Portal-Routen:** sollen `/profil/...` URLs alle auf `/account` weiterleiten oder einzeln auf passendere Sub-Routen? CA 2.0 hat begrenzte URL-Struktur.
2. **`/produkt-test/...`-Dynamik:** wird das eine eigene App-Route (Custom-App) oder eine statische Page-Sammlung? Migration-Aufwand abhängig davon.
3. **Sitemap-Migration:** Standard-Shopify-Sitemap (`/sitemap.xml`) reicht aus, oder brauchen wir eigene SEO-Sitemaps (z. B. nach Marke segmentiert)?
4. **Blog-URLs aus WordPress** (Sprint S11-T03 — Blog-Migration): WordPress-URL-Struktur `/blog/{slug}` muss separat dokumentiert + redirected werden. Len ist laut Konzept-Doku zuständig.
5. **Subdomain-Redirects:** `b2b.brandnooz.de` bleibt aus dem Scope, aber `niceria-shop` und ggf. andere Subdomains brauchen klare Aussage.
6. **`/admin`-Routen:** alter Admin-Bereich bleibt im MGT-Portal — keine Migration auf Shopify-Admin. Nur sicherstellen, dass `/admin/*` nicht versehentlich auf Shopify gerichtet wird.

## 8. Verweise

- Live-Shop-Routes: `config/routes.rb` + `config/routes/customers.rb`
- DB: `friendly_id_slugs`-Tabelle für Slug-Historie
- Sprint-Plan Tickets S11-T02 (Redirect-Map einspielen), S12-T03 (DNS-Switch)
- Konzept-Doku Kap. 5.4 Cutover-Strategie
- Shopify-Doku zu Redirects: <https://help.shopify.com/en/manual/promoting-marketing/promoting-online-content/url-redirect>
