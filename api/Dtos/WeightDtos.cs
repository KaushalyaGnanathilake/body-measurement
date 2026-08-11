namespace BodyMeasurement.Api.Dtos;

public record WeightEntryDto(int Id, DateOnly Date, decimal WeightKg, string? Notes);

public record UpsertWeightRequest(DateOnly Date, decimal WeightKg, string? Notes);
