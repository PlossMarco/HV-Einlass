namespace HvEinlass
{
    /// <summary>
    /// Eine Anschrift eines Aktionärs.
    /// </summary>
    /// <param name="Kind">Art der Anschrift, z. B. "Hauptanschrift" oder "Zustellanschrift".</param>
    /// <param name="Street">Straße und Hausnummer.</param>
    /// <param name="Pc">Postleitzahl, als Text, damit führende Nullen erhalten bleiben.</param>
    /// <param name="City">Stadt.</param>
    public record Address(string Kind, string Street, string Pc, string City);

    /// <summary>
    /// Ein Aktionär aus dem Aktienregister.
    /// </summary>
    /// <param name="Id">Aktionärsnummer.</param>
    /// <param name="Name">Name der Person oder Firma.</param>
    /// <param name="Type">Typ, z. B. "privat" oder "institutionell".</param>
    /// <param name="Shares">Anzahl der Aktien (= Stimmen).</param>
    /// <param name="Address">Eine oder mehrere Anschriften.</param>
    public record Shareholder(int Id, string Name, string Type, int Shares, List<Address> Address);
}
