# HV-Einlass – AMAG Soft AG

Webseite für den Einlass zur Hauptversammlung 2026 der AMAG Soft AG: Sie lädt das Aktienregister, lässt Aktionäre suchen und filtern, checkt sie ein und zeigt die aktuelle Präsenz.

## Funktionen

- **Aktienregister laden:** `data/shareholders.json` wird per `fetch` geladen und als Tabelle angezeigt. Schlägt das Laden fehl, erscheint eine Fehlermeldung mit HTTP-Status.
- **Tabelle:** Nr., Name, Typ, Wohnort, Aktien und Status. Hat ein Aktionär weitere Anschriften, steht hinter dem Wohnort z. B. „(+1)“. Aktien werden deutsch formatiert (`18.000`).
- **Suche:** findet Namen, die den Begriff enthalten (Groß- und Kleinschreibung egal), und die Aktionärsnummer bei genauer Übereinstimmung.
- **Stadtfilter:** Die Auswahlliste wird aus allen Anschriften erzeugt (jede Stadt einmal, alphabetisch). Ein Aktionär wird angezeigt, wenn **mindestens eine** seiner Anschriften in der gewählten Stadt liegt.
- **Beide Filter gemeinsam** mit Trefferzähler („7 von 20 Aktionären“ bzw. „Kein Aktionär gefunden.“).
- **Einchecken:** Button „Einchecken“ je Zeile, anwesende Aktionäre werden mit „✓ anwesend“ markiert und farbig hervorgehoben. Die Nummern werden im `localStorage` unter `hv-checkins` gespeichert und bleiben nach dem Neuladen erhalten.
- **Präsenz:** Anwesende und Stimmen über **alle** Aktionäre, unabhängig vom Filter, z. B. „Anwesend: 4 von 20 Aktionären · 43.000 von 100.000 Stimmen (43,0 %)“.

## Starten

1. `HvEinlass/HvEinlass.slnx` in **Visual Studio** öffnen (Workload „ASP.NET und Webentwicklung“, .NET 9).
2. Mit **F5** starten.
3. Die Seite öffnet sich unter **https://localhost:7090** (alternativ http://localhost:5187).

Hinweis: Die Seite muss über einen Webserver laufen. Direkt als Datei geöffnet (`file://`) blockiert der Browser `fetch`.

Check-ins zurücksetzen: Entwicklertools (F12) → *Anwendung* → *Lokaler Speicher* → Eintrag `hv-checkins` löschen.

## Technik

- **HTML:** semantischer Aufbau mit `header`, `main`, `section`, `footer`, `label`, `table`
- **CSS:** Farben und Abstände als Custom Properties (`:root`, `var(...)`)
- **JavaScript:** `async`/`await` mit `fetch`, `createElement`/`textContent`, `filter`, `find`, `some`, `includes`, `reduce`, `Set`, `localeCompare`, `toLocaleString("de-DE")`, `localStorage` mit `JSON.stringify`/`JSON.parse`, Event Delegation über `data-id`
- **ASP.NET Core (leeres Projekt):** liefert nur die statischen Dateien aus `wwwroot` aus (`UseDefaultFiles`, `UseStaticFiles`)

## Projektstruktur

```text
HV-Einlass/
├── Aufgabe/
│   └── aufgabe.md                 Aufgabenstellung
├── HvEinlass/
│   ├── HvEinlass.slnx             Projektmappe
│   ├── HvEinlass.csproj
│   ├── Program.cs                 Webserver für die statischen Dateien
│   ├── Properties/
│   │   └── launchSettings.json    Adressen und Ports
│   └── wwwroot/
│       ├── index.html             Seitenaufbau
│       ├── style.css              Gestaltung
│       ├── app.js                 Laden, Filtern, Einchecken, Präsenz
│       └── data/
│           └── shareholders.json  Aktienregister (20 Aktionäre)
└── README.md
```

## Kontrollwerte

Alle Kontrollwerte aus der Aufgabe wurden im Browser geprüft und stimmen.

| Prüfung | Erwartet | Ergebnis |
|---|---|---|
| Tabelle ohne Filter | 20 Zeilen, zusammen 100.000 Aktien | ✓ |
| Zweite Anschrift „(+1)“ | Nr. 18, 33, 47, 66 | ✓ |
| Auswahlliste Stadt | 8 Städte | ✓ |
| Stadt „Köln“ | 7 Treffer (inkl. Nr. 66 mit Zustellanschrift in Köln) | ✓ |
| Suche „ann“ | 3 Treffer (Nr. 25, 40, 55) | ✓ |
| Suche „25“ | 1 Treffer (Hannah Müller) | ✓ |
| Stadt „Köln“ + Suche „er“ | 5 Treffer | ✓ |
| Suche „xyz“ | „Kein Aktionär gefunden.“ | ✓ |
| Nr. 3, 7, 25, 62 einchecken | 4 von 20 Aktionären · 43.000 von 100.000 Stimmen (43,0 %) | ✓ |
| Nach F5 | Stand unverändert, `hv-checkins` = `[3,7,25,62]` | ✓ |
