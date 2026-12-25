# Putzfee

Gemeinsamer Kalender für Putztage. Jede Person mit dem Link kann die Aufgaben und den Zahlungsstatus lesen und ändern. Keine Anmeldung erforderlich.

## Web-App auf GitHub Pages

Die aktuelle Oberfläche steht in web/main.tsx und app/globals.css. Sie verwendet direkt die Supabase-Datenbank und benötigt keinen weiteren App-Server. Die Datenbankstruktur steht in web/schema.sql. Nur zur Ersteinrichtung in einer leeren Datenbank ausführen. Der veröffentlichbare Schlüssel ist für den Client bestimmt.

Nach npm ci mit Node.js 22.13 oder neuer erzeugt node web/build.mjs die Dateien docs/plan.js und docs/plan.css. Den Inhalt von docs/ im Stammverzeichnis des Branches gh-pages veröffentlichen. Alternativ kann GitHub Pages aus main /docs ausliefern.

Die ältere Serverversion in app und worker verwendet eine separate D1-Datenbank. Änderungen dort werden nicht automatisch in den neuen Kalender übernommen.
