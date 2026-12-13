# Menüplaner

Haushalts-Menüplaner als statische Web-App (GitHub Pages) mit Sync über Firebase.

- **Vorrat** nach Kategorien, +/− und Menge antippen zum Ändern; **Quittung** per Foto (Texterkennung auf dem Gerät) oder PDF importieren und auswählen, was übernommen wird.
- **Kochen**: Vorschläge nach vorhandenen Zutaten und Mengen, ohne No-Gos der Mitessenden, mit Abzug für «mag nicht» und Bonus für Migros-Aktionen. «Gekocht» zieht die Zutaten vom Vorrat ab.
- **Rezepte**: Grundsammlung, eigene Rezepte von Hand oder per Link (liest schema.org-Rezeptdaten, z.B. Migusto, Fooby, Betty Bossi, Swissmilk).
- **Einkauf**: automatisch aus fehlenden Zutaten; Gekauftes wandert in den Vorrat. Aktionen der Woche hier eintragen (gelten 7 Tage).
- **Haushalt**: Personen mit No-Gos/Vorlieben, Einladungslink, Beitrittsanfragen freigeben.

## Einrichtung (einmalig)

1. **Firebase Console → Authentication → Sign-in method**: Google aktivieren.
2. **Authentication → Settings → Authorized domains**: `acceptable-vibecoding.github.io` hinzufügen.
3. **Firestore → Rules**: Inhalt von [`firestore.rules`](firestore.rules) einfügen und veröffentlichen. *Wichtig* – ohne diese Regeln (bzw. im Testmodus) wären die Daten offen.
4. **GitHub → Settings → Pages → Source: GitHub Actions**. Jeder Push auf `main` baut und veröffentlicht.

## Sicherheit

- Die Firebase-Konfiguration in `src/firebase.ts` ist öffentlich und kein Geheimnis; Zugriff regeln allein die Firestore-Regeln.
- Nur Mitglieder (`members` im Haushalt) lesen/schreiben Haushaltsdaten. Neue Personen stellen eine Beitrittsanfrage, ein Mitglied gibt frei. Getestet in `tests/rules.test.ts`.
- Kein API-Schlüssel nötig: Vorschläge laufen lokal, Texterkennung (Tesseract) läuft im Browser, Rezept-Links werden über einen öffentlichen CORS-Proxy geladen (nur die öffentliche Rezeptseite wird übertragen).
- Strenge Content-Security-Policy im Build (`vite.config.ts`).

## Entwicklung

```bash
npm install
npm run dev          # http://localhost:5173  (mit ?emu gegen lokale Firebase-Emulatoren)
npm test             # Logik-Tests
npm run test:rules   # Sicherheitsregeln im Firestore-Emulator (Java nötig)
npm run build
```
