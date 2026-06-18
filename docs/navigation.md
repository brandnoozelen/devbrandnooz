# Hauptnavigation / Mega-Menü

Das Mega-Menü (`sections/brandnooz-header.liquid` + `snippets/brandnooz-mega-nav.liquid`)
rendert **ausschließlich** die im Header gewählte Shopify-Linklist
(`section.settings.menu`). Inhalte werden also im **Admin → Navigation** gepflegt,
nicht im Code.

## Ebenen-Logik

- **Ebene 1** = Hauptnavigationspunkt (Trigger im Header).
- **Ebene 2** = Spaltenüberschrift; ist eine URL gesetzt, wird die Überschrift zum
  „Alle …"-Link. Ebene-2-Punkte **ohne** Kinder werden in einer reinen Link-Spalte
  gebündelt.
- **Ebene 3** = Links innerhalb der Spalte.

## Promo-Kacheln

Bis zu **2 Bild-Kacheln je Hauptpunkt** werden als Section-Blocks vom Typ
`mega_menu_promo` im Theme-Editor gepflegt (Feld `parent_menu_item` = exakter
Titel des Ebene-1-Punkts). Ohne Bild wird die Kachel übersprungen.

## Soll-Struktur der Linklist (im Admin anlegen)

> **„Inspiration" wird bewusst NICHT übernommen.**

```
Boxen
├─ Alle Boxen
├─ Jeden Monat neu
│  ├─ Classic Box
│  ├─ goodnooz Box
│  ├─ Cool Box
│  ├─ Feinkost Box
│  └─ Vegane Box
├─ Themenboxen
│  ├─ Fußball WM Box
│  ├─ Grill & BBQ Box
│  └─ Airfryer Box
├─ Aktionsboxen
│  ├─ Hitzefrei Box
│  └─ XXL Deal Juni
├─ Adventskalender
│  └─ Classic Adventskalender
└─ Geschenke
   ├─ Geschenkabo
   ├─ Geburtstagsbox
   └─ Muttertagsbox

Produkt-Shop
├─ Alle Produkte
├─ Müsli & Backwaren
│  ├─ Müsli, Haferflocken & Porridge
│  ├─ Cerealien
│  ├─ Süße Backwaren
│  └─ Brot, Toast & Zwieback
├─ Brotaufstriche
│  ├─ Marmelade
│  ├─ Honig
│  ├─ Nuss- & Schokocreme
│  ├─ Herzhafte Aufstriche
│  └─ Butter & Margarine
└─ Milchprodukte & Alternativen
   ├─ Milch- & Milchalternativen
   ├─ Milch- & Kakaogetränke
   ├─ Joghurt
   └─ Quark

Produkttests
├─ Alle Produkttests
├─ Aktuelle Produkttests
│  └─ Deli Reform Omega-3 Daily
└─ Vergangene Produkttests
   ├─ Cool Box März
   └─ Chantré Cuvée Rouge

Highlights
├─ Alle Highlights
├─ WM-Fieber
├─ Weihnachtsmarkt
├─ Wunschboxen-Bundles
└─ Neu: Airfryer Box

Community
├─ Noozie Punkte
├─ Freunde werben
├─ Prime
└─ Folge uns
```

`Highlights` und `Community` haben überwiegend flache Ebene-2-Punkte → sie werden
als reine Link-Spalte gerendert (kein Sub-Akkordeon nötig).
