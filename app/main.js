// DealHound v1 — the router and the filter wiring.
// Routes (hash, so the static site needs no server logic):
//   #/                 the deal grid, best deal first
//   #/deal/<id>        one deal's page
//   #/cat/<category>   the grid pre-filtered to one category
// The filter bar re-renders the grid on every change without reloading.
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { deals } from "./data.js";
import { filterDeals, percentOff, sortDeals } from "./score.js";
import { detailHtml, filterBarHtml, gridHtml, heroHtml, notFoundHtml } from "./views.js";

const app = document.getElementById("app");

const categories = [...new Set(deals.map((d) => d.category))].sort();
const stores = [...new Set(deals.map((d) => d.store))].sort();
const maxOff = Math.max(...deals.map((d) => percentOff(d)));

const state = { query: "", category: "", store: "", minOff: 0, sort: "score" };

function currentList() {
  return sortDeals(filterDeals(deals, state), state.sort);
}

function paintGrid() {
  const shown = currentList();
  const grid = document.getElementById("grid-slot");
  if (grid) grid.innerHTML = gridHtml(shown, deals.length);
}

function wireFilters() {
  const q = document.getElementById("f-q");
  const cat = document.getElementById("f-cat");
  const store = document.getElementById("f-store");
  const off = document.getElementById("f-off");
  const sort = document.getElementById("f-sort");
  if (!q) return;
  q.addEventListener("input", () => {
    state.query = q.value;
    paintGrid();
  });
  cat.addEventListener("change", () => {
    state.category = cat.value;
    paintGrid();
  });
  store.addEventListener("change", () => {
    state.store = store.value;
    paintGrid();
  });
  off.addEventListener("change", () => {
    state.minOff = Number(off.value);
    paintGrid();
  });
  sort.addEventListener("change", () => {
    state.sort = sort.value;
    paintGrid();
  });
  const reset = () => {
    Object.assign(state, { query: "", category: "", store: "", minOff: 0, sort: "score" });
    render();
  };
  document.getElementById("f-reset")?.addEventListener("click", reset);
  document.getElementById("f-reset2")?.addEventListener("click", reset);
}

function render() {
  window.__shotReady = false;
  const hash = location.hash || "#/";
  const dealMatch = hash.match(/^#\/deal\/([^/?]+)/);
  const catMatch = hash.match(/^#\/cat\/([^/?]+)/);
  if (dealMatch) {
    const found = deals.find((d) => d.id === decodeURIComponent(dealMatch[1]));
    document.title = `${found ? found.title : "Not found"} | DealHound`;
    const more = found ? sortDeals(deals, "score").filter((d) => d.id !== found.id).slice(0, 3) : [];
    app.innerHTML = found ? detailHtml(found, more) : notFoundHtml();
  } else {
    if (catMatch) state.category = decodeURIComponent(catMatch[1]);
    document.title = "DealHound — real Black Friday deals, checked today";
    app.innerHTML =
      heroHtml(deals.length, stores.length, categories.length, maxOff) +
      filterBarHtml(state, categories, stores) +
      `<div id="grid-slot">${gridHtml(currentList(), deals.length)}</div>`;
    wireFilters();
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener("hashchange", render);
render();
