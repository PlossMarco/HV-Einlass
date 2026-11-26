// HV-Einlass – Web-API (ASP.NET Core Minimal API)
// Liefert die Webseite aus wwwroot aus und stellt das Aktienregister
// über GET-Endpunkte bereit. Die Daten liegen nur im Arbeitsspeicher.

using HvEinlass;
using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);

// Aktienregister beim Start einlesen.
// Liegt bewusst außerhalb von wwwroot, damit die Datei nicht direkt abrufbar ist.
// JsonSerializerOptions.Web übersetzt camelCase (JSON) ↔ PascalCase (C#).
var pfad = Path.Combine(builder.Environment.ContentRootPath, "Daten", "shareholders.json");
var shareholders = JsonSerializer.Deserialize<List<Shareholder>>(
    File.ReadAllText(pfad), JsonSerializerOptions.Web)!;

var app = builder.Build();

// Statische Dateien aus wwwroot ausliefern, index.html als Startseite.
// Seite und API haben denselben Ursprung, daher ist kein CORS nötig.
app.UseDefaultFiles();
app.UseStaticFiles();

// GET /api/shareholders?city=&name=&type=
// Alle Parameter sind optional und kombinierbar, Groß-/Kleinschreibung egal.
// Antwort: 200 + Liste (bei keinem Treffer: leere Liste []).
app.MapGet("/api/shareholders", (string? city, string? name, string? type) =>
{
    IEnumerable<Shareholder> ergebnis = shareholders;
    // mindestens eine Anschrift in der Stadt
    if (city is not null)
        ergebnis = ergebnis.Where(s => s.Address.Any(an => string.Equals(an.City, city, StringComparison.OrdinalIgnoreCase)));
    // Name enthält den Begriff
    if (name is not null)
        ergebnis = ergebnis.Where(s => s.Name.Contains(name, StringComparison.OrdinalIgnoreCase));
    // Typ stimmt genau überein
    if (type is not null)
        ergebnis = ergebnis.Where(s => string.Equals(s.Type, type, StringComparison.OrdinalIgnoreCase));
    return ergebnis;
});

// GET /api/shareholders/{id}
// Antwort: 200 + Aktionär, 404 wenn es die Nummer nicht gibt.
app.MapGet("/api/shareholders/{id:int}", (int id) =>
    shareholders.FirstOrDefault(s => s.Id == id) is { } shareholder
        ? Results.Ok(shareholder)          // 200
        : Results.NotFound());      // 404

app.Run();
