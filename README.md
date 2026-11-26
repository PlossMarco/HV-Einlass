# HV-Einlass – AMAG Soft AG

Webseite für den Einlass zur Hauptversammlung 2026 der AMAG Soft AG: Sie lädt das Aktienregister von einer eigenen Web-API, lässt Aktionäre suchen und filtern, checkt sie ein und zeigt die aktuelle Präsenz.

## Funktionen

### Webseite

- **Aktienregister laden:** Beim Start werden alle Aktionäre per `fetch` von `GET /api/shareholders` geladen und als Tabelle angezeigt. Antwortet der Server mit einem Fehler, erscheint eine Meldung mit HTTP-Status. Ist der Server nicht erreichbar, erscheint „Server nicht erreichbar.“
- **Tabelle:** Nr., Name, Typ, Wohnort, Aktien und Status. Hat ein Aktionär weitere Anschriften, steht hinter dem Wohnort z. B. „(+1)“. Aktien werden deutsch formatiert (`18.000`).
- **Suche:** findet Namen, die den Begriff enthalten (Groß- und Kleinschreibung egal), und die Aktionärsnummer bei genauer Übereinstimmung.
- **Stadtfilter:** Die Auswahlliste wird aus allen Anschriften erzeugt (jede Stadt einmal, alphabetisch). Bei Auswahl einer Stadt fragt die Seite den Server ab (`GET /api/shareholders?city=…`, URL mit `URLSearchParams` gebaut). Treffer sind alle Aktionäre mit **mindestens einer** Anschrift in der Stadt.
- **Beide Filter gemeinsam** mit Trefferzähler („7 von 20 Aktionären“ bzw. „Kein Aktionär gefunden.“).
- **Einchecken:** Button „Einchecken“ je Zeile, anwesende Aktionäre werden mit „✓ anwesend“ markiert und farbig hervorgehoben. Die Nummern werden im `localStorage` unter `hv-checkins` gespeichert und bleiben nach dem Neuladen erhalten. Die API bietet nur GET an, die Check-ins bleiben deshalb im Browser.
- **Präsenz:** Anwesende und Stimmen über **alle** Aktionäre (die beim Start geladene Gesamtliste), unabhängig vom Filter, z. B. „Anwesend: 4 von 20 Aktionären · 43.000 von 100.000 Stimmen (43,0 %)“.

### Web-API (ASP.NET Core Minimal API)

Die API liest beim Start `Daten/shareholders.json` ein und hält die Aktionäre als Liste im Arbeitsspeicher. Eine Datenbank wird nicht verwendet.

| Endpunkt | Beschreibung | Antwort |
|---|---|---|
| `GET /api/shareholders` | alle Aktionäre | 200 + JSON-Liste |
| `GET /api/shareholders?city=Köln` | mit mindestens einer Anschrift in der Stadt | 200 + JSON-Liste (ggf. `[]`) |
| `GET /api/shareholders?name=ann` | Name enthält den Begriff | 200 + JSON-Liste |
| `GET /api/shareholders?type=institutionell` | Typ genau gleich | 200 + JSON-Liste |
| `GET /api/shareholders/{id}` | genau ein Aktionär | 200 + JSON, **404** wenn es die Nummer nicht gibt |

Die Query-Parameter sind optional und kombinierbar (z. B. `?city=Köln&name=er`). Groß- und Kleinschreibung spielt keine Rolle.

**Kein CORS nötig:** Webseite und API werden vom **selben** ASP.NET-Core-Server ausgeliefert (gleicher Ursprung `https://localhost:7090`). Die Aufgabe erlaubt diese Variante ausdrücklich („statische Files auch vom Server ausliefern“). Eine CORS-Freigabe wäre nur nötig, wenn die Seite z. B. über Live Server auf Port 5500 liefe.

## Starten

1. `HvEinlass/HvEinlass.slnx` in **Visual Studio** öffnen (Workload „ASP.NET und Webentwicklung“, .NET 9).
2. Mit **F5** starten.
3. Die Seite öffnet sich unter **https://localhost:7090** (alternativ http://localhost:5187). Die API ist unter derselben Adresse erreichbar, z. B. https://localhost:7090/api/shareholders.

Check-ins zurücksetzen: Entwicklertools (F12) → *Anwendung* → *Lokaler Speicher* → Eintrag `hv-checkins` löschen.

„Server nicht erreichbar.“ testen: Entwicklertools (F12) → *Netzwerk* → Rechtsklick auf die Anfrage `shareholders` → *Anforderungs-URL blockieren* → neu laden bzw. eine Stadt wählen.

## Technik

- **HTML:** semantischer Aufbau mit `header`, `main`, `section`, `footer`, `label`, `table`
- **CSS:** Farben und Abstände als Custom Properties (`:root`, `var(...)`)
- **JavaScript:** `async`/`await` mit `fetch` und `try`/`catch`, `URLSearchParams`, `createElement`/`textContent`, `filter`, `find`, `some`, `includes`, `reduce`, `Set`, `localeCompare`, `toLocaleString("de-DE")`, `localStorage` mit `JSON.stringify`/`JSON.parse`, Event Delegation über `data-id`
- **C# / ASP.NET Core 9 (Minimal API):** `record`s `Shareholder` und `Address`, `System.Text.Json` mit `JsonSerializerOptions.Web` (camelCase), `MapGet` mit Parameterbindung (`string? city`, `{id:int}`), LINQ (`Where`, `Any`, `FirstOrDefault`), `Results.Ok` / `Results.NotFound`, `UseDefaultFiles` und `UseStaticFiles` für `wwwroot`

## Projektstruktur

```text
HV-Einlass/
├── Aufgabe/
│   ├── aufgabe.md                 Aufgabenstellung
│   └── sequenz_webapi.puml        Sequenzdiagramm (PlantUML) mit 404-Ablauf
├── HvEinlass/
│   ├── HvEinlass.slnx             Projektmappe
│   ├── HvEinlass.csproj
│   ├── Program.cs                 Daten einlesen, API-Endpunkte, statische Dateien
│   ├── Model.cs                   records Shareholder und Address
│   ├── Daten/
│   │   └── shareholders.json      Aktienregister für die API (20 Aktionäre)
│   ├── Properties/
│   │   └── launchSettings.json    Adressen und Ports
│   └── wwwroot/
│       ├── index.html             Seitenaufbau
│       ├── style.css              Gestaltung
│       ├── app.js                 Laden, Filtern, Einchecken, Präsenz
│       └── data/
│           └── shareholders.json  ursprüngliche Datenquelle aus Aufgabe 1–3
└── README.md
```

## Kontrollwerte

Alle Kontrollwerte aus der Aufgabe wurden im Browser geprüft und stimmen.

### Webseite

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
| Anfrage blockiert | „Server nicht erreichbar.“ | ✓ |

### Web-API

| Endpunkt | Erwartet | Ergebnis |
|---|---|---|
| `GET /api/shareholders` | 200, 20 Aktionäre | ✓ |
| `GET /api/shareholders?city=Köln` | 200, 7 Aktionäre | ✓ |
| `GET /api/shareholders?city=Hamburg` | 200, `[]` | ✓ |
| `GET /api/shareholders/25` | 200, Hannah Müller | ✓ |
| `GET /api/shareholders/99` | 404 | ✓ |
| `?name=ann` · `?type=institutionell` · `?city=Köln&name=er` | 200, 3 · 5 · 5 | ✓ |
