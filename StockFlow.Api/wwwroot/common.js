const $ = (selector) => document.querySelector(selector);
const esc = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const icon = (name) =>
  `<svg aria-hidden="true"><use href="icons.svg#${name}"/></svg>`;
const button = (action, label, symbol, style = "", id = "") =>
  `<button type="button" data-action="${action}" data-id="${id}" class="${style}" aria-label="${label}" title="${label}">${symbol ? icon(symbol) : ""}${style.includes("square") ? "" : label}</button>`;
const field = (label, key, value = "", attrs = "") =>
  `<label>${label}<input name="${key}" value="${esc(value)}" ${attrs}></label>`;
const select = (label, key, items, current) =>
  `<label>${label}<select required name="${key}">${items.map(([id, name]) => `<option value="${esc(id)}" ${id == current ? "selected" : ""}>${esc(name)}</option>`).join("")}</select></label>`;
const empty = (message) => `<div class="empty">${message}</div>`;
const dialog = $("dialog");
let timer;
function notify(message) {
  $("#toast").textContent = message;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").textContent = ""), 3600);
}
async function api(path, method = "GET", body) {
  const response = await fetch("api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (response.status === 204) return;
  const data = response.headers.get("content-type")?.includes("json")
    ? await response.json()
    : await response.text();
  if (!response.ok)
    throw Error(
      data?.mensagem ||
        (typeof data === "string"
          ? data
          : "Confira os dados e tente novamente."),
    );
  return data;
}
function modal(title, content, save, submit = "Salvar", extra = "") {
  dialog.innerHTML = `<form><div class="line"><h2>${title}</h2>${button("close", "Fechar", "x", "square")}</div>${content}<div role="alert"></div><footer>${extra}${save ? `<button class="primary">${submit}</button>` : ""}</footer></form>`;
  if (!dialog.open) dialog.showModal();
  $("form").onsubmit = async (event) => {
    event.preventDefault();
    if (!save) return;
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    form.querySelector(".primary").disabled = true;
    try {
      await save(data);
      dialog.close();
      notify("Alterações salvas");
      await load();
    } catch (error) {
      showError(error);
    } finally {
      form.querySelector(".primary").disabled = false;
    }
  };
}
function showError(error) {
  if (dialog.open) $("[role=alert]").textContent = error.message;
  else notify(error.message);
}
document.addEventListener("click", async (event) => {
  const target = event.target.closest("[data-action]");
  if (!target) return;
  const { action, id } = target.dataset;
  if (action === "close") return dialog.close();
  try {
    await actions[action](Number(id));
  } catch (error) {
    showError(error);
  }
});
