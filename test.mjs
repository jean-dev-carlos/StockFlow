import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";

const app = "StockFlow.Api";
execFileSync("dotnet", ["build", app, "--nologo"], { stdio: "inherit" });
const dir = mkdtempSync(join(tmpdir(), app + "-"));
const server = spawn(
  "dotnet",
  [
    "bin/Debug/net8.0/" + app + ".dll",
    "--urls",
    "http://127.0.0.1:0",
    "--Demo=false",
  ],
  {
    cwd: app,
    stdio: ["ignore", "pipe", "inherit"],
    env: {
      ...process.env,
      ConnectionStrings__Default:
        "Data Source=" + join(dir, "test.db") + ";Foreign Keys=True",
      Logging__LogLevel__Default: "Information",
    },
  },
);
const closed = once(server, "close");
const lines = createInterface({ input: server.stdout });
const timeout = setTimeout(() => server.kill(), 30000);
try {
  let url;
  for await (const line of lines) {
    const match = line.match(/Now listening on: (http:\/\/127\.0\.0\.1:\d+)/);
    if (match) {
      url = match[1];
      break;
    }
  }
  assert.ok(url, "A API não iniciou");
  server.stdout.resume();
  await verificar(url + "/api/");
} finally {
  clearTimeout(timeout);
  server.kill();
  await closed;
  rmSync(dir, { recursive: true, force: true });
}

async function verificar(base) {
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

  await request("produtos", "POST", { ...input, preco: -1 }, 400);
  await request(
    "produtos",
    "POST",
    { ...input, sku: input.sku.toLowerCase() },
    409,
  );
  const updated = await request("produtos/" + product.id, "PUT", {
    ...input,
    preco: 15.75,
    saldo: 42,
  });
  assert.equal(updated.saldo, 2);
  assert.equal(updated.preco, 15.75);
  await request(path, "POST", 1000001, 400);
  await request("produtos/999999/movimentos", "POST", 1, 404);
  console.log("OK · SKU, vínculos, saídas concorrentes, saldo e histórico");
}
