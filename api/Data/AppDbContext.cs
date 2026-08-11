using BodyMeasurement.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace BodyMeasurement.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<WeightEntry> WeightEntries => Set<WeightEntry>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<WeightEntry>(entity =>
        {
            entity.HasIndex(e => e.Date).IsUnique();
            entity.Property(e => e.WeightKg).HasPrecision(6, 2);
        });
    }
}
