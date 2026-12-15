# ROAST – Online-Shop

Shop-Website für ROAST (Projekt YES, ESC La Neuveville).
4 Kaffeesorten × 5 Varianten = 20 Produkte, Warenkorb, Deutsch/Französisch,
Online-Zahlung über **Stripe** (Karte, TWINT, Klarna, Apple Pay, Google Pay)
oder Barzahlung bei Abholung. Jede Bestellung kommt per E-Mail an **roast@businesspiazza.ch**.

## Aufbau

| Datei / Ordner | Zweck |
|---|---|
| `index.html` | Startseite mit Shop, Über uns, FAQ, Kontakt, Warenkorb und Kasse |
| `erfolg.html` | Seite nach erfolgreicher Zahlung |
| `impressum.html`, `datenschutz.html`, `agb.html` | Rechtliches (DE + FR) |
| `shared/products.js` | **Alle Preise, Versandkosten, Mail-Adresse.** Nur hier ändern. |
| `assets/js/config.js` | Web3Forms-Key eintragen |
| `assets/js/i18n.js` | Alle Texte DE/FR |
| `functions/api/checkout.js` | Server: erstellt die Stripe-Zahlung (Preise kommen vom Server, nicht vom Browser) |
| `functions/api/session.js` | Server: prüft nach der Zahlung, ob wirklich bezahlt wurde |

## Ablauf einer Bestellung

1. Kunde legt Produkte in den Warenkorb → Kasse → füllt Name, E-Mail, Telefon, Adresse aus.
2. **Sofort** geht eine Mail „Neue Bestellung R…“ an roast@businesspiazza.ch (über Web3Forms).
3. Online-Zahlung: Weiterleitung zu Stripe → nach Zahlung zweite Mail „BEZAHLT ✓“.
   Zusätzlich schickt Stripe selbst eine Benachrichtigung (siehe Schritt 3 unten).
4. Abholung + Barzahlung: nur die erste Mail, Kunde sieht eine Bestätigung mit Bestellnummer.

> Mail 1 ohne Mail 2 = Kunde hat die Zahlung abgebrochen. **Erst liefern, wenn im Stripe-Dashboard „Succeeded“ steht.**

---

## Inbetriebnahme (ca. 20 Minuten)

### 1. Web3Forms (Bestellmails) – gratis
1. Auf https://web3forms.com mit **roast@businesspiazza.ch** einen Access Key erstellen.
2. Key in `assets/js/config.js` bei `WEB3FORMS_KEY` eintragen, committen.
   Gratis-Plan: 250 Mails pro Monat.

### 2. Cloudflare Pages (Hosting) – gratis, kommerzielle Nutzung erlaubt
1. https://dash.cloudflare.com → **Workers & Pages → Create → Pages → Connect to Git**.
2. Dieses GitHub-Repository auswählen.
3. Build-Einstellungen: Framework **None**, Build command **leer**, Output directory **/** (bzw. leer).
4. Deploy. Die Seite läuft dann unter `https://<name>.pages.dev`.

### 3. Stripe
1. Stripe-Dashboard → **Developers → API keys** → Secret key kopieren.
   Zum Testen zuerst `sk_test_...`, für echte Zahlungen `sk_live_...`.
2. Cloudflare → dein Pages-Projekt → **Settings → Variables and Secrets** →
   `STRIPE_SECRET_KEY` als **Secret** (verschlüsselt) eintragen → neu deployen.
3. Stripe → **Settings → Payment methods**: **Cards, TWINT, Klarna, Apple Pay, Google Pay** einschalten.
   Die Kasse zeigt automatisch alles an, was dort aktiv ist.
4. Stripe → **Settings → Business → Customer emails**: „Successful payments“ einschalten (Quittung an Kunden).
5. Stripe → **Profil → Communication preferences**: „Successful payments“ einschalten (Mail an euch).

### 4. Testen
Mit `sk_test_...` eine Bestellung machen, Testkarte `4242 4242 4242 4242`, beliebiges Datum in der Zukunft, beliebige CVC.
Prüfen: Mail 1 und Mail 2 kommen an, Zahlung erscheint im Stripe-Dashboard.
Danach auf `sk_live_...` umstellen.

### 5. Eigene Domain (optional)
Cloudflare Pages → **Custom domains** → z. B. `roast-cafe.ch` verbinden.

---

## Preise ändern
`shared/products.js` öffnen, Zahl ändern, committen. Shop **und** Kasse übernehmen die neuen Preise automatisch.

## Lokal ansehen
```bash
npx wrangler pages dev .     # mit Kasse (braucht STRIPE_SECRET_KEY in .dev.vars)
# oder nur die Seite:
python3 -m http.server 8000
```
