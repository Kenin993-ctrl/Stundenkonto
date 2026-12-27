# Stundenkonto

Zeiterfassung als Website und App für den Home-Bildschirm: Kommen, Pause, Gehen, Saldo und Auswertung. In diesem Repository stehen keine persönlichen Daten.

- **Daten:** in derselben Firebase-Datenbank wie „Unser Haushalt“, in einem eigenen Bereich. Jedes Konto sieht nur die eigenen Einträge (`firestore.rules`).
- **Verbindung:** `seite/konfig.js`.
- **Ohne Internet:** Einträge bleiben auf dem Gerät und werden später übertragen.
- **Export:** in der App unter Auswertung, „Als CSV speichern“. Diese Datei nie hier hochladen.
- **Datenbank-Code ändern:** `quelle/daten.js` bearbeiten, dann `npm install && npm run build`.
