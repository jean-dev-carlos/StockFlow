using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

public class Categoria
{
    public int Id { get; set; }
    [Required, StringLength(50)] public required string Nome { get; set; }
}

public class Produto
{
    public int Id { get; set; }
    public required string Nome { get; set; }
    public required string Sku { get; set; }
    public int CategoriaId { get; set; }
    public int Minimo { get; set; }
    public decimal Preco { get; set; }
    public int Saldo { get; set; }
}

public class Movimento
{
    public int Id { get; set; }
    public int ProdutoId { get; set; }
    public int Variacao { get; set; }
    public DateTime Data { get; set; } = DateTime.UtcNow;
}

public class StockFlowDbContext(DbContextOptions<StockFlowDbContext> options) : DbContext(options)
{
    public DbSet<Categoria> Categorias => Set<Categoria>();
    public DbSet<Produto> Produtos => Set<Produto>();
    public DbSet<Movimento> Movimentos => Set<Movimento>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        model.Entity<Categoria>().Property(c => c.Nome).UseCollation("NOCASE");
        model.Entity<Categoria>().HasIndex(c => c.Nome).IsUnique();
        model.Entity<Produto>().HasIndex(p => p.Sku).IsUnique();
        model.Entity<Produto>().HasOne<Categoria>().WithMany()
            .HasForeignKey(p => p.CategoriaId).OnDelete(DeleteBehavior.Restrict);
        model.Entity<Movimento>().HasOne<Produto>().WithMany()
            .HasForeignKey(m => m.ProdutoId).OnDelete(DeleteBehavior.Restrict);
    }

    public void Popular()
    {
        Categorias.AddRange(new Categoria { Id = 1, Nome = "Periféricos" },
            new Categoria { Id = 2, Nome = "Áudio" }, new Categoria { Id = 3, Nome = "Monitores" },
            new Categoria { Id = 4, Nome = "Acessórios" });
        void Inserir(string nome, string sku, int categoria, decimal preco, int saldo, int minimo)
        {
            var id = Produtos.Local.Count + 1;
            Produtos.Add(new Produto { Id = id, Nome = nome, Sku = sku, CategoriaId = categoria,
                Preco = preco, Saldo = saldo, Minimo = minimo });
            if (saldo > 0) Movimentos.Add(new Movimento { ProdutoId = id, Variacao = saldo });
        }
        Inserir("Mouse Logitech MX Master 3S", "PER-001", 1, 549.90m, 32, 10);
        Inserir("Teclado mecânico K2", "PER-002", 1, 469, 4, 8);
        Inserir("Headphone Sony WH-1000XM5", "AUD-001", 2, 1899, 18, 6);
        Inserir("Monitor Dell UltraSharp 27″", "MON-001", 3, 2350, 0, 3);
        Inserir("Hub USB-C 7 em 1", "ACE-001", 4, 219.90m, 42, 12);
        Inserir("Webcam Logitech Brio", "PER-003", 1, 699, 5, 5);
        Inserir("Microfone HyperX SoloCast", "AUD-002", 2, 299, 24, 8);
        Inserir("Cabo USB-C 2 m", "ACE-002", 4, 59.90m, 60, 15);
        SaveChanges();
    }
}
