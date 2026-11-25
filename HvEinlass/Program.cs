using HvEinlass;
using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);

var pfad = Path.Combine(builder.Environment.ContentRootPath, "Daten", "shareholders.json");
var shareholders = JsonSerializer.Deserialize<List<Shareholder>>(
    File.ReadAllText(pfad), JsonSerializerOptions.Web)!;

var app = builder.Build();

app.UseDefaultFiles();
app.UseStaticFiles();
app.MapGet("/api/shareholders", (string? city, string? name, string? type) =>
{
    IEnumerable<Shareholder> ergebnis = shareholders;
    if (city is not null)
        ergebnis = ergebnis.Where(s => s.Address.Any(an => string.Equals(an.City, city, StringComparison.OrdinalIgnoreCase)));
    if (name is not null)
        ergebnis = ergebnis.Where(s => s.Name.Contains(name, StringComparison.OrdinalIgnoreCase));
    if (type is not null)
        ergebnis = ergebnis.Where(s => string.Equals(s.Type, type, StringComparison.OrdinalIgnoreCase));
    return ergebnis;
});

app.MapGet("/api/shareholders/{id:int}", (int id) =>
    shareholders.FirstOrDefault(s => s.Id == id) is { } shareholder
        ? Results.Ok(shareholder)          // 200
        : Results.NotFound());      // 404

app.Run();
