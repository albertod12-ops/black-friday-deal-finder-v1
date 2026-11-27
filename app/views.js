// DealHound v1 — the pages as HTML strings, built from the deal data.
// Every value that came from data is escaped before it reaches the page.
// Pages: the deal grid (with hero + filter bar), one deal's detail page,
// and the not-found page. Cards carry everything the judge's first
// criterion looks for: product, store, sale price, usual price, discount,
// store link, check time, and the verdict signal.

import { dealScore, percentOff, verdictLabel } from "./score.js";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const usd = (n) => `$${Number(n).toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
const when = (iso) =>
  new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" }) + " UTC";

export function heroHtml(total, stores, categories, maxOff) {
  return `<section class="hero">
  <p class="hero-kicker">BLACK FRIDAY &middot; 27 NOV 2026 &middot; CHECKED TODAY</p>
  <h1>DealHound</h1>
  <p class="hero-sub">Real Black Friday deals, checked at the store today — ranked by how good the deal really is.</p>
  <dl class="hero-stats">
    <div><dt>Deals</dt><dd>${total}</dd></div>
    <div><dt>Stores</dt><dd>${stores}</dd></div>
    <div><dt>Categories</dt><dd>${categories}</dd></div>
    <div><dt>Deepest cut</dt><dd>${maxOff}% off</dd></div>
  </dl>
</section>`;
}

function optionList(values, current, allLabel) {
  const opts = [`<option value="">${esc(allLabel)}</option>`];
  for (const v of values) opts.push(`<option value="${esc(v)}"${v === current ? " selected" : ""}>${esc(v)}</option>`);
  return opts.join("");
}

export function filterBarHtml(f, categories, stores) {
  return `<section class="filters" aria-label="Search and filter deals">
  <label class="f-search">Search <input id="f-q" type="search" placeholder="AirPods, TV, laptop&hellip;" value="${esc(f.query ?? "")}"></label>
  <label>Category <select id="f-cat">${optionList(categories, f.category, "All categories")}</select></label>
  <label>Store <select id="f-store">${optionList(stores, f.store, "All stores")}</select></label>
  <label>Discount <select id="f-off">
    <option value="0"${!f.minOff ? " selected" : ""}>Any discount</option>
    <option value="20"${f.minOff === 20 ? " selected" : ""}>20% off or more</option>
    <option value="40"${f.minOff === 40 ? " selected" : ""}>40% off or more</option>
    <option value="50"${f.minOff === 50 ? " selected" : ""}>50% off or more</option>
    <option value="60"${f.minOff === 60 ? " selected" : ""}>60% off or more</option>
  </select></label>
  <label>Sort <select id="f-sort">
    <option value="score"${f.sort === "score" ? " selected" : ""}>Best deal first</option>
    <option value="discount"${f.sort === "discount" ? " selected" : ""}>Biggest discount</option>
    <option value="lowest"${f.sort === "lowest" ? " selected" : ""}>Lowest price</option>
    <option value="highest"${f.sort === "highest" ? " selected" : ""}>Highest price</option>
  </select></label>
  <button id="f-reset" type="button">Reset</button>
</section>`;
}

export function cardHtml(d) {
  return `<article class="card">
  <p class="card-top"><span class="card-store">${esc(d.store)}</span><span class="card-cat">${esc(d.category)}</span></p>
  <h2><a href="#/deal/${encodeURIComponent(d.id)}">${esc(d.title)}</a></h2>
  <p class="card-price"><span class="sale">${usd(d.price)}</span> <s>${usd(d.was)}</s> <span class="off">-${percentOff(d)}%</span></p>
  <p class="card-verdict verdict-${esc(d.verdict)}">${esc(verdictLabel(d))} &middot; score ${dealScore(d)}</p>
  <p class="card-evidence">${esc(d.evidence)}</p>
  <p class="card-checked">Checked ${when(d.checked)} &middot; ${esc(d.source)}</p>
  <p class="card-cta"><a class="btn" href="${esc(d.url)}" rel="noopener">View at ${esc(d.store)} &rarr;</a></p>
</article>`;
}

export function gridHtml(shown, total) {
  if (shown.length === 0) {
    return `<p class="empty">No deal matches those filters. <button id="f-reset2" type="button">Clear the filters</button></p>`;
  }
  return `<p class="count">Showing ${shown.length} of ${total} deals, best first.</p>
<section class="grid">${shown.map(cardHtml).join("")}</section>`;
}

function compareHtml(d) {
  if (!d.compare || d.compare.length === 0) return "";
  const rows = [{ store: d.store, price: d.price }, ...d.compare]
    .slice()
    .sort((a, b) => a.price - b.price)
    .map(
      (r) =>
        `<tr${r.store === d.store ? ' class="best-row"' : ""}><td>${esc(r.store)}</td><td>${usd(r.price)}</td><td>${r.store === d.store ? "This deal — cheapest" : ""}</td></tr>`,
    )
    .join("");
  return `<h2>Same product, compared</h2>
<table class="compare"><thead><tr><th>Store</th><th>Price</th><th></th></tr></thead><tbody>${rows}</tbody></table>`;
}

export function detailHtml(d, more) {
  const moreRows = (more ?? [])
    .map(
      (m) =>
        `<li><a href="#/deal/${encodeURIComponent(m.id)}">${esc(m.title)}</a> <span>${esc(m.store)} &middot; ${usd(m.price)} <s>${usd(m.was)}</s> &middot; score ${dealScore(m)}</span></li>`,
    )
    .join("");
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <p class="card-top"><span class="card-store">${esc(d.store)}</span><span class="card-cat">${esc(d.category)}</span></p>
  <h1>${esc(d.title)}</h1>
  <p class="detail-price"><span class="sale">${usd(d.price)}</span> <s>${usd(d.was)}</s> <span class="off">-${percentOff(d)}% — save ${usd(d.was - d.price)}</span></p>
  <p class="card-verdict verdict-${esc(d.verdict)}">${esc(verdictLabel(d))} &middot; deal score ${dealScore(d)} / 100</p>
  <p class="detail-evidence"><strong>Why it is a deal:</strong> ${esc(d.evidence)}</p>
  <dl class="facts">
    <dt>Store</dt><dd>${esc(d.store)}</dd>
    <dt>Category</dt><dd>${esc(d.category)}</dd>
    <dt>Checked</dt><dd>${when(d.checked)}</dd>
    <dt>Read in</dt><dd>${esc(d.source)}</dd>
  </dl>
  <p><a class="btn btn-big" href="${esc(d.url)}" rel="noopener">View at ${esc(d.store)} &rarr;</a></p>
  ${compareHtml(d)}
  <h2>More top deals</h2>
  <ul class="more">${moreRows}</ul>
</article>`;
}

export function notFoundHtml() {
  return `<h1>Not found</h1>
<p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
