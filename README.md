# Menüplaner

**App öffnen: https://acceptable-vibecoding.github.io/Meal-Planner/**

Menüplaner für den Haushalt: Vorrat erfassen, passende Rezepte vorschlagen lassen, Einkaufsliste führen – synchron auf allen Handys.

- **Vorrat** – Zutaten nach Kategorien, Mengen mit +/−, Quittung per Foto oder PDF einlesen.
- **Kochen** – Vorschläge aus dem, was da ist; No-Gos und Abneigungen jeder Person werden berücksichtigt, Migros-Aktionen bevorzugt.
- **Rezepte** – Grundsammlung, eigene Rezepte von Hand oder per Link.
- **Einkauf** – fehlende Zutaten landen auf der Liste, Gekauftes wandert in den Vorrat.
- **Haushalt** – Personen, Einladungslink, Beitrittsanfragen freigeben.

**Loslegen:** Link öffnen, mit Google oder E-Mail anmelden, Haushalt erstellen. Andere über *Haushalt → Link teilen* einladen und ihre Anfrage freigeben. Tipp: im Browser «Zum Home-Bildschirm» wählen, dann startet sie wie eine App.

<details><summary>Für Entwickler</summary>

Vite + Preact, Firebase (Auth + Firestore). Jeder Push auf `main` wird getestet und auf GitHub Pages veröffentlicht.

```bash
npm install && npm run dev   # lokal
npm test                     # Tests
npm run test:rules           # Firestore-Regeln im Emulator
```

Firestore-Regeln stehen in `firestore.rules` und müssen in der Firebase-Konsole veröffentlicht sein.
</details>
