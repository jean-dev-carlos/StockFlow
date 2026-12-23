# StockFlow · API HTTP

Base local `http://localhost:5211/api`. Envie os corpos em JSON com `Content-Type: application/json`. Substitua os IDs pelos valores devolvidos no cadastro.

| Método | Caminho | Corpo ou consulta | Sucesso |
|---|---|---|---|
| GET | /categorias | Ordenadas por nome | 200 |
| GET | /categorias/{id} | Uma categoria | 200 |
| POST | /categorias | `{"nome":"Cabos"}` | 201 |
| PUT | /categorias/{id} | `{"id":1,"nome":"Conectores"}` | 204 |
| DELETE | /categorias/{id} | Categoria sem produtos | 204 |
| GET | /produtos | Lista com saldo atual | 200 |
| POST | /produtos | Cadastro abaixo | 201 |
| PUT | /produtos/{id} | Cadastro completo | 200 |
| DELETE | /produtos/{id} | Produto sem histórico | 204 |
| POST | /produtos/{id}/movimentos | Inteiro positivo para entrada ou negativo para saída | 204 |
| GET | /movimentos | Mais recentes primeiro, com data UTC | 200 |

## Cadastrar um produto

```json
{"nome":"Cabo USB","sku":"USB-01","categoriaId":1,"minimo":3,"preco":19.9}
```

O saldo inicial é zero. A API normaliza o SKU para maiúsculas. O cadastro devolve o produto com o ID gerado.

## Retirar duas unidades do produto 1

```sh
curl -i -H 'Content-Type: application/json' -d '-2' http://localhost:5211/api/produtos/1/movimentos
```

A quantidade absoluta deve ficar entre 1 e 1.000.000. O saldo deve ficar entre zero e 100.000.000.

- **400** indica dados inválidos, como uma categoria inexistente no cadastro do produto.
- **404** indica um ID não encontrado na rota.
- **409** indica saldo insuficiente, limite de estoque excedido, nome de categoria ou SKU duplicado ou exclusão com vínculos.
