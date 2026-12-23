# StockFlow

Controle de estoque com cadastro de categorias e produtos, entradas, saídas e histórico. A tela mostra estoque baixo quando o saldo positivo atinge o mínimo cadastrado. O valor total soma o saldo multiplicado pelo preço unitário de cada item.

![Estoque e indicadores](estoque.png)

## Execução local

Com o SDK .NET 8 instalado, rode na raiz do repositório e abra [o painel](http://localhost:5211).

```sh
dotnet run --project StockFlow.Api --urls http://localhost:5211
```

O ASP.NET Core entrega a API e o frontend em HTML, CSS e JavaScript na mesma origem. O Entity Framework Core cria um banco SQLite local no primeiro uso. Para iniciar sem exemplos, passe `--Demo=false` na primeira execução. Esta versão dispensa SQL Server. O esquema usa EnsureCreated e ainda não tem migrações incrementais.

## Roteiro de demonstração

1. Filtre os esgotados e abra as opções do monitor. Registre uma entrada de cinco unidades.
2. Volte a Produtos. O monitor ficou disponível. Tente retirar seis unidades e confira a mensagem.
3. Consulte Movimentações. Apenas a entrada foi registrada. Exporte os produtos filtrados pelo botão de download.

## Integridade e testes

O cadastro de produto não aceita saldo. Apenas `POST /api/produtos/{id}/movimentos` altera o estoque, recebendo um inteiro com sinal. A atualização condicional e a inclusão do histórico ocorrem na mesma transação. O índice único de SKU impede duplicatas. Uma categoria com produtos ou um produto com histórico não pode ser excluído.

Para testar, pare a instância local e use um arquivo de banco novo. O teste grava dados. Em outro terminal, rode `node test.mjs` com Node 20 ou superior. Ele dispara duas saídas simultâneas e verifica saldo, histórico e conflitos.

```sh
dotnet run --project StockFlow.Api --urls http://127.0.0.1:5311 --ConnectionStrings:Default="Data Source=teste.db;Foreign Keys=True"
```

## Limites

Aplicação de demonstração sem login ou controle de acesso. Use dados fictícios e mantenha o servidor em rede privada. Para um depósito real, planeje autenticação, registro do operador e paginação do histórico.

Fontes Inter e ícones Lucide com licenças em wwwroot.
