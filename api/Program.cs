using BodyMeasurement.Api.Data;
using BodyMeasurement.Api.Dtos;
using BodyMeasurement.Api.Models;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("Default") ?? "Data Source=weights.db"));

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
        policy.WithOrigins("http://localhost:5173")
            .AllowAnyHeader()
            .AllowAnyMethod());
});

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.EnsureCreated();
}

app.UseCors();

app.MapGet("/api/weights", async (AppDbContext db) =>
{
    var entries = await db.WeightEntries
        .OrderByDescending(e => e.Date)
        .Select(e => new WeightEntryDto(e.Id, e.Date, e.WeightKg, e.Notes))
        .ToListAsync();
    return Results.Ok(entries);
});

app.MapGet("/api/weights/{date}", async (DateOnly date, AppDbContext db) =>
{
    var entry = await db.WeightEntries.FirstOrDefaultAsync(e => e.Date == date);
    return entry is null
        ? Results.NotFound()
        : Results.Ok(new WeightEntryDto(entry.Id, entry.Date, entry.WeightKg, entry.Notes));
});

app.MapPost("/api/weights", async (UpsertWeightRequest request, AppDbContext db) =>
{
    if (request.WeightKg <= 0 || request.WeightKg > 500)
        return Results.BadRequest(new { message = "Weight must be between 0 and 500 kg." });

    var existing = await db.WeightEntries.FirstOrDefaultAsync(e => e.Date == request.Date);
    if (existing is not null)
        return Results.Conflict(new { message = "An entry already exists for this date. Use PUT to update." });

    var entry = new WeightEntry
    {
        Date = request.Date,
        WeightKg = request.WeightKg,
        Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim()
    };

    db.WeightEntries.Add(entry);
    await db.SaveChangesAsync();

    return Results.Created($"/api/weights/{entry.Date:yyyy-MM-dd}",
        new WeightEntryDto(entry.Id, entry.Date, entry.WeightKg, entry.Notes));
});

app.MapPut("/api/weights/{id:int}", async (int id, UpsertWeightRequest request, AppDbContext db) =>
{
    if (request.WeightKg <= 0 || request.WeightKg > 500)
        return Results.BadRequest(new { message = "Weight must be between 0 and 500 kg." });

    var entry = await db.WeightEntries.FindAsync(id);
    if (entry is null)
        return Results.NotFound();

    var dateTaken = await db.WeightEntries.AnyAsync(e => e.Date == request.Date && e.Id != id);
    if (dateTaken)
        return Results.Conflict(new { message = "Another entry already exists for this date." });

    entry.Date = request.Date;
    entry.WeightKg = request.WeightKg;
    entry.Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim();
    await db.SaveChangesAsync();

    return Results.Ok(new WeightEntryDto(entry.Id, entry.Date, entry.WeightKg, entry.Notes));
});

app.MapDelete("/api/weights/{id:int}", async (int id, AppDbContext db) =>
{
    var entry = await db.WeightEntries.FindAsync(id);
    if (entry is null)
        return Results.NotFound();

    db.WeightEntries.Remove(entry);
    await db.SaveChangesAsync();
    return Results.NoContent();
});

app.Run();
