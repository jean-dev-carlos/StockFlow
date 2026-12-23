import assert from "node:assert/strict";
const base = "http://127.0.0.1:5311/api/";
async function request(path, method = "GET", data, expected = 200) {
  const result = await fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  assert.equal(result.status, expected, method + " " + path);
  if (result.ok && expected !== 204) return result.json();
}
const category = await request(
  "categorias",
  "POST",
  { nome: "Teste " + Date.now() },
  201,
);
const input = {
  nome: "Cabo",
  sku: "CB" + Date.now(),
  categoriaId: category.id,
  preco: 12.5,
  minimo: 2,
};
const product = await request("produtos", "POST", input, 201);
await request("produtos", "POST", input, 409);
await request("categorias/" + category.id, "DELETE", undefined, 409);
const path = "produtos/" + product.id + "/movimentos";
await request(path, "POST", 0, 400);
await request(path, "POST", 10, 204);
const debit = () =>
  fetch(base + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "-8",
  });
const results = await Promise.all([debit(), debit()]);
assert.deepEqual(results.map((r) => r.status).sort(), [204, 409]);
assert.equal(
  (await request("produtos")).find((p) => p.id === product.id).saldo,
  2,
);
assert.equal(
  (await request("movimentos")).filter((m) => m.produtoId === product.id)
    .length,
  2,
);
await request("produtos/" + product.id, "DELETE", undefined, 409);
console.log("OK · SKU, vínculos, saídas concorrentes, saldo e histórico");
