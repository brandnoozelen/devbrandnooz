# Cool-Box-Mechanik im Alt-System

> Audit aus Sprint S1-T02 (2026-05-11). Quelle: `~/Desktop/brandnooz-portal-readonly/`. Vorarbeit zur Architecture-Decision in [`../architecture/adr-001-cool-box.md`](../architecture/adr-001-cool-box.md).

## 1. Überraschungs-Finding

Es gibt im Alt-System **keine eigene Klasse `CoolBox`** und **keine Tabelle `cool_boxes`**. Cool Box ist eine Kombination existierender Konzepte:

1. **`Edition` mit `box_type = 'cool'`** als Klassifikation (Discriminator-Spalte)
2. **`BoxOffer`** mit Prepaid-Konfiguration (`number_of_contained_versions = 3 oder 4`)
3. **`Subscription`** mit `prepaid: true`, `status: 'running'`
4. **`OrderItem.delivery_on`** pro Lieferung als individuell wählbarer Pin-Point-Date

Damit ist die Mechanik in den **vorhandenen Domain-Objekten** abgebildet — keine Spezial-Logik, sondern intelligente Wiederverwendung.

## 2. Sequenz: Customer kauft eine Cool-Box

```mermaid
sequenceDiagram
    actor C as Customer
    participant PDP as Cool-Box-PDP
    participant Cart as Cart
    participant Order as Order/Checkout
    participant Sub as Subscription
    participant OI as OrderItem(s)
    participant Ship as Versand-System

    C->>PDP: ruft cool-box-trio Slug auf
    PDP->>PDP: lädt BoxOffer(slug, edition.box_type='cool',<br/>number_of_contained_versions=3, prepaid=true)
    PDP->>C: zeigt Bundle-Auswahl + Pin-Point-Date-Picker (pro Lieferung)
    C->>PDP: wählt 3er-Bundle + 3 individuelle Liefer-Daten

    C->>Cart: Add-to-Cart
    Cart->>Cart: OrderItem(offer_id, prepaid_subscription=true,<br/>count=1, extra_properties={delivery_dates: [d1,d2,d3]})

    C->>Order: Checkout abschliessen + zahlen
    Order->>Sub: erzeugt Subscription(prepaid=true, status='running',<br/>number_of_contained_versions=3)
    Order->>OI: erzeugt 3x OrderItem(orderable=Edition, delivery_on=di,<br/>type=SubsequentBox)
    Order-->>C: Zahlung erfolgreich (Vorauskauf-Wert)

    loop pro Lieferung (3x)
        Ship->>OI: pickt OrderItem WHERE delivery_on <= today + lead_days
        Ship->>Ship: erzeugt Parcel + Versand
        OI->>OI: markiert delivered
    end

    OI->>Sub: alle 3 Versionen ausgeliefert
    Sub->>Sub: status='ended', exported_parcels_counter=3
```

## 3. Daten-Modell-Aspekte

### 3.1 `editions.box_type`

`box_type` hat folgende bekannte Werte (aus `seed_single_edition` und `schema.rb`-Views):

| `box_type` | Bedeutung |
| --- | --- |
| `standard` | Default — reguläre Box (Adventskalender etc.) |
| `classic` | Classic-Abo-Box (langlebige Edition) |
| `wom` | Word-of-Mouth-Edition |
| `cool` | **Cool Box** — Vorauskauf-Modell mit Pin-Point-Date |

Die SQL-Views (`db/views/tableau_kundenbestelldaten_*.sql`) zeigen, dass `box_type='cool'` für Tableau-Reporting separat aggregiert wird (`laufende_cool_abos`, `cool_box_bezahlt_gesamt`, `coolbox_trio` etc.).

### 3.2 `BoxOffer` für Cool-Box

Aus den Slugs in `customer_portal/seasonal_actions.rb`:
- `cool-box-trio-...` — 3er-Bundle als regulärer Cool-Box-Kauf
- `cool-box-trio-gratis-winterzauber` — 3er-Bundle als gratis Add-on zu Winterzauber-Box
- `classic-box-gratis-cool-november-2025` — Cool-Box als gratis Promo zu Classic-Box-Abo

Das BoxOffer für Cool Box hat:
- `number_of_contained_versions: 3` (oder 4)
- `duration: 'limited'` (begrenzte Anzahl Lieferungen)
- `purchasable`: Edition mit `box_type = 'cool'`

### 3.3 `Subscription` Prepaid-Mode

`subscriptions`-Tabelle (aus `db/schema.rb`):
- `prepaid: boolean` — true bei Cool-Box-Vorauskauf
- `number_of_contained_versions: integer` — 3 oder 4
- `orders_count: integer` — wie viele der vorausgezahlten Lieferungen schon abgewickelt sind
- `exported_parcels_counter: integer` — Versand-Tracking
- `status: string` — `running`, `ended`, etc.
- `duration: 'limited'` (kommt nach Auslieferung der letzten Box auf `ended`)

### 3.4 `OrderItem.delivery_on` — der Pin-Point-Date

Das Schlüsselfeld für Cool-Box. Im Alt-System trägt jedes `OrderItem` ein individuelles `delivery_on`-Datum, das vom Customer beim Kauf wählbar ist und im Customer-Portal **nachträglich änderbar** ist (vor dem `days_in_advance_for_parcel_list_creation`-Stichtag).

Weitere relevante OrderItem-Felder:
- `prepaid_subscription: boolean` — true bei Cool-Box-Order-Items
- `extra_properties: text` — vermutlich JSON mit Customizing (Versand-Adresse pro Lieferung etc.)
- `provider_reference: string` — externe Kopplung
- `as_voucher: boolean` — Cool-Box kann auch als Voucher (Geschenk) verkauft werden

### 3.5 Customer-Portal-Mechanik

Im Customer-Portal kann der Customer:
- Pro nicht-versandtem OrderItem das `delivery_on`-Datum ändern (bis zum Stichtag `delivery_on - days_in_advance_for_parcel_list_creation`)
- Die Versand-Adresse pro Lieferung anpassen (`extra_properties`)
- Eine Lieferung **als Geschenk verschicken** (`personal_message` auf OrderItem)
- Eine Lieferung **pausieren** oder **stornieren** (vor dem Stichtag)

## 4. Was macht das komplex?

| Anforderung | Komplexität |
| --- | --- |
| Pin-Point-Date pro Lieferung | Wählbar beim Kauf + änderbar bis Stichtag |
| Adresse pro Lieferung | Jedes OrderItem hat eigene Versand-Daten |
| Geschenk-Modus pro Lieferung | OrderItem-Property `as_voucher` / `personal_message` |
| Pausieren / stornieren einzelner Lieferungen | Subscription bleibt running, nur einzelnes OrderItem wird angepasst |
| Versand-Auslösung durch `delivery_on <= today + lead_days` | Versand-Job läuft täglich und pickt fällige OrderItems |
| Anzeige der verbleibenden Lieferungen | `number_of_contained_versions - exported_parcels_counter` |

## 5. Was ist im Shopify-Standard NICHT abbildbar

Standard-Shopify (auch Plus, auch mit Shopify Subscriptions APIs) hat **kein Konzept für „mehrere unabhängige Lieferungen mit individuell wählbarem Liefertermin innerhalb eines Vorauskaufs"**.

- **Selling Plan**: legt eine regelmäßige Frequenz fest (monatlich, quartalsweise) — keine individuell wählbaren Daten.
- **Prepaid Selling Plan**: kann mehrere Lieferungen voraus abrechnen, aber **alle in fixer Frequenz**.
- **Discount-Code**: Customer kann beim Einlösen ein neues Produkt kaufen, aber das ist UX-suboptimal („was kaufe ich mit meinem Cool-Box-Gutschein?").

Daher ist Cool Box ein **Custom-Build-Kandidat**. Die ADR-001 evaluiert drei Wege.

## 6. Workshop-Open-Punkte

1. **Bundle-Größen**: Sind nur 3er und 4er erlaubt, oder gibt's mehr (5er, 12er-Cool-Trio)?
2. **Lead-Time**: Wie weit im Voraus muss der Customer das `delivery_on` festlegen? (`days_in_advance_for_parcel_list_creation` pro Edition, aber zentrale Regel?)
3. **Was passiert bei verpasstem Liefertermin**: automatisch verlängert, oder Lieferung verfällt?
4. **Pause-Logik**: kann der Customer eine einzelne Lieferung auf unbestimmte Zeit pausieren, oder nur verschieben?
5. **Bestand-Mechanik bei Cool-Box**: zählt `sold_amount` direkt beim Kauf hoch (Vorauskauf = sold), oder erst beim Versand?
6. **Adressänderung Frist**: vor welcher Zeit relativ zum Liefertermin kann die Adresse geändert werden?

## 7. Verweise

- ADR: [`../architecture/adr-001-cool-box.md`](../architecture/adr-001-cool-box.md)
- Übergeordnetes Datenmodell: [`data-model.md`](data-model.md)
- Mapping-Spec: [`mapping-spec.md`](mapping-spec.md) (Open-Punkt 2 — referenziert dieses Dokument)
- Live-Shop-Klon: `~/Desktop/brandnooz-portal-readonly/`
- Konzept-Doku Kap. 1.4 (Top-Risiko #3: Cool-Box-Mechanik)
- Sprint-Plan Tab `2_Gap-Analyse` Zeile „Cool Box Vorauskauf" (Status ROT)
