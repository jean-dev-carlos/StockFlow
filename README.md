# StockFlow

Controle de estoque com cadastro de categorias e produtos, entradas, saídas e histórico. A tela mostra estoque baixo quando o saldo positivo atinge o mínimo cadastrado. O valor total soma o saldo multiplicado pelo preço unitário de cada item.

[Demonstração em vídeo · 42 s](docs/demo.mp4) · [Telas](#telas) · [API](docs/API.md) · [Testes](#testes)

![Estoque e indicadores](estoque.png)

## Execução local

Com o SDK .NET 8 instalado, rode na raiz do repositório e abra [o painel](http://localhost:5211).

```sh
dotnet run --project StockFlow.Api --urls http://localhost:5211
```

O ASP.NET Core entrega a API e o frontend em HTML, CSS e JavaScript na mesma origem. O Entity Framework Core cria um banco SQLite local no primeiro uso. Para iniciar sem exemplos, passe `--Demo=false` na primeira execução. Esta versão dispensa SQL Server. O esquema usa EnsureCreated e ainda não tem migrações incrementais.

## Arquitetura

O [frontend](StockFlow.Api/wwwroot/app.js) usa JavaScript e envia JSON para os [controladores em C#](StockFlow.Api/Controllers). O [Program.cs](StockFlow.Api/Program.cs) reúne os arquivos estáticos e a API no mesmo servidor. O [modelo de dados](StockFlow.Api/Estoque.cs) define as entidades, chaves e índices usados pelo EF Core.

O cadastro não altera o saldo. Em [ProdutosController](StockFlow.Api/Controllers/ProdutosController.cs), a própria instrução de atualização verifica o saldo resultante. Se dois pedidos tentarem retirar oito peças de um estoque de dez, só um pode passar. A API grava o movimento na mesma transação. Se essa gravação falhar, a alteração de saldo é desfeita.

```mermaid
erDiagram
    Categorias ||--o{ Produtos : agrupa
    Produtos ||--o{ Movimentos : registra
    Categorias {
        int Id PK
        string Nome UK
    }
    Produtos {
        int Id PK
        int CategoriaId FK
        string Sku UK
        string Nome
        decimal Preco
        int Minimo
        int Saldo
    }
    Movimentos {
        int Id PK
        int ProdutoId FK
        int Variacao
        datetime Data
    }
```

## Testes

Na raiz do repositório, com o SDK .NET 8 e o Node.js 20 ou superior, execute `node test.mjs`. O script compila o projeto, inicia a API em uma porta local livre e usa um SQLite temporário, removido ao final.

O [teste de integração](test.mjs) verifica SKU duplicado, edição sem alteração de saldo, limites de quantidade, exclusões com vínculos e duas retiradas simultâneas. O teste confere o saldo final e a quantidade de movimentos persistidos.

## Telas

O monitor começa esgotado. Após a entrada de cinco unidades, uma retirada de seis é recusada. A retirada de duas deixa três em estoque. O histórico mostra apenas as duas operações aceitas.

![Retirada bloqueada por saldo insuficiente](docs/saldo.png)
![Histórico do monitor com a entrada e a saída](docs/historico.png)

## Limites

Aplicação de demonstração sem login ou controle de acesso. Use dados fictícios e mantenha o servidor em rede privada. Para um depósito real, planeje autenticação, registro do operador e paginação do histórico.

Fontes Inter e ícones Lucide com licenças em wwwroot.
