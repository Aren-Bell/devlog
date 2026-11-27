import { apiEnabled } from "./storage.js";
import { apiRequest } from "./api.js";
import { esc } from "../utils.js";

export const matchesSearch = (query, values) =>
  values.some((value) => String(value ?? "").toLowerCase().includes(query.trim().toLowerCase()));

export function searchForm(label, query, resource, filters = {}) {
  const select = (name, label, options) => `<div><label for="filter-${name}">${label}</label><select id="filter-${name}" name="${name}">${options.map(([value, text]) => `<option value="${value}" ${filters[name] === value ? "selected" : ""}>${text}</option>`).join("")}</select></div>`;
  const dates = resource === "paths" ? "" : ["from", "to"].map((name) => `<div><label for="filter-${name}">${name === "from" ? "Dari tanggal" : "Sampai tanggal"}</label><input type="date" id="filter-${name}" name="${name}" value="${esc(filters[name] || "")}" /></div>`).join("");
  const options = resource === "notes"
    ? select("understanding", "Status pemahaman", [["", "Semua status"], ["belum_paham", "Belum paham"], ["perlu_latihan", "Perlu latihan"], ["sudah_paham", "Sudah paham"]])
    : resource === "paths"
      ? select("origin", "Asal path", [["", "Semua path"], ["custom", "Path pribadi"], ["builtin", "Path bawaan"]])
      : select("type", "Jenis", [["", "Semua jenis"], ["schedule", "Jadwal belajar"], ["deadline", "Tenggat"]]);
  return `<form id="search-form" role="search" class="section-space">
    <label for="search-query">${esc(label)}</label>
    <div class="toolbar">
      <div class="search-input-shell">
        <input id="search-query" aria-label="${esc(label)}" name="search" type="search" maxlength="150" value="${esc(query)}" placeholder="Ketik kata kunci" />
        <button type="button" class="search-filter-toggle" popovertarget="search-filter-popup" aria-label="Buka filter dan pengurutan${Object.keys(filters).length ? ", filter aktif" : ""}" title="Filter dan pengurutan"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>${Object.keys(filters).length ? `<span class="filter-active-dot" aria-hidden="true"></span>` : ""}</button>
      </div>
      <button type="submit">Cari</button><button type="reset">Reset</button>
    </div>
    <div id="search-filter-popup" class="search-filter-popup" popover role="dialog" aria-labelledby="filter-heading">
      <div class="section-head"><h2 id="filter-heading">Filter & urutan</h2><button type="button" popovertarget="search-filter-popup" popovertargetaction="hide" aria-label="Tutup filter">Tutup</button></div>
      <div class="search-filters">${options}${select("sort", "Urutkan", [["", resource === "events" ? "Tanggal terdekat" : "Terbaru"], [resource === "events" ? "newest" : "oldest", resource === "events" ? "Tanggal terjauh" : "Terlama"], ["title", "Judul A–Z"]])}${dates}</div>
      <p id="filter-error" class="error" role="alert"></p>
      <div class="form-actions"><button type="reset">Reset</button><button type="submit" class="primary">Terapkan</button></div>
    </div>
    <p id="search-status" role="status" aria-live="polite">${query ? `Hasil pencarian untuk “${esc(query)}”` : Object.keys(filters).length ? "Filter diterapkan." : ""}</p>
  </form>`;
}

export function bindSearch(load, render) {
  const form = document.querySelector("#search-form");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    event.stopPropagation();
    const query = form.elements.search.value.trim();
    const filters = Object.fromEntries([...new FormData(form)].filter(([key, value]) => key !== "search" && value));
    if (!query && !Object.keys(filters).length) { render("", null, {}); return; }
    if (filters.from && filters.to && filters.from > filters.to) {
      form.querySelector("#search-status").textContent = "Tanggal awal harus sebelum atau sama dengan tanggal akhir.";
      form.querySelector("#filter-error").textContent = "Tanggal awal harus sebelum atau sama dengan tanggal akhir.";
      return;
    }
    const popup = form.querySelector("#search-filter-popup");
    if (popup.matches(":popover-open")) popup.hidePopover();
    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    form.querySelector("#search-status").textContent = "Mencari...";
    try {
      const results = await load(query, apiEnabled ? apiRequest : null, filters);
      if (form.isConnected) render(query, results, filters);
    } catch (error) {
      if (form.isConnected) form.querySelector("#search-status").textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });
  form.addEventListener("reset", (event) => {
    event.preventDefault();
    render("", null, {});
  });
}

export function filterList(items, filters, dateField) {
  return items.filter((item) =>
    (!filters.understanding || item.understanding === filters.understanding) &&
    (!filters.type || item.type === filters.type) &&
    (!filters.origin || (filters.origin === "builtin" ? Boolean(item.isTemplate || item.sourceTemplateId) : !item.isTemplate && !item.sourceTemplateId)) &&
    (!filters.from || item[dateField] >= filters.from) &&
    (!filters.to || item[dateField] <= filters.to))
    .sort((a, b) => {
      if (filters.sort === "title") return a.title < b.title ? -1 : a.title > b.title ? 1 : 0;
      const field = dateField || "createdAt";
      const direction = filters.sort === "oldest" || (!filters.sort && field === "date") ? 1 : -1;
      return String(a[field] || "").localeCompare(String(b[field] || "")) * direction;
    });
}
