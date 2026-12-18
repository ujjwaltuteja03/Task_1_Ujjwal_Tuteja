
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

const HEAD = `<tr><th>ID</th><th>Title</th><th>Client</th><th>Brand</th><th>Type</th><th>Status</th><th>Priority</th><th>Owners</th><th>Due</th></tr>`;

const state = { items: [], today: "", filter: null };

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
      <table class="work-table"><thead>${HEAD}</thead>
      <tbody>${rows.map((r) => renderRow(r, today)).join("")}</tbody></table>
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

function renderRow(item, today) {
  const done = item.status === "done";
  const overdue = !done && item.due < today;
  return `
    <tr class="${done ? "is-done" : ""}">
      <td class="id">${escapeHtml(item.id)}</td>
      <td class="title">${escapeHtml(item.title)}</td>
      <td class="client">${escapeHtml(item.client)}</td>
      <td class="brand-cell">${escapeHtml(item.brand)}</td>
      <td class="type">${escapeHtml(item.type)}</td>
      <td><span class="status ${item.status === "todo" ? "todo" : done ? "done" : ""}">${STATUS_LABELS[item.status]}</span></td>
      <td><span class="priority ${item.priority}">${escapeHtml(item.priority)}</span></td>
      <td class="owners">${item.owners.map(escapeHtml).join(" · ")}</td>
      <td class="due ${overdue ? "is-overdue" : ""}">${formatDue(item.due)}</td>
    </tr>`;
}

async function main() {
  const res = await fetch("data/work-items.json");
  const { today, items } = await res.json();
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
