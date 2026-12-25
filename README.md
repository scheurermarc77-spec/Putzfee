# Putzfee

Gemeinsamer Kalender für Putztage. Jede Person mit dem Link kann die Aufgaben und den Zahlungsstatus lesen und ändern. Keine Anmeldung erforderlich.

## GitHub Pages

GitHub Pages veröffentlicht den Stammordner von main. Die Startseite lädt die Dateien aus docs/. Nach Änderungen an web/main.tsx, web/extra.css oder app/globals.css mit npm ci und node web/build.mjs neu bauen und docs/ mit einchecken.

Für eine leere Supabase-Instanz web/schema.sql, web/settings.sql web/details.sql und danach web/timer.sql einmalig anwenden. Einen bcrypt-Hash nur serverseitig in putzfee.config.pass hinterlegen. Ohne Hash sind die Einstellungen gesperrt. Die Web-App greift über pf_plan, pf_edit und pf_settings auf die Daten zu. Der öffentliche Kalender erlaubt allen Besuchern, Tage nach Bestätigung zu entfernen. Die Bestätigung erfolgt im Browser. Entfernte Tage sind im Kalender ausgeblendet und werden bei erneuter Nutzung des Datums durch einen neuen Eintrag ersetzt.

In den Einstellungen steht jede Zeile für eine Detailaufgabe. Eine umbenannte Zeile gilt als neue Detailaufgabe. Das Hauptkästchen schaltet alle Details gemeinsam um.

Der gemeinsame Timer je Kalendertag zählt drei Stunden aktive Putzzeit. Start, Pause, Fortsetzung und Ende werden mit Serverzeit gespeichert und in Schweizer Ortszeit dargestellt.
