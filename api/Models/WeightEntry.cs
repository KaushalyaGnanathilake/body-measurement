namespace BodyMeasurement.Api.Models;

public class WeightEntry
{
    public int Id { get; set; }
    public DateOnly Date { get; set; }
    public decimal WeightKg { get; set; }
    public string? Notes { get; set; }
}
