
const STATUS_LABELS = {
  todo: "To do",
  in_progress: "In progress",
  client_review: "Client review",
  blocked: "Blocked",
  done: "Done",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const DAY = 864e5;
const daysBetween = (a, b) => Math.round((new Date(a) - new Date(b)) / DAY);

const BUCKETS = [
  { key: "overdue", label: "Overdue" },
  { key: "blocked", label: "Blocked" },
  { key: "today", label: "Due today" },
  { key: "client", label: "With client" },
  { key: "week", label: "This week" },
  { key: "later", label: "Later" },
  { key: "done", label: "Done" },
];

const STRIP = [
  { id: "overdue", label: "Overdue", test: (i, t) => i.status !== "done" && i.due < t },
  { id: "today", label: "Due today", test: (i, t) => i.status !== "done" && i.due === t },
  { id: "blocked", label: "Blocked", test: (i) => i.status === "blocked" },
  { id: "client", label: "With client", test: (i) => i.status === "client_review" },
];

const state = { items: [], raw: [], mode: "normal", expanded: new Set(), today: "", filter: null, people: {}, client: "", owner: "", q: "" };
const LIMIT = 12;

function baseItems() {
  const { items, client, owner, q } = state;
  const needle = q.trim().toLowerCase();
  return items.filter((i) =>
    (!client || i.client === client) &&
    (!owner || i.owners.includes(owner)) &&
    (!needle || `${i.title} ${i.id} ${i.brand} ${i.type}`.toLowerCase().includes(needle))
  );
}

function render() {
  const n = state.items.length;
  const c = new Set(state.items.map((i) => i.client)).size;
  document.getElementById("subtitle").textContent = n ? `${n} items across ${c} clients` : "No items yet";
  document.querySelectorAll("[data-mode]").forEach((b) =>
    b.classList.toggle("is-active", b.dataset.mode === state.mode)
  );
  renderStrip();
  renderGroups();
}

function buildItems(raw, mode) {
  if (mode === "empty") return [];
  if (mode !== "overloaded") return raw;
  return Array.from({ length: 5 }, (_, k) =>
    raw.map((it) => (k === 0 ? it : { ...it, id: `${it.id}-${k + 1}` }))
  ).flat();
}

function setMode(mode) {
  state.mode = mode;
  state.items = buildItems(state.raw, mode);
  state.expanded = new Set();
  state.filter = null;
  history.replaceState(null, "", mode === "normal" ? location.pathname : `?state=${mode}`);
  render();
}

function renderStrip() {
  const { today, filter } = state;
  const items = baseItems();
  document.getElementById("strip").innerHTML = STRIP.map((s) => {
    const n = items.filter((i) => s.test(i, today)).length;
    return `<button class="tile ${filter === s.id ? "is-active" : ""}" data-filter="${s.id}">
      <span class="tile-n">${n}</span><span class="tile-l">${s.label}</span></button>`;
  }).join("");
}

function renderGroups() {
  const { today, filter, expanded } = state;
  const active = STRIP.find((s) => s.id === filter);
  const base = baseItems();
  const shown = active ? base.filter((i) => active.test(i, today)) : base;
  const el = document.getElementById("groups");

  if (!state.items.length) {
    el.innerHTML = `<div class="empty-state"><h2>No work yet</h2><p>Jobs will show up here, grouped by what needs attention first.</p></div>`;
    return;
  }

  const html = BUCKETS.map((b) => {
    const rows = shown
      .filter((i) => classify(i, today) === b.key)
      .sort((a, c) => a.due.localeCompare(c.due));
    if (!rows.length) return "";
    const open = expanded.has(b.key);
    const isDone = b.key === "done";
    const visible = isDone ? (open ? rows : []) : open ? rows : rows.slice(0, LIMIT);
    let toggle = "";
    if (isDone || rows.length > LIMIT) {
      const label = open ? "Show fewer" : isDone ? `Show ${rows.length} done` : `Show ${rows.length - LIMIT} more`;
      toggle = `<button class="more" type="button" data-toggle="${b.key}">${label}</button>`;
    }
    return `<section class="group">
      <h2 class="group-head">${b.label} <span>${rows.length}</span></h2>
      <div class="list">${visible.map((r) => renderRow(r, today)).join("")}</div>
      ${toggle}
    </section>`;
  }).join("");

  el.innerHTML = html || `<p class="empty">No work matches these filters.</p>`;
}

function classify(item, today) {
  if (item.status === "done") return "done";
  const d = daysBetween(item.due, today); // negative = late
  if (d < 0) return "overdue";
  if (item.status === "blocked") return "blocked";
  if (d === 0) return "today";
  if (item.status === "client_review") return "client";
  if (d <= 7) return "week";
  return "later";
}

function formatDue(iso) {
  const [, month, day] = iso.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}`;
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function dueLabel(item, today) {
  if (item.status === "done") return { text: formatDue(item.due), cls: "" };
  const d = daysBetween(item.due, today);
  if (d < 0) return { text: `${-d}d late`, cls: "is-overdue" };
  if (d === 0) return { text: "Today", cls: "is-today" };
  return { text: d === 1 ? "Tomorrow" : `in ${d}d`, cls: "" };
}

function ownerName(initials) {
  const p = state.people[initials];
  if (!p) return escapeHtml(initials);
  const [first, last = ""] = p.name.split(" ");
  return `<span title="${escapeHtml(p.role)}">${escapeHtml(first)} ${escapeHtml(last[0] || "")}.</span>`;
}

function renderRow(item, today) {
  const due = dueLabel(item, today);
  const pri = item.priority === "normal" ? "" : `<span class="pri ${item.priority}">${item.priority}</span>`;
  return `
    <div class="row ${item.status === "done" ? "is-done" : ""}">
      <div class="row-main">
        <div class="row-title">${escapeHtml(item.title)} ${pri}</div>
        <div class="row-meta"><span class="id">${escapeHtml(item.id)}</span> · ${escapeHtml(item.client)} / ${escapeHtml(item.brand)} · ${escapeHtml(item.type)}</div>
      </div>
      <div class="row-status"><span class="tag ${item.status}">${STATUS_LABELS[item.status]}</span></div>
      <div class="row-owners">${item.owners.map(ownerName).join(", ")}</div>
      <div class="row-due ${due.cls}">${due.text}<small>${formatDue(item.due)}</small></div>
    </div>`;
}

async function main() {
  //theme code

  const themeBtn = document.getElementById("theme-toggle");
  const syncThemeBtn = () => {
    const dark = document.documentElement.dataset.theme === "dark";
    themeBtn.textContent = dark ? "Light mode" : "Dark mode";
  };
  syncThemeBtn();
  themeBtn.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) { }
    syncThemeBtn();
  });

  //menu code
  const menuBtn = document.getElementById("menu-toggle");
  menuBtn.addEventListener("click", () => {
    const open = document.querySelector(".sidebar").classList.toggle("is-open");
    menuBtn.setAttribute("aria-expanded", open);
  });

  //filters code
  const [work, ppl] = await Promise.all([
    fetch("data/work-items.json").then((r) => r.json()),
    fetch("data/people-and-clients.json").then((r) => r.json()),
  ]);
  const { today, items } = work;
  state.people = Object.fromEntries(ppl.people.map((p) => [p.initials, p]));
  state.raw = items;
  state.today = today;

  const clients = ppl.clients.map((c) => c.name);
  document.getElementById("client-links").innerHTML = clients
    .map((c) => `<a class="nav-link" href="#">${escapeHtml(c)}</a>`)
    .join("");

  const clientSel = document.getElementById("f-client");
  const ownerSel = document.getElementById("f-owner");
  clientSel.insertAdjacentHTML("beforeend", clients.map((c) => `<option>${escapeHtml(c)}</option>`).join(""));
  ownerSel.insertAdjacentHTML("beforeend", Object.values(state.people)
    .map((p) => `<option value="${escapeHtml(p.initials)}">${escapeHtml(p.name)}</option>`).join(""));

  document.getElementById("strip").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-filter]");
    if (!btn) return;
    state.filter = state.filter === btn.dataset.filter ? null : btn.dataset.filter;
    render();
  });
  document.getElementById("q").addEventListener("input", (e) => { state.q = e.target.value; render(); });
  clientSel.addEventListener("change", (e) => { state.client = e.target.value; render(); });
  ownerSel.addEventListener("change", (e) => { state.owner = e.target.value; render(); });
  document.getElementById("clear").addEventListener("click", () => {
    Object.assign(state, { client: "", owner: "", q: "", filter: null });
    document.getElementById("q").value = "";
    clientSel.value = "";
    ownerSel.value = "";
    render();
  });

  document.getElementById("groups").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-toggle]");
    if (!btn) return;
    const k = btn.dataset.toggle;
    state.expanded.has(k) ? state.expanded.delete(k) : state.expanded.add(k);
    renderGroups();
  });
  document.querySelectorAll("[data-mode]").forEach((b) =>
    b.addEventListener("click", () => setMode(b.dataset.mode))
  );
  const initial = new URLSearchParams(location.search).get("state");
  setMode(["empty", "overloaded"].includes(initial) ? initial : "normal");
}

main();
