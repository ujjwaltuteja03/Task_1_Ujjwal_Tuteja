const { today, items } = require("./data/work-items.json");
const live = items.filter(i => i.status !== "done");
const count = (arr, key) => arr.reduce((m, i) => (m[key(i)] = (m[key(i)] || 0) + 1, m), {});
const days = (a, b) => Math.round((new Date(a) - new Date(b)) / 864e5);

console.log("today:", today, "total:", items.length);
console.log("by status:", count(items, i => i.status));
console.log("by priority:", count(items, i => i.priority));
console.log("by client:", count(items, i => i.client));
console.log("overdue (not done):", live.filter(i => i.due < today).length);
console.log("due today:", live.filter(i => i.due === today).length);
console.log("due in next 7 days:", live.filter(i => days(i.due, today) > 0 && days(i.due, today) <= 7).length);
console.log("overdue AND blocked:", live.filter(i => i.due < today && i.status === "blocked").length);
console.log("max days overdue:", Math.max(0, ...live.map(i => days(today, i.due))));
console.log("by owner (live):", count(live.flatMap(i => i.owners.map(o => ({ o }))), x => x.o));
console.log("duplicate titles:", Object.entries(count(items, i => i.title)).filter(([, n]) => n > 1));
console.log("done but past due:", items.filter(i => i.status === "done" && i.due < today).length);