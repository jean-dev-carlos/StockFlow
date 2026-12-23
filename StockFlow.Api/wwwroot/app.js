let products = [],
  categories = [],
  moves = [],
  tab = "products",
  query = "",
  filter = "",
  category = "";
const money = (value) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const state = (p) =>
  p.saldo === 0
    ? "Esgotado"
    : p.saldo <= p.minimo
      ? "Estoque baixo"
      : "Disponível";
const product = (id) => products.find((p) => p.id === id);
const categoryName = (id) => categories.find((c) => c.id === id)?.nome;
const nav = [
  ["products", "Produtos", "package"],
  ["moves", "Movimentações", "arrow-left-right"],
  ["categories", "Categorias", "tags"],
];
async function load() {
  [products, categories, moves] = await Promise.all(
    ["produtos", "categorias", "movimentos"].map((path) => api(path)),
  );
  render();
}
function render() {
  $("header").innerHTML =
    `<div class="wrap line"><div class="brand">${icon("layers")}StockFlow</div><nav>${nav.map(([key, title, symbol]) => button(key, title, symbol, key === tab ? "active" : "")).join("")}</nav><span class="avatar">JC</span></div>`;
  const metric = (title, val, symbol, action) =>
    `<button class="metric" data-action="${action}"><i>${icon(symbol)}</i><span>${title}<strong>${val}</strong></span></button>`;
  const stock = tab === "products";
  $("main").innerHTML =
    `<div class="line heading"><h1>${stock ? "Estoque" : nav.find((n) => n[0] === tab)[1]}</h1><div class="flex">${stock ? button("move", "Movimentar", "arrow-left-right") : ""}${tab === "categories" ? button("editCategory", "Nova categoria", "plus", "primary") : stock ? button("edit", "Novo produto", "plus", "primary") : button("move", "Movimentar", "arrow-left-right", "primary")}</div></div>
 ${stock ? `<section>${metric("Produtos", products.length, "boxes", "products")}${metric("Estoque baixo", products.filter((p) => state(p) === "Estoque baixo").length, "triangle-alert", "low")}${metric("Esgotados", products.filter((p) => !p.saldo).length, "circle-off", "out")}${metric("Valor em estoque", money(products.reduce((sum, p) => sum + p.saldo * p.preco, 0)), "wallet", "products")}</section>` : ""}
 <article><div class="tools"><div class="search">${icon("search")}<input aria-label="Buscar" placeholder="${tab === "categories" ? "Buscar categoria" : "Buscar por produto ou SKU"}" value="${esc(query)}"></div>
 ${stock ? `<select aria-label="Categoria" id="category"><option value="">Todas as categorias</option>${categories.map((c) => `<option value="${c.id}">${esc(c.nome)}</option>`).join("")}</select><select aria-label="Status" id="filter"><option value="">Todos os status</option><option>Disponível</option><option>Estoque baixo</option><option>Esgotado</option></select>${button("export", "Exportar CSV", "download", "square")}` : ""}</div><div id="list"></div></article>`;
  $(".search input").oninput = (e) => {
    query = e.target.value;
    list();
  };
  if (stock) {
    $("#filter").value = filter;
    $("#category").value = category;
    $("#filter").onchange = (e) => {
      filter = e.target.value;
      list();
    };
    $("#category").onchange = (e) => {
      category = e.target.value;
      list();
    };
  }
  list();
}
const matches = (p) =>
  (p.nome + " " + (p.sku ?? ""))
    .toLowerCase()
    .includes(query.trim().toLowerCase());
const visible = () =>
  products.filter(
    (p) =>
      matches(p) &&
      (!filter || state(p) === filter) &&
      (!category || p.categoriaId == category),
  );
function item(p) {
  const symbol =
    [
      "mouse",
      "keyboard",
      "headphones",
      "monitor",
      "usb",
      "webcam",
      "mic",
      "cable",
    ][p.id - 1] ?? "package";
  return `<div class="flex"><i>${icon(symbol)}</i><div><b>${esc(p.nome)}</b><small>${esc(p.sku)}</small></div></div>`;
}
function list() {
  let columns, rows;
  if (tab === "products") {
    columns = [
      "Produto",
      "Categoria",
      "Preço unitário",
      "Quantidade",
      "Status",
      "",
    ];
    rows = visible().map((p) => [
      item(p),
      esc(categoryName(p.categoriaId)),
      money(p.preco),
      `<b>${p.saldo}</b> un.`,
      `<span class="badge ${!p.saldo ? "red" : p.saldo <= p.minimo ? "yellow" : ""}">${state(p)}</span>`,
      button("options", "Opções de " + esc(p.nome), "ellipsis", "square", p.id),
    ]);
  } else if (tab === "categories") {
    columns = ["Categoria", "Produtos", ""];
    rows = categories
      .filter(matches)
      .map((c) => [
        esc(c.nome),
        products.filter((p) => p.categoriaId === c.id).length,
        button("editCategory", "Editar", "pencil", "square", c.id),
      ]);
  } else {
    columns = ["Produto", "Data e hora", "Operação", "Quantidade"];
    rows = moves
      .filter((m) => product(m.produtoId) && matches(product(m.produtoId)))
      .map((m) => [
        item(product(m.produtoId)),
        new Date(m.data.endsWith("Z") ? m.data : m.data + "Z").toLocaleString(
          "pt-BR",
        ),
        m.variacao > 0 ? "Entrada" : "Saída",
        Math.abs(m.variacao),
      ]);
  }
  $("#list").innerHTML = rows.length
    ? `<table><thead><tr>${columns.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell, i) => `<td data-label="${columns[i]}">${cell}</td>`).join("")}</tr>`).join("")}</tbody></table>`
    : empty("Nenhum registro encontrado.");
}
function navigate(key, status = "") {
  tab = key;
  query = category = "";
  filter = status;
  render();
}
function remove(path, name) {
  modal(
    "Confirmar exclusão",
    `<p>Excluir ${esc(name)}?</p>`,
    () => api(path, "DELETE"),
    "Excluir",
  );
}
const actions = {
  products: () => navigate("products"),
  low: () => navigate("products", "Estoque baixo"),
  out: () => navigate("products", "Esgotado"),
  categories: () => navigate("categories"),
  moves: () => navigate("moves"),
  options(id) {
    const p = product(id);
    modal(
      esc(p.nome),
      `<p>Saldo atual · ${p.saldo} un.</p>` +
        button("move", "Movimentar", "arrow-left-right", "primary", id) +
        button("edit", "Editar produto", "pencil", "", id) +
        button("deleteProduct", "Excluir produto", "trash-2", "danger", id),
    );
  },
  deleteProduct: (id) => remove("produtos/" + id, product(id).nome),
  deleteCategory: (id) => remove("categorias/" + id, categoryName(id)),
  editCategory(id) {
    modal(
      id ? "Editar categoria" : "Nova categoria",
      field("Nome", "nome", categoryName(id), "required maxlength=50"),
      (data) =>
        api(id ? "categorias/" + id : "categorias", id ? "PUT" : "POST", {
          ...data,
          id,
        }),
      "Salvar",
      id ? button("deleteCategory", "Excluir", "trash-2", "danger", id) : "",
    );
  },
  edit(id) {
    if (!categories.length) return actions.editCategory(0);
    const p = product(id) ?? {};
    modal(
      id ? "Editar produto" : "Novo produto",
      field("Produto", "nome", p.nome, "required maxlength=90") +
        field("SKU", "sku", p.sku, "required maxlength=24") +
        select(
          "Categoria",
          "categoriaId",
          categories.map((c) => [c.id, c.nome]),
          p.categoriaId,
        ) +
        field(
          "Preço unitário (R$)",
          "preco",
          p.preco,
          "required type=number min=0 step=0.01",
        ) +
        field(
          "Estoque mínimo",
          "minimo",
          p.minimo ?? 0,
          "required type=number min=0",
        ) +
        (id
          ? ""
          : "<small>Após cadastrar, use Movimentar para registrar a primeira entrada.</small>"),
      async (data) => {
        await api(
          id ? "produtos/" + id : "produtos",
          id ? "PUT" : "POST",
          data,
        );
        query = filter = category = "";
      },
    );
  },
  move(id) {
    if (!products.length)
      return notify("Cadastre um produto antes de movimentar.");
    modal(
      "Movimentar estoque",
      select(
        "Produto",
        "produto",
        products.map((p) => [p.id, p.nome + " · " + p.saldo + " un."]),
        id,
      ) +
        select("Operação", "tipo", [
          [1, "Entrada"],
          [-1, "Saída"],
        ]) +
        field(
          "Quantidade",
          "quantidade",
          "",
          "type=number min=1 max=1000000 required",
        ),
      (d) =>
        api(
          "produtos/" + d.produto + "/movimentos",
          "POST",
          d.quantidade * d.tipo,
        ),
      "Confirmar",
    );
  },
  export() {
    const csv = [
      ["SKU", "Nome", "Categoria", "Preço", "Saldo", "Mínimo"],
      ...visible().map((p) => [
        p.sku,
        p.nome,
        categoryName(p.categoriaId),
        p.preco.toFixed(2).replace(".", ","),
        p.saldo,
        p.minimo,
      ]),
    ]
      .map((row) =>
        row
          .map(
            (v) =>
              '"' +
              String(v)
                .replace(/^[\s]*[=+@-]/, "'$&")
                .replaceAll('"', '""') +
              '"',
          )
          .join(";"),
      )
      .join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\ufeff", csv], { type: "text/csv" }),
    );
    a.download = "estoque.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
};
load().catch(showError);
