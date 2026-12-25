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
npm run start
```

Den Migrationsbefehl einmal pro neuer lokaler Datenbank ausführen. Die vom Server angezeigte lokale Adresse öffnen.

## Betrieb

Die Anwendung setzt eine Zugangskontrolle durch den Hostingdienst voraus. Bei eigener Bereitstellung die gesamte App einschliesslich /api/days für berechtigte Personen schützen. Alle Personen mit Zugriff können die gemeinsamen Einträge lesen und ändern. Die Hosting-Konfiguration enthält keine Produktionskennung.
