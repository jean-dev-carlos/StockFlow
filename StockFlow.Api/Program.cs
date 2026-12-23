using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
builder.Services.AddDbContext<StockFlowDbContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("Default") ?? "Data Source=StockFlowDbContext.db;Foreign Keys=True"));

var app = builder.Build();
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<StockFlowDbContext>();
    if (db.Database.EnsureCreated() && app.Configuration.GetValue("Demo", true))
        db.Popular();
}

app.UseDefaultFiles();
app.UseStaticFiles();
app.Use(async (context, next) =>
{
    try { await next(); }
    catch (DbUpdateException ex) when (ex.InnerException is Microsoft.Data.Sqlite.SqliteException { SqliteErrorCode: 19 })
    {
        context.Response.StatusCode = 409;
        await context.Response.WriteAsJsonAsync(new { mensagem = "Registro duplicado ou com vínculos. Confira os dados." });
    }
});
app.MapControllers();
app.Run();
