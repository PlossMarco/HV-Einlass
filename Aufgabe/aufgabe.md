# HV-Einlass – Mini-Projekt mit Fetch-API und eigener Web-API

## Ausgangssituation

Die **AMAG Soft AG** lädt zur jährlichen **Hauptversammlung (HV)** nach Köln ein. Jede Aktie gewährt dort **eine Stimme**. Am Einlass werden die Gäste im **Aktienregister** gesucht, über ihre Anschrift identifiziert und **eingecheckt**. Die Versammlungsleitung benötigt jederzeit die **Präsenz**, also die Zahl der im Saal vertretenen Stimmen.

Statt ausgedruckter Listen soll eine **Webseite** entstehen. Das Aktienregister mit 20 Aktionären liegt als `data/shareholders.json` vor. Das Datenformat folgt der IHK-Prüfung AP2 Sommer 2024 (AMAG Soft AG) und ist leicht erweitert.

| Teil | Inhalt |
|---|---|
| **Basis** (Aufgaben 1–3) | Webseite lädt die JSON-Datei per `fetch`: Tabelle, Suche, Stadtfilter, Check-in mit `localStorage` |
| **Erweiterung** (Aufgabe 4, optional) | eigene **Web-API** mit ASP.NET Core (nur GET), Webseite wird darauf umgestellt |

### User Stories

- Als Einlass-Mitarbeiter möchte ich **alle Aktionäre in einer Tabelle** sehen.
- Als Einlass-Mitarbeiter möchte ich nach **Name oder Aktionärsnummer suchen** und nach **Stadt filtern**, um einen Gast schnell zu finden.
- Als Einlass-Mitarbeiter möchte ich einen Aktionär **einchecken**. Die Check-ins sollen **ein Neuladen der Seite überstehen**.
- Als Versammlungsleitung möchte ich die **Präsenz** sehen (anwesende Aktionäre und Stimmen).

---

## Anwendungsfalldiagramm

```plantuml
@startuml
left to right direction
skinparam actorStyle awesome
skinparam packageStyle rectangle

title HV-Einlass – AMAG Soft AG

actor "Einlass-\nMitarbeiter" as MA
actor "Versammlungs-\nleitung" as VL
rectangle "Aktienregister\n(shareholders.json\nbzw. Web-API)" as Reg <<System>>

rectangle "HV-Einlass (Webseite)" {
  usecase "Aktionärsliste\nanzeigen" as UC1
  usecase "Aktienregister\nladen" as UC0
  usecase "Ladefehler\nmelden" as UC6
  usecase "Nach Name oder\nNummer suchen" as UC2
  usecase "Nach Stadt\nfiltern" as UC3
  usecase "Aktionär\neinchecken" as UC4
  usecase "Präsenz\nanzeigen" as UC5
}

MA --> UC1
MA --> UC4
VL --> UC5

UC1 ..> UC0 : <<include>>
UC0 -- Reg
UC6 ..> UC0 : <<extend>>
UC2 ..> UC1 : <<extend>>
UC3 ..> UC1 : <<extend>>
@enduml
```

---

## Datenmodell

Auszug aus `data/shareholders.json` (ein **Array** mit 20 Aktionären):

```json
{
  "id": 33,
  "name": "Sandra Vogt",
  "type": "privat",
  "shares": 2750,
  "address": [
    { "kind": "Hauptanschrift",   "street": "Deutzer Freiheit 9", "pc": "50679", "city": "Köln" },
    { "kind": "Zustellanschrift", "street": "Endenicher Str. 4",  "pc": "53115", "city": "Bonn" }
  ]
}
```

| Schlüssel | Bedeutung |
|---|---|
| `id` | Aktionärsnummer |
| `type` | `"privat"` oder `"institutionell"` (Fonds, Stiftung, Pensionskasse …) |
| `shares` | Anzahl der Aktien = Anzahl der Stimmen. Insgesamt gibt es **100.000 Aktien**. |
| `address` | **Array**: genau eine `Hauptanschrift`, bei manchen zusätzlich eine `Zustellanschrift`. `pc` = Postleitzahl (als Text – warum?) |

```mermaid
erDiagram
    Aktionaer ||--|{ Anschrift : "hat"
    Aktionaer {
        int id PK
        string name
        string type
        int shares
    }
    Anschrift {
        int anschriftId PK
        string kind
        string street
        string pc
        string city
        int aktionaerId FK
    }
```

`anschriftId` ist ein **Surrogatschlüssel**, der erst in einer Datenbank vergeben würde.

---

## Sequenzdiagramm – Basis

Im `localStorage` werden **nur die Nummern** der eingecheckten Aktionäre gespeichert. Die Aktionärsdaten selbst stammen immer aus dem Register.

```plantuml
@startuml
title HV-Einlass – Seite laden, suchen, einchecken
autonumber

actor "Einlass-\nMitarbeiter" as MA
participant "Browser\n(app.js)" as App
participant "Webserver\n(Live Server)" as WS
database "localStorage" as LS

== Seite laden ==
MA -> App : Seite öffnen
activate App
App -> WS : GET data/shareholders.json
activate WS
alt Datei gefunden
  WS --> App : 200 OK + JSON (20 Aktionäre)
else Fehler
  WS --> App : 404 Not Found (oder Netzwerkfehler)
  App --> MA : Fehlermeldung anzeigen
end
deactivate WS
App -> LS : getItem("hv-checkins")
LS --> App : z. B. "[3,7]" oder null
App -> App : render(aktionaere)\nrenderPraesenz()
App --> MA : Tabelle und Präsenz
deactivate App

== Aktionär suchen ==
MA -> App : Suchbegriff eingeben (input)
activate App
App -> App : treffer = aktionaere.filter(...)\nrender(treffer)
App --> MA : gefilterte Tabelle
deactivate App

== Aktionär einchecken ==
MA -> App : „Einchecken“ klicken (Nr. 62)
activate App
App -> App : checkins.push(62)
App -> LS : setItem("hv-checkins", JSON.stringify(checkins))
App -> App : render(treffer)\nrenderPraesenz()
App --> MA : Zeile „anwesend“, Präsenz aktualisiert
deactivate App
@enduml
```

---

## Wireframe

```text
┌────────────────────────────────────────────────────────────────────────────────────────────────────┐
│  AMAG Soft AG · Hauptversammlung 2026 · Einlass                                Köln, Messehalle 3  │
├────────────────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                                    │
│  ┌ Präsenz ─────────────────────────────────────────────────────────────────────────────────────┐  │
│  │  Anwesend: 4 von 20 Aktionären · 43.000 von 100.000 Stimmen (43,0 %)                         │  │
│  └──────────────────────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                                    │
│  Suche                                Stadt                                                        │
│  ┌──────────────────────────────┐     ┌──────────────────────┬───┐                                 │
│  │ Name oder Aktionärsnr. …     │     │ Alle Städte          │ ▼ │                                 │
│  └──────────────────────────────┘     └──────────────────────┴───┘                                 │
│                                                                                                    │
│  20 von 20 Aktionären                                                                              │
│  ┌──────┬──────────────────────────────┬────────────────┬─────────────┬──────────┬──────────────┐  │
│  │  Nr. │ Name                         │ Typ            │ Wohnort     │   Aktien │ Status       │  │
│  ├──────┼──────────────────────────────┼────────────────┼─────────────┼──────────┼──────────────┤  │
│  │    3 │ Rheinische Versorgungskas…   │ institutionell │ Köln        │   18.000 │ ✓ anwesend   │  │
│  ├──────┼──────────────────────────────┼────────────────┼─────────────┼──────────┼──────────────┤  │
│  │    7 │ Baden Invest GmbH            │ institutionell │ Karlsruhe   │   15.000 │ ✓ anwesend   │  │
│  ├──────┼──────────────────────────────┼────────────────┼─────────────┼──────────┼──────────────┤  │
│  │    9 │ Klaus Becker                 │ privat         │ Köln        │      850 │ [Einchecken] │  │
│  ├──────┼──────────────────────────────┼────────────────┼─────────────┼──────────┼──────────────┤  │
│  │    … │ …                            │ …              │ …           │        … │ …            │  │
│  ├──────┼──────────────────────────────┼────────────────┼─────────────┼──────────┼──────────────┤  │
│  │   33 │ Sandra Vogt                 │ privat         │ Köln (+1)   │    2.750 │ [Einchecken] │  │
│  └──────┴──────────────────────────────┴────────────────┴─────────────┴──────────┴──────────────┘  │
│                                                                                                    │
├────────────────────────────────────────────────────────────────────────────────────────────────────┤
│  © AMAG Soft AG · Datenquelle: data/shareholders.json                                              │
└────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

> Die Seite wird über **Live Server** geöffnet. Über `file://` blockiert der Browser `fetch` (siehe [CORS](https://developer.mozilla.org/de/docs/Web/HTTP/CORS)).

---

## Aufgabe 1 – Aktienregister laden und anzeigen

1. `data/shareholders.json` mit der **Fetch-API** laden (`async`/`await` oder `.then`) und in einer Variablen vorhalten.
2. `response.ok` prüfen. Im Fehlerfall erscheint auf der Seite eine Meldung mit Statuscode, z. B. „Aktienregister konnte nicht geladen werden (Status 404).“
   Zum Nachschlagen: [HTTP-Statuscodes (MDN)](https://developer.mozilla.org/de/docs/Web/HTTP/Status) · [HTTP Status Messages (W3Schools)](https://www.w3schools.com/tags/ref_httpmessages.asp)
3. Alle Aktionäre als **HTML-Tabelle** ausgeben (siehe Wireframe):
   - Nr., Name, Typ
   - Wohnort: Stadt der Hauptanschrift, bei mehreren Anschriften mit dem Zusatz „(+1)“
   - Aktien: rechtsbündig, mit Tausenderpunkt (`toLocaleString("de-DE")`)
   - Status (siehe Aufgabe 3)
4. Zeilen per `createElement`/`textContent` oder `<template>` erzeugen. Die Seite semantisch aufbauen (`header`, `main`, `footer`), Farben und Abstände als **Custom Properties** definieren.

**Kontrolle:** 20 Zeilen, zusammen 100.000 Aktien. Die Nr. 18, 33, 47 und 66 haben eine zweite Anschrift.

---

## Aufgabe 2 – Suche und Stadtfilter

1. Filterleiste mit **Suchfeld** (`<input type="search">`) und **Auswahlliste** „Stadt“ (erste Option „Alle Städte“), jeweils mit `<label>`.
2. Die Suche findet Namen, die den Begriff **enthalten** (ohne Rücksicht auf Groß- und Kleinschreibung), sowie den Aktionär, dessen Nummer **genau** dem Begriff entspricht.
3. Die Städte der Auswahlliste werden **aus den Daten erzeugt**: jede Stadt aus allen Anschriften genau einmal (Tipp: `Set`). *Optional:* alphabetisch sortiert (`sort` mit `localeCompare`).
4. Der Stadtfilter zeigt alle Aktionäre mit **mindestens einer** Anschrift in der gewählten Stadt (Tipp: `some`).
5. Die Tabelle aktualisiert sich **sofort** (`input` bzw. `change`). Beide Filter wirken gemeinsam. Ein Trefferzähler zeigt z. B. „7 von 20 Aktionären“, bei 0 Treffern erscheint „Kein Aktionär gefunden.“

> **Hinweis:** Die Daten werden nur **einmal** geladen. Jeder Filtervorgang arbeitet auf dem geladenen Array und ruft eine zentrale Funktion `render(liste)` auf.

**Kontrollwerte:**

| Einstellung | Treffer |
|---|---|
| Auswahlliste | 8 Städte |
| Stadt „Köln“ | 7 (Nr. 66 wohnt in München, hat aber eine Zustellanschrift in Köln) |
| Suche „ann“ | 3 (Nr. 25, 40, 55) |
| Suche „25“ | 1 (Hannah Müller) |
| Stadt „Köln“ + Suche „er“ | 5 |

---

## Aufgabe 3 – Einchecken und Präsenz mit `localStorage`

1. Spalte **Status**: Abwesende Aktionäre erhalten einen Button „Einchecken“, bei anwesenden steht „✓ anwesend“. Anwesende Zeilen werden über eine CSS-Klasse hervorgehoben.
2. Ein Klick auf „Einchecken“ fügt die Nummer dem Array `checkins` hinzu, speichert es unter dem Schlüssel `"hv-checkins"` im `localStorage` (`JSON.stringify`) und zeichnet die Seite neu.
3. Beim Laden der Seite werden die Check-ins gelesen (`JSON.parse`). Ist noch nichts gespeichert (`null`), beginnt die Liste leer.
4. Ein **Präsenzbereich** zeigt: *Anwesend: 4 von 20 Aktionären · 43.000 von 100.000 Stimmen (43,0 %)*. Die Präsenz bezieht sich immer auf **alle** Aktionäre, nicht nur auf die gefilterten (Tipp: `reduce` oder `for...of`).

> **Tipp:** Ein einziger Klick-Listener am `<tbody>` genügt (Event Delegation). Die Nummer steht als `data-id` am Button.

**Kontrolle:** Nr. 3, 7, 25 und 62 einchecken → 4 von 20 Aktionären, 43.000 Stimmen (43,0 %). Nach F5 ist der Stand unverändert. In *DevTools → Application → Local Storage* steht `hv-checkins` mit dem Wert `[3,7,25,62]`.

---

## Aufgabe 4 – Erweiterung: eigene Web-API (optional)

Im echten Betrieb liegt das Register nicht als Datei neben der Webseite. Es wird bei einem **Webservice** abgefragt, wie in der IHK-Aufgabe: `GET shareholders/?city=Köln`. Dieser Webservice wird nun mit **ASP.NET Core** gebaut, wahlweise als **Minimal API** (`dotnet new web`) oder mit **Controllern** (`dotnet new webapi --use-controllers`). Die API liest beim Start `shareholders.json` ein und hält die Daten als Liste im Arbeitsspeicher. Eine Datenbank wird nicht verwendet.

### 4.1 Hintergrund: Query-Parameter

Eine URL kann nach dem **Pfad** einen **Query-String** enthalten. Er beginnt mit `?` und besteht aus Schlüssel-Wert-Paaren, die mit `&` verbunden sind. Allgemeines Beispiel einer Bibliotheks-API:

```text
https://bibliothek.example/api/books?author=Kafka&year=1925&sort=title
\___/   \________________/\________/ \_______________________________/
Schema        Host           Pfad      Query-String (3 Parameter)
```

Der **Pfad** bezeichnet die *Ressource*, hier die Sammlung aller Bücher. Die **Query-Parameter** bestimmen den *Ausschnitt*: filtern, sortieren, blättern. Sie sind **optional** und beliebig **kombinierbar**. Ohne Parameter liefert `/api/books` alle Bücher. Gefiltert wird auf dem **Server**, sodass bei großen Datenmengen nur die Treffer übertragen werden.

| | Routenparameter | Query-Parameter |
|---|---|---|
| Beispiel | `/api/books/42` | `/api/books?author=Kafka` |
| Zweck | bezeichnet **genau eine** Ressource | filtert eine **Sammlung** |
| Nichts gefunden | **404 Not Found** | **200 OK** mit leerer Liste `[]` |

**Client:** Umlaute, Leerzeichen und `&` müssen in der URL kodiert werden (`Köln` → `K%C3%B6ln`). Das übernimmt `URLSearchParams`:

```js
const params = new URLSearchParams({ author: "Franz Kafka", year: 1925 });
const response = await fetch(`http://localhost:5000/api/books?${params}`);
// → .../api/books?author=Franz+Kafka&year=1925
```

**Server:** ASP.NET Core ordnet Query-Parameter automatisch den **gleichnamigen Methodenparametern** zu (*Parameterbindung*). Ein `?` am Typ macht den Parameter optional, fehlt er in der URL, ist sein Wert `null`. Bei `?year=abc` antwortet ASP.NET Core selbstständig mit **400 Bad Request**.

```csharp
// Minimal API
app.MapGet("/api/books", (string? author, int? year) =>
{
    IEnumerable<Book> ergebnis = books;
    if (author is not null)
        ergebnis = ergebnis.Where(b => b.Author.Contains(author, StringComparison.OrdinalIgnoreCase));
    if (year is not null)
        ergebnis = ergebnis.Where(b => b.Year == year);
    return ergebnis;                                   // 200 OK + JSON
});

app.MapGet("/api/books/{id:int}", (int id) =>
    books.FirstOrDefault(b => b.Id == id) is { } book
        ? Results.Ok(book)                             // 200
        : Results.NotFound());                         // 404
```

```csharp
// Controller
[ApiController]
[Route("api/books")]
public class BooksController : ControllerBase
{
    [HttpGet]                     // GET /api/books?author=kafka&year=1925
    public IEnumerable<Book> Get([FromQuery] string? author, [FromQuery] int? year) { /* filtern wie oben */ }

    [HttpGet("{id:int}")]         // GET /api/books/42
    public ActionResult<Book> GetById(int id) =>
        books.FirstOrDefault(b => b.Id == id) is { } book ? Ok(book) : NotFound();
}
```

### 4.2 Anforderungen an die API

1. Klassen (oder alternativ Records) `Shareholder` und `Address` nach dem ERD anlegen. C#-Eigenschaften in PascalCase (`Shares`) werden im JSON automatisch zu camelCase (`shares`).
2. `shareholders.json` in den Projektordner `Daten/` kopieren und beim Start einlesen:

   ```csharp
   var pfad = Path.Combine(builder.Environment.ContentRootPath, "Daten", "shareholders.json");
   var shareholders = JsonSerializer.Deserialize<List<Shareholder>>(
       File.ReadAllText(pfad), JsonSerializerOptions.Web)!;   // using System.Text.Json;
   ```
   Bei Controllern die Liste mit `builder.Services.AddSingleton(shareholders);` registrieren und im Konstruktor entgegennehmen.

   >Hinweis: Oder einfach mit hartkodierten Werten arbeiten
3. Endpunkte (Test über die `.http`-Datei oder im Browser, dabei die Statuscodes kontrollieren):

   | Endpunkt | Erwartete Antwort |
   |---|---|
   | `GET /api/shareholders` | **200**, 20 Aktionäre |
   | `GET /api/shareholders?city=Köln` | **200**, 7 Aktionäre (mind. eine Anschrift in Köln, Groß-/Kleinschreibung egal) |
   | `GET /api/shareholders?city=Hamburg` | **200**, `[]` |
   | `GET /api/shareholders/25` | **200**, Hannah Müller |
   | `GET /api/shareholders/99` | **404** |
   | *optional:* `?name=ann` · `?type=institutionell` · `?city=Köln&name=er` | **200**, 3 · 5 · 5 Aktionäre |

4. **CORS:** Live Server (z. B. `http://127.0.0.1:5500`) und API laufen auf verschiedenen Ports, also auf **verschiedenen Ursprüngen**. Ohne Freigabe blockiert der Browser die Antwort der API. Hintergrund: [CORS (MDN)](https://developer.mozilla.org/de/docs/Web/HTTP/CORS)

   ```csharp
   builder.Services.AddCors(o => o.AddDefaultPolicy(p => p
       .WithOrigins("http://127.0.0.1:5500", "http://localhost:5500")
       .AllowAnyHeader().AllowAnyMethod()));
   // nach builder.Build():
   app.UseCors();
   ```
   *Test:* `app.UseCors()` kurz auskommentieren und die Fehlermeldung in der Browser-Konsole ansehen.

- alternativ kann man die statischen Files (`Html, CSS`) auch vom Server ausliefern. Diese Daten müssen in einem Ordner namens `wwwroot` abgelegt werden. In `Program.cs` dann noch den `app.UseStaticFiles()`-Befehl geben.

### 4.3 Webseite umstellen

1. Beim Start alle Aktionäre von `GET /api/shareholders` laden statt aus der Datei.
2. Der Stadtfilter fragt den Server ab: `GET /api/shareholders?city=...`, die URL wird mit `URLSearchParams` gebaut. Die beim Start geladene Gesamtliste bleibt für die **Präsenz** erhalten.
3. Fehlerbehandlung: Ist `response.ok` falsch, erscheint eine Meldung mit Statuscode. Ist die API nicht gestartet, fängt der `catch`-Block den Fehler ab und zeigt „Server nicht erreichbar.“
4. Die Check-ins bleiben im `localStorage`, die API bietet nur GET an.

### 4.4 Sequenzdiagramm ergänzen

Das folgende Diagramm um einen zweiten Ablauf ergänzen: `GET /api/shareholders/99` liefert **404**, und die Webseite zeigt eine Meldung an (`alt`-Fragment).

```plantuml
@startuml
title HV-Einlass – Filtern nach Stadt über die Web-API
autonumber

actor "Einlass-\nMitarbeiter" as MA
participant "Browser\n(app.js)" as App
participant "Web-API\n(ASP.NET Core)" as API

MA -> App : Stadt „Köln“ auswählen (change)
activate App
App -> API : GET /api/shareholders?city=K%C3%B6ln
activate API
API -> API : Aktionäre mit Anschrift\nin Köln filtern (Where / Any)
API --> App : 200 OK + JSON (7 Aktionäre)
deactivate API
App -> App : render(treffer)
App --> MA : 7 Aktionäre in der Tabelle
deactivate App
@enduml
```



---

## Anhang – Links

| Thema | W3Schools | MDN oder MSDN |
|---|---|---|
| HTTP-Statuscodes | [HTTP Status Messages](https://www.w3schools.com/tags/ref_httpmessages.asp) | [HTTP-Statuscodes](https://developer.mozilla.org/de/docs/Web/HTTP/Status) |
| CORS | – | [Cross-Origin Resource Sharing](https://developer.mozilla.org/de/docs/Web/HTTP/CORS) |
| Aufbau einer URL | – | [Was ist eine URL?](https://developer.mozilla.org/de/docs/Learn/Common_questions/Web_mechanics/What_is_a_URL) · [URLSearchParams](https://developer.mozilla.org/de/docs/Web/API/URLSearchParams) |
| Fetch-API | [JS Fetch API](https://www.w3schools.com/js/js_api_fetch.asp) | [Fetch verwenden](https://developer.mozilla.org/de/docs/Web/API/Fetch_API/Using_Fetch) · [Response.ok](https://developer.mozilla.org/de/docs/Web/API/Response/ok) |
| localStorage | [localStorage](https://www.w3schools.com/jsref/prop_win_localstorage.asp) | [Window.localStorage](https://developer.mozilla.org/de/docs/Web/API/Window/localStorage) |
| Array-Methoden | [Array Iteration](https://www.w3schools.com/js/js_array_iteration.asp) · [reduce()](https://www.w3schools.com/jsref/jsref_reduce.asp) | [some](https://developer.mozilla.org/de/docs/Web/JavaScript/Reference/Global_Objects/Array/some) · [reduce](https://developer.mozilla.org/de/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce) · [Set](https://developer.mozilla.org/de/docs/Web/JavaScript/Reference/Global_Objects/Set) |
| Zahlen formatieren | [toLocaleString()](https://www.w3schools.com/jsref/jsref_tolocalestring_number.asp) | [Number.toLocaleString](https://developer.mozilla.org/de/docs/Web/JavaScript/Reference/Global_Objects/Number/toLocaleString) |
| Minimal API | – | [Tutorial: Minimale API](https://learn.microsoft.com/de-de/aspnet/core/tutorials/min-web-api?view=aspnetcore-9.0) · [Parameterbindung](https://learn.microsoft.com/de-de/aspnet/core/fundamentals/minimal-apis/parameter-binding?view=aspnetcore-9.0) |
| Controller-API | – | [Tutorial: Web-API mit Controllern](https://learn.microsoft.com/de-de/aspnet/core/tutorials/first-web-api?view=aspnetcore-9.0) · [Modellbindung](https://learn.microsoft.com/de-de/aspnet/core/mvc/models/model-binding?view=aspnetcore-9.0) |
| CORS in ASP.NET Core | – | [CORS aktivieren](https://learn.microsoft.com/de-de/aspnet/core/security/cors?view=aspnetcore-9.0) |



## ASP.NET Core
- [Web-APIs mit Christian Wenz](https://www.linkedin.com/learning/web-apis-mit-asp-dot-net-core-8?u=371469706)

    - vor allem dort auch: [REST API](https://www.linkedin.com/learning/web-apis-mit-asp-dot-net-core-8/rest-im-schnelldurchlauf)




## Abgabebedingungen

- **Frist:** bis Freitag, **27.11.**
- **Format:** Lösung als ZIP-Archiv einreichen
- **Namensschema:** `Nachname-Vorname-projektname.zip` 
- **Portfolio:** Das Projekt kann zusätzlich im persönlichen GitHub-Repository veröffentlicht werden.

>Hinweis: es kann auch alternativ das it-inventar-Projekt abgegeben werden.