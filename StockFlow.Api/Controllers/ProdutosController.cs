using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;

public record Cadastro([Required, StringLength(90)] string Nome,
    [Required, StringLength(24)] string Sku, int CategoriaId,
    [Range(0, 1000000)] int Minimo, [Range(0, 10000000)] decimal Preco);

[ApiController, Route("api/produtos")]
public class ProdutosController(StockFlowDbContext db) : ControllerBase
{
    [HttpGet]
    public Task<List<Produto>> Listar() => db.Produtos.AsNoTracking().OrderBy(p => p.Id).ToListAsync();

    [HttpPost]
    public Task<IActionResult> Criar(Cadastro dados) => Salvar(null, dados);

    [HttpPut("{id:int}")]
    public Task<IActionResult> Editar(int id, Cadastro dados) => Salvar(id, dados);

    private async Task<IActionResult> Salvar(int? id, Cadastro dados)
    {
        if (!await db.Categorias.AnyAsync(c => c.Id == dados.CategoriaId))
            return BadRequest("Selecione uma categoria válida.");
        var produto = id.HasValue ? await db.Produtos.FindAsync(id.Value)
            : new Produto { Nome = "", Sku = "" };
        if (produto == null) return NotFound();
        produto.Nome = dados.Nome.Trim();
        produto.Sku = dados.Sku.Trim().ToUpperInvariant();
        if (await db.Produtos.AnyAsync(p => p.Sku == produto.Sku && p.Id != produto.Id))
            return Conflict("Já existe um produto com esse SKU.");
        produto.CategoriaId = dados.CategoriaId;
        produto.Minimo = dados.Minimo;
        produto.Preco = decimal.Round(dados.Preco, 2);
        if (!id.HasValue) db.Produtos.Add(produto);
        await db.SaveChangesAsync();
        return id.HasValue ? Ok(produto) : StatusCode(201, produto);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Excluir(int id)
    {
        var produto = await db.Produtos.FindAsync(id);
        if (produto == null) return NotFound();
        if (await db.Movimentos.AnyAsync(m => m.ProdutoId == id))
            return Conflict("Produtos com histórico de movimentação não podem ser excluídos.");
        db.Produtos.Remove(produto);
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("/api/movimentos")]
    public Task<List<Movimento>> Historico() =>
        db.Movimentos.AsNoTracking().OrderByDescending(m => m.Id).ToListAsync();

    [HttpPost("{id:int}/movimentos")]
    public async Task<IActionResult> Movimentar(int id, [FromBody] int variacao)
    {
        if (variacao is 0 or < -1000000 or > 1000000)
            return BadRequest("Informe de 1 a 1.000.000 de unidades.");
        await using var transacao = await db.Database.BeginTransactionAsync();
        var alterados = await db.Produtos
            .Where(p => p.Id == id && p.Saldo + variacao >= 0 && p.Saldo + variacao <= 100000000)
            .ExecuteUpdateAsync(s => s.SetProperty(p => p.Saldo, p => p.Saldo + variacao));
        if (alterados == 0)
            return await db.Produtos.AnyAsync(p => p.Id == id)
                ? Conflict("Saldo insuficiente ou limite de estoque excedido.") : NotFound();
        db.Movimentos.Add(new Movimento { ProdutoId = id, Variacao = variacao });
        await db.SaveChangesAsync();
        await transacao.CommitAsync();
        return NoContent();
    }
}
