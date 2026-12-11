export const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

// Public / POS
export async function getMenu() {
  const r = await fetch(`${API}/menu`);
  return r.json();
}

export async function createQrOrder(tableToken, items) {
  const r = await fetch(`${API}/qr/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ table_token: tableToken, items }),
  });
  return r.json();
}

export async function listPosTables() {
  const r = await fetch(`${API}/pos/tables`);
  return r.json();
}

export async function getOrder(orderId) {
  const r = await fetch(`${API}/pos/orders/${orderId}`);
  return r.json();
}

export async function posAddItem(tableId, menu_item_id, qty, note, addonIds) {
  const r = await fetch(`${API}/pos/orders/${tableId}/add-item`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ menu_item_id, qty, note, addon_ids: addonIds && addonIds.length ? addonIds : undefined }),
  });
  return r.json();
}

export async function posDeleteItem(orderId, itemId) {
  const r = await fetch(`${API}/pos/orders/${orderId}/items/${itemId}`, { method: "DELETE" });
  return r.json();
}

export async function pay(orderId, method, amount) {
  const r = await fetch(`${API}/pos/orders/${orderId}/pay`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ method, amount }),
  });
  return r.json();
}

// Admin header helper
function adminHeaders(extra = {}) {
  const token = (typeof localStorage !== 'undefined') ? localStorage.getItem('admin_secret') : null;
  return token ? { ...extra, 'X-Admin-Secret': token } : { ...extra };
}

// Admin - Menu
export async function adminListMenu() {
  const r = await fetch(`${API}/admin/menu`, { headers: adminHeaders() });
  return r.json();
}

export async function adminCreateMenu(payload) {
  const r = await fetch(`${API}/admin/menu`, {
    method: "POST",
    headers: adminHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });
  return r.json();
}

export async function adminPatchMenu(id, payload) {
  const r = await fetch(`${API}/admin/menu/${id}`, {
    method: "PATCH",
    headers: adminHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });
  return r.json();
}

export async function adminDeleteMenu(id) {
  const r = await fetch(`${API}/admin/menu/${id}`, { method: "DELETE", headers: adminHeaders() });
  return r.json();
}

// Admin - Reports
export async function adminReportSummary(period, anchor) {
  const url = new URL(`${API}/admin/reports/summary`);
  url.searchParams.set("period", period);
  if (anchor) url.searchParams.set("anchor", anchor);
  const r = await fetch(url, { headers: adminHeaders() });
  return r.json();
}

export async function adminReportDetails(period, anchor, startDate, endDate) {
  const url = new URL(`${API}/admin/reports/details`);
  if (startDate && endDate) {
    url.searchParams.set("start_date", startDate);
    url.searchParams.set("end_date", endDate);
  } else {
    url.searchParams.set("period", period);
    if (anchor) url.searchParams.set("anchor", anchor);
  }
  const r = await fetch(url, { headers: adminHeaders() });
  return r.json();
}

// Admin - Tables
export async function getTablesPublic() {
  const r = await fetch(`${API}/tables`);
  return r.json();
}

export async function adminListTables() {
  const r = await fetch(`${API}/admin/tables`, { headers: adminHeaders() });
  return r.json();
}

export async function adminCreateTable(name) {
  const r = await fetch(`${API}/admin/tables`, {
    method: "POST",
    headers: adminHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ name }),
  });
  return r.json();
}

export async function adminPatchTable(id, payload) {
  const r = await fetch(`${API}/admin/tables/${id}`, {
    method: "PATCH",
    headers: adminHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });
  return r.json();
}

export async function adminDeleteTable(id) {
  const r = await fetch(`${API}/admin/tables/${id}`, { method: "DELETE", headers: adminHeaders() });
  return r.json();
}

// Admin - Addons
export async function adminGetAddons() {
  const r = await fetch(`${API}/admin/addons`, { headers: adminHeaders() });
  return r.json();
}

export async function adminPatchAddons(payload) {
  const r = await fetch(`${API}/admin/addons`, {
    method: "PATCH",
    headers: adminHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });
  return r.json();
}

// Dynamic Add-ons
export async function getAddons(category) {
  const url = new URL(`${API}/addons`);
  if (category) url.searchParams.set('category', category);
  const r = await fetch(url);
  return r.json();
}

export async function adminAddonsList() {
  const r = await fetch(`${API}/admin/addons/items`, { headers: adminHeaders() });
  return r.json();
}

export async function adminAddonsCreate(payload) {
  const r = await fetch(`${API}/admin/addons/items`, {
    method: 'POST',
    headers: adminHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  return r.json();
}

export async function adminAddonsPatch(id, payload) {
  const r = await fetch(`${API}/admin/addons/items/${id}`, {
    method: 'PATCH',
    headers: adminHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  return r.json();
}

export async function adminAddonsDelete(id) {
  const r = await fetch(`${API}/admin/addons/items/${id}`, { method: 'DELETE', headers: adminHeaders() });
  return r.json();
}

// Admin - Media
export async function adminUploadMedia(file) {
  const fd = new FormData();
  fd.append("file", file);
  const r = await fetch(`${API}/admin/media/upload`, { method: "POST", headers: adminHeaders(), body: fd });
  return r.json();
}

// Kitchen board
export async function kitchenOrders() {
  const r = await fetch(`${API}/kitchen/orders`);
  return r.json();
}

export async function kitchenAdvance(orderId, fromStatus, toStatus) {
  const r = await fetch(`${API}/kitchen/orders/${orderId}/advance`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ from_status: fromStatus, to_status: toStatus || undefined }),
  });
  return r.json();
}

export async function kitchenSetItem(itemId, status) {
  const r = await fetch(`${API}/kitchen/items/${itemId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  return r.json();
}

// Customer: status of the items they just ordered
export async function qrOrderStatus(orderId, tableToken, itemIds) {
  const url = new URL(`${API}/qr/orders/${orderId}`);
  url.searchParams.set("table_token", tableToken);
  if (itemIds?.length) url.searchParams.set("item_ids", itemIds.join(","));
  const r = await fetch(url);
  return r.json();
}

// Admin - Settings (PromptPay)
export async function adminGetSettings() {
  const r = await fetch(`${API}/admin/settings`, { headers: adminHeaders() });
  return r.json();
}

export async function adminPatchSettings(payload) {
  const r = await fetch(`${API}/admin/settings`, {
    method: "PATCH",
    headers: adminHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });
  return r.json();
}
