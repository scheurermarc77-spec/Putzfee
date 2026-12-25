# Putzfee

Gemeinsamer Putzkalender mit neun nummerierten Aufgaben, aufklappbaren Hinweisen und einem Kästchen für die Zahlung. Ein vollständig abgehakter Tag erscheint grün.

## Was wird gespeichert?

Der Quellcode enthält die Putzanleitung. Die Web-App speichert die Tagesdaten separat in Cloudflare D1. Das Repository enthält nur die Datenbankstruktur. Änderungen an der laufenden App werden nicht automatisch mit GitHub abgeglichen.

## Lokal testen

Node.js ab 22.13 und npm verwenden. Im Projektordner ausführen.

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_natural_centennial.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_burly_roxanne_simpson.sql
npm run start
```

Beide Migrationsbefehle jeweils einmal pro neuer lokaler Datenbank ausführen. Die vom Server angezeigte lokale Adresse öffnen.

## Betrieb

Der Kalender ist ohne Anmeldung zugänglich. Alle mit dem Link können die Aufgaben und den Zahlungsstatus lesen und ändern. Die App benötigt eine D1-Datenbank mit der Bindung DB.
