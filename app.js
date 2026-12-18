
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

const state = { items: [], today: "", filter: null, people: {} };

function renderStrip() {
  const { items, today, filter } = state;
  document.getElementById("strip").innerHTML = STRIP.map((s) => {
    const n = items.filter((i) => s.test(i, today)).length;
    return `<button class="tile ${filter === s.id ? "is-active" : ""}" data-filter="${s.id}">
      <span class="tile-n">${n}</span><span class="tile-l">${s.label}</span></button>`;
  }).join("");
}

function renderGroups() {
  const { items, today, filter } = state;
  const active = STRIP.find((s) => s.id === filter);
  const shown = active ? items.filter((i) => active.test(i, today)) : items;
  document.getElementById("groups").innerHTML = BUCKETS.map((b) => {
    const rows = shown
      .filter((i) => classify(i, today) === b.key)
      .sort((a, c) => a.due.localeCompare(c.due));
    if (!rows.length) return "";
    return `<section class="group">
      <h2 class="group-head">${b.label} <span>${rows.length}</span></h2>
      <div class="list">${rows.map((r) => renderRow(r, today)).join("")}</div>
    </section>`;
  }).join("");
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
  const [work, ppl] = await Promise.all([
    fetch("data/work-items.json").then((r) => r.json()),
    fetch("data/people-and-clients.json").then((r) => r.json()),
  ]);
  const { today, items } = work;
  state.people = Object.fromEntries(ppl.people.map((p) => [p.initials, p]));
  state.items = items;
  state.today = today;

  const clients = [...new Set(items.map((i) => i.client))];
  document.getElementById("subtitle").textContent = `${items.length} items across ${clients.length} clients`;
  document.getElementById("client-links").innerHTML = clients
    .map((c) => `<a class="nav-link" href="#">${escapeHtml(c)}</a>`)
    .join("");

  document.getElementById("strip").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-filter]");
    if (!btn) return;
    state.filter = state.filter === btn.dataset.filter ? null : btn.dataset.filter;
    renderStrip();
    renderGroups();
  });

  renderStrip();
  renderGroups();
}

main();
