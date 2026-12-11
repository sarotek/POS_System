// Helpers that build dashboard/report data from the existing report endpoints.
import { adminReportDetails, getOrder, listPosTables } from "./api.js";

export const ymd = (d) => {
  const z = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
};
export const addDays = (s, n) => {
  const d = new Date(s + "T00:00:00");
  d.setDate(d.getDate() + n);
  return ymd(d);
};
export const today = () => ymd(new Date());

export function daysBetween(start, end, max = 62) {
  const out = [];
  let d = start;
  while (d <= end && out.length < max) { out.push(d); d = addDays(d, 1); }
  return out;
}

// One details call per day (the backend has no per-day endpoint yet).
export async function fetchDaily(start, end) {
  const days = daysBetween(start, end);
  const res = await Promise.all(days.map((d) => adminReportDetails(null, null, d, d).catch(() => null)));
  return days.map((d, i) => {
    const t = res[i]?.totals || {};
    const items = [...(res[i]?.food || []), ...(res[i]?.drink || []), ...(res[i]?.snack || [])];
    return {
      date: d,
      label: d.slice(8),
      total: t.GRAND || 0,
      food: t.FOOD || 0,
      drink: t.DRINK || 0,
      snack: t.SNACK || 0,
      qty: items.reduce((s, x) => s + (x.qty || 0), 0),
    };
  });
}

export function flattenItems(details) {
  if (!details) return [];
  const tag = (arr, category) => (arr || []).map((x) => ({ ...x, category }));
  return [...tag(details.food, "FOOD"), ...tag(details.drink, "DRINK"), ...tag(details.snack, "SNACK")]
    .sort((a, b) => b.amount - a.amount);
}

// Open orders with their items (from the POS endpoints).
export async function fetchOpenOrders() {
  const tables = await listPosTables();
  const open = (Array.isArray(tables) ? tables : []).filter((t) => t.open_order_id);
  const orders = await Promise.all(open.map((t) => getOrder(t.open_order_id).catch(() => null)));
  return { tables: Array.isArray(tables) ? tables : [], orders: orders.filter(Boolean) };
}
