namespace HvEinlass
{
    public record Address(string Kind, string Street, string Pc, string City);
    public record Shareholder(int Id, string Name, string Type, int Shares, List<Address> Address);
}
