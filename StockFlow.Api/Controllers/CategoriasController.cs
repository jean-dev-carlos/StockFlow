using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace StockFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CategoriasController : ControllerBase
{
    private readonly StockFlowDbContext _context;

    public CategoriasController(StockFlowDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Categoria>>> ObterTodas()
    {
        var categorias = await _context.Categorias
            .AsNoTracking()
            .OrderBy(categoria => categoria.Nome)
            .ToListAsync();

        return Ok(categorias);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<Categoria>> ObterPorId(int id)
    {
        var categoria = await _context.Categorias.FindAsync(id);

        if (categoria is null)
        {
            return NotFound();
        }

        return Ok(categoria);
    }

    [HttpPost]
    public async Task<ActionResult<Categoria>> Criar(Categoria categoria)
    {
        categoria.Id = 0;
        categoria.Nome = categoria.Nome.Trim();
        _context.Categorias.Add(categoria);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(ObterPorId), new { id = categoria.Id }, categoria);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Atualizar(int id, Categoria categoria)
    {
        if (id != categoria.Id)
        {
            return BadRequest("O id da rota precisa ser igual ao id da categoria.");
        }

        var categoriaExiste = await _context.Categorias.AnyAsync(categoriaAtual => categoriaAtual.Id == id);

        if (!categoriaExiste)
        {
            return NotFound();
        }

        categoria.Nome = categoria.Nome.Trim();
        _context.Entry(categoria).State = EntityState.Modified;
        await _context.SaveChangesAsync();

        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Remover(int id)
    {
        var categoria = await _context.Categorias.FindAsync(id);

        if (categoria is null)
        {
            return NotFound();
        }

        if (await _context.Produtos.AnyAsync(p => p.CategoriaId == id))
            return Conflict("Há produtos nessa categoria.");
        _context.Categorias.Remove(categoria);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}
