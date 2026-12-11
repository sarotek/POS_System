import React, { useEffect, useState } from "react";
import {
  adminCreateMenu,
  adminDeleteMenu,
  adminListMenu,
  adminPatchMenu,
  adminReportSummary,
  adminReportDetails,
  adminListTables,
  adminCreateTable,
  adminPatchTable,
  adminDeleteTable,
  adminGetAddons,
  adminPatchAddons,
  adminUploadMedia,
  adminAddonsList,
  adminAddonsCreate,
  adminAddonsPatch,
  adminAddonsDelete,
} from "../api.js";

export default function Admin() {
  const [menu, setMenu] = useState([]);
  const [msg, setMsg] = useState("");

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [station, setStation] = useState("KITCHEN");
  const [category, setCategory] = useState("FOOD");

  const [period, setPeriod] = useState("day");
  const [anchor, setAnchor] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [report, setReport] = useState(null);
  const [reportDetails, setReportDetails] = useState(null);

  const [tables, setTables] = useState([]);
  const [tableName, setTableName] = useState("");
  const [addons, setAddons] = useState({ special: 0, fried_egg: 0, omelette: 0, snack_special: 0 });
  const [adminTab, setAdminTab] = useState("menu");
  const [addonItems, setAddonItems] = useState([]);
  const [addonName, setAddonName] = useState("");
  const [addonPrice, setAddonPrice] = useState("");
  const [addonCategory, setAddonCategory] = useState("FOOD");

  useEffect(() => {
    refreshMenu();
    refreshReport();
    refreshTables();
    adminGetAddons().then(setAddons).catch(() => {});
    adminAddonsList().then(setAddonItems).catch(()=>{});
    // eslint-disable-next-line
  }, []);

  async function refreshMenu() {
    const m = await adminListMenu();
    setMenu(m);
  }

  async function refreshTables() {
    const t = await adminListTables();
    setTables(t);
  }

  async function refreshReport() {
    if (startDate && endDate) {
      const d = await adminReportDetails(undefined, undefined, startDate, endDate);
      setReportDetails(d);
      setReport({ start: d.start, end: d.end, period: 'range', food_total: d.totals?.FOOD ?? 0, drink_total: d.totals?.DRINK ?? 0, grand_total: d.totals?.GRAND ?? 0 });
    } else {
      const r = await adminReportSummary(period, anchor || null);
      setReport(r);
      const d = await adminReportDetails(period, anchor || null);
      setReportDetails(d);
    }
  }

  function downloadBlob(content, mime, filename) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function exportCsv() {
    if (!reportDetails) return;
    const rows = [];
    rows.push(["Category","Item","Qty","Amount"]);
    const pushCat = (catName, arr) => {
      (arr || []).forEach(it => rows.push([catName, it.name, String(it.qty), String(it.amount)]));
    };
    pushCat('FOOD', reportDetails.food);
    pushCat('DRINK', reportDetails.drink);
    pushCat('SNACK', reportDetails.snack);
    rows.push([]);
    const t = reportDetails.totals || {};
    rows.push(["TOTALS","FOOD", "", String(t.FOOD ?? 0)]);
    rows.push(["TOTALS","DRINK", "", String(t.DRINK ?? 0)]);
    rows.push(["TOTALS","SNACK", "", String(t.SNACK ?? 0)]);
    rows.push(["TOTALS","GRAND", "", String(t.GRAND ?? 0)]);

    const csv = rows.map(r => r.map(v => {
      const s = (v ?? "").toString();
      return (s.includes(',') || s.includes('"') || s.includes('\n')) ? '"' + s.replace(/"/g,'""') + '"' : s;
    }).join(',')).join('\n');
    const startStr = (report?.start || '').slice(0,10);
    const endStr = (report?.end || '').slice(0,10);
    const fname = `report_${startStr}_to_${endStr}.csv`;
    downloadBlob(csv, 'text/csv;charset=utf-8', fname);
  }

  function exportExcel() {
    if (!reportDetails) return;
    const esc = (s) => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const section = (title, arr=[]) => `
      <h3 style="margin:8px 0 4px 0;">${esc(title)}</h3>
      <table border="1" cellspacing="0" cellpadding="4">
        <tr style="background:#f4f4f4"><th align="left">Item</th><th align="right">Qty</th><th align="right">Amount</th></tr>
        ${arr.map(it => `<tr><td>${esc(it.name)}</td><td align="right">${esc(it.qty)}</td><td align="right">${esc(it.amount)}</td></tr>`).join('')}
      </table>`;
    const t = reportDetails.totals || {};
    const totals = `
      <h3 style="margin:8px 0 4px 0;">Totals</h3>
      <table border="1" cellspacing="0" cellpadding="4">
        <tr style="background:#f4f4f4"><th>Category</th><th align="right">Amount</th></tr>
        <tr><td>FOOD</td><td align="right">${esc(t.FOOD ?? 0)}</td></tr>
        <tr><td>DRINK</td><td align="right">${esc(t.DRINK ?? 0)}</td></tr>
        <tr><td>SNACK</td><td align="right">${esc(t.SNACK ?? 0)}</td></tr>
        <tr><td><b>GRAND</b></td><td align="right"><b>${esc(t.GRAND ?? 0)}</b></td></tr>
      </table>`;
    const title = `Report: ${esc((report?.start||'').slice(0,10))} to ${esc((report?.end||'').slice(0,10))}`;
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"></head><body>
      <h2>${title}</h2>
      ${totals}
      ${section('Food', reportDetails.food)}
      ${section('Drink', reportDetails.drink)}
      ${section('Snacks', reportDetails.snack)}
    </body></html>`;
    const fname = `report_${(report?.start||'').slice(0,10)}_to_${(report?.end||'').slice(0,10)}.xls`;
    downloadBlob(html, 'application/vnd.ms-excel', fname);
  }

  async function createItem() {
    setMsg("");
    const p = Number(price);
    if (!name.trim()) return setMsg("Enter name");
    if (Number.isNaN(p)) return setMsg("Enter valid price");
    const r = await adminCreateMenu({ name: name.trim(), price: p, station, active: 1 });
    if (r.ok) {
      setName("");
      setPrice("");
      await refreshMenu();
      setMsg("Created");
    } else setMsg(JSON.stringify(r));
  }

  async function toggleActive(item) {
    const r = await adminPatchMenu(item.id, { active: item.active ? 0 : 1 });
    if (r.ok) refreshMenu();
  }

  async function del(item) {
    if (!confirm(`Delete "${item.name}" ?`)) return;
    const r = await adminDeleteMenu(item.id);
    if (r.ok) refreshMenu();
  }

  const mediaSrc = (u) => {
    if (!u) return null;
    const base = import.meta.env.VITE_API_URL || 'http://localhost:8000';
    return u.startsWith('http') ? u : `${base}${u}`;
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Admin</h3>

      <div className="flex gap-2">
        <button onClick={()=>setAdminTab('menu')} className={`btn ${adminTab==='menu'?'btn-primary':'btn-secondary'}`}>Menu</button>
        <button onClick={()=>setAdminTab('tables')} className={`btn ${adminTab==='tables'?'btn-primary':'btn-secondary'}`}>Tables</button>
        <button onClick={()=>setAdminTab('reports')} className={`btn ${adminTab==='reports'?'btn-primary':'btn-secondary'}`}>Reports</button>
        <button onClick={()=>setAdminTab('addons')} className={`btn ${adminTab==='addons'?'btn-primary':'btn-secondary'}`}>Add-ons</button>
      </div>

      {adminTab === 'menu' && (
        <div className="card">
          <div className="card-header">Manage Menu (Add/Toggle/Delete)</div>
          <div className="card-body space-y-3">
            <div className="flex flex-wrap gap-2">
              <input className="input" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
              <input className="input w-28" placeholder="Price" value={price} onChange={(e) => setPrice(e.target.value)} />
              <select className="select" value={station} onChange={(e) => setStation(e.target.value)}>
                <option value="KITCHEN">Kitchen (KITCHEN)</option>
                <option value="BAR">Beverage (BAR)</option>
              </select>
              <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="FOOD">Food</option>
                <option value="DRINK">Drink</option>
                <option value="SNACK">Snacks</option>
              </select>
              <button className="btn btn-primary" onClick={async () => {
                setMsg("");
                const p = Number(price);
                if (!name.trim()) return setMsg("Enter name");
                if (Number.isNaN(p)) return setMsg("Enter valid price");
                const r = await adminCreateMenu({ name: name.trim(), price: p, station, category, active: 1 });
                if (r.ok) {
                  setName("");
                  setPrice("");
                  setCategory("FOOD");
                  await refreshMenu();
                  setMsg("Created");
                } else setMsg(JSON.stringify(r));
              }}>Add</button>
            </div>

            <div className="card-body">
              <table className="table w-full">
                <thead>
                  <tr className="bg-gray-50">
                    <th>Image</th>
                    <th align="left">Name</th>
                    <th>Station</th>
                    <th>Category</th>
                    <th align="right">Price</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {menu.map((m) => (
                    <tr key={m.id} className={`border-b border-gray-100 ${m.active? 'opacity-100':'opacity-60'}`}>
                      <td>
                        {m.image_url ? (
                          <img src={mediaSrc(m.image_url)} alt="thumb" className="w-14 h-14 object-cover rounded-md" />
                        ) : (
                          <div className="w-14 h-14 bg-gray-100 rounded-md" />
                        )}
                        <div className="mt-1">
                          <input className="text-sm" type="file" accept="image/*" onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const up = await adminUploadMedia(f);
                            if (up.ok) {
                              const r = await adminPatchMenu(m.id, { image_path: up.path });
                              if (r.ok) refreshMenu();
                            } else setMsg(JSON.stringify(up));
                          }} />
                          {m.image_url && (
                            <button className="btn btn-secondary mt-1" onClick={async () => { const r = await adminPatchMenu(m.id, { image_path: "" }); if (r.ok) refreshMenu(); }}>Remove</button>
                          )}
                        </div>
                      </td>
                      <td>{m.name}</td>
                      <td align="center">{m.station}</td>
                      <td align="center">
                        <select className="select"
                          value={m.category || (m.station === 'KITCHEN' ? 'FOOD' : 'DRINK')}
                          onChange={(e) => setMenu((prev) => prev.map(x => x.id === m.id ? { ...x, category: e.target.value } : x))}
                        >
                          <option value="FOOD">Food</option>
                          <option value="DRINK">Drink</option>
                          <option value="SNACK">Snacks</option>
                        </select>
                        <button className="btn btn-secondary ml-2"
                          onClick={async () => {
                            const r = await adminPatchMenu(m.id, { category: m.category || (m.station === 'KITCHEN' ? 'FOOD' : 'DRINK') });
                            if (r.ok) refreshMenu();
                          }}
                        >Save Cat</button>
                      </td>
                      <td align="right">{m.price}</td>
                      <td align="center">
                        <button className="btn btn-secondary" onClick={() => toggleActive(m)}>
                          {m.active ? "Active" : "Inactive"}
                        </button>
                      </td>
                      <td align="right">
                        <button className="btn btn-danger" onClick={() => del(m)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {adminTab === 'tables' && (
        <div className="card">
          <div className="card-header">Manage Tables (Add/Edit/Delete)</div>
          <div className="card-body">
            <div className="flex gap-2 mb-3">
              <input className="input" placeholder="Table name" value={tableName} onChange={(e) => setTableName(e.target.value)} />
              <button className="btn btn-primary"
                onClick={async () => {
                  setMsg("");
                  const name = tableName.trim();
                  if (!name) return setMsg("Enter table name");
                  const r = await adminCreateTable(name);
                  if (r.ok) {
                    setTableName("");
                    refreshTables();
                  } else setMsg(JSON.stringify(r));
                }}
              >Add</button>
            </div>

            <table className="table w-full">
              <thead>
                <tr className="bg-gray-50">
                  <th align="left">Name</th>
                  <th>Open Order</th>
                  <th align="left">Token</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {tables.map((t) => (
                  <tr key={t.id} className="border-b border-gray-100">
                    <td>
                      <input className="input"
                        value={t.name}
                        onChange={(e) => setTables((prev) => prev.map(x => x.id === t.id ? { ...x, name: e.target.value } : x))}
                      />
                    </td>
                    <td align="center">{t.open_order_id ? `#${t.open_order_id}` : "-"}</td>
                    <td className="max-w-xs break-words">
                      <code>{t.token}</code>
                    </td>
                    <td align="right" className="whitespace-nowrap space-x-2">
                      <button className="btn btn-secondary"
                        onClick={async () => {
                          const r = await adminPatchTable(t.id, { name: t.name });
                          if (r.ok) refreshTables();
                        }}
                      >Save</button>
                      <button className="btn btn-secondary"
                        onClick={async () => {
                          const r = await adminPatchTable(t.id, { regen_token: true });
                          if (r.ok) refreshTables();
                        }}
                      >Regen Token</button>
                      <button className="btn btn-danger"
                        onClick={async () => {
                          if (!confirm(`Delete table "${t.name}" ?`)) return;
                          const r = await adminDeleteTable(t.id);
                          if (r.ok) refreshTables(); else alert(JSON.stringify(r));
                        }}
                      >Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {adminTab === 'reports' && (
        <div className="card">
          <div className="card-header">Revenue Summary (Food/Drink/Snacks)</div>
          <div className="card-body">
            <div className="grid md:grid-cols-2 gap-3 items-center mb-3">
              <div className="flex items-center gap-2">
                <select value={period} onChange={(e) => setPeriod(e.target.value)}>
                  <option value="day">Day</option>
                  <option value="week">Week</option>
                  <option value="month">Month</option>
                </select>
                <input
                  placeholder="anchor YYYY-MM-DD (optional)"
                  value={anchor}
                  onChange={(e) => setAnchor(e.target.value)}
                  className="input w-52"
                />
              </div>
              <div className="flex items-center gap-2 justify-end">
                <label>Start: <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></label>
                <label>End: <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} /></label>
                <button onClick={refreshReport}>Refresh</button>
                {reportDetails && (
                  <>
                    <button onClick={exportCsv}>Export CSV</button>
                    <button onClick={exportExcel}>Export Excel</button>
                  </>
                )}
              </div>
            </div>

            {report && reportDetails ? (
              <div>
                <div>From: <code>{report.start}</code> to <code>{report.end}</code></div>
                <div className="mt-2">
                  <b>Totals</b>: Food {reportDetails.totals.FOOD} / Drink {reportDetails.totals.DRINK} / Snacks {reportDetails.totals.SNACK} → Grand {reportDetails.totals.GRAND}
                </div>
                <hr />

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <h4>Food</h4>
                    <table className="table w-full">
                      <thead>
                        <tr className="bg-gray-50">
                          <th align="left">Item</th>
                          <th align="right">Qty</th>
                          <th align="right">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(reportDetails.food || []).map((it, idx) => (
                          <tr key={`f-${idx}`} className="border-b border-gray-100">
                            <td>{it.name}</td>
                            <td align="right">{it.qty}</td>
                            <td align="right">{it.amount}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div>
                    <h4>Drink</h4>
                    <table className="table w-full">
                      <thead>
                        <tr className="bg-gray-50">
                          <th align="left">Item</th>
                          <th align="right">Qty</th>
                          <th align="right">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(reportDetails.drink || []).map((it, idx) => (
                          <tr key={`d-${idx}`} className="border-b border-gray-100">
                            <td>{it.name}</td>
                            <td align="right">{it.qty}</td>
                            <td align="right">{it.amount}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="mt-4">
                  <h4>Snacks</h4>
                  <table className="table w-full">
                    <thead>
                      <tr className="bg-gray-50">
                        <th align="left">Item</th>
                        <th align="right">Qty</th>
                        <th align="right">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(reportDetails.snack || []).map((it, idx) => (
                        <tr key={`s-${idx}`} className="border-b border-gray-100">
                          <td>{it.name}</td>
                          <td align="right">{it.qty}</td>
                          <td align="right">{it.amount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div>Loading report…</div>
            )}
          </div>
        </div>
      )}

      {adminTab === 'addons' && (
        <div className="card">
          <div className="card-header">Add-ons (Dynamic items per category)</div>
          <div className="card-body space-y-3">
            <div className="flex flex-wrap items-end gap-2">
              <div className="flex flex-col">
                <label className="text-xs text-gray-600">Name</label>
                <input className="input" value={addonName} onChange={(e)=>setAddonName(e.target.value)} placeholder="e.g. Extra Spicy" />
              </div>
              <div className="flex flex-col">
                <label className="text-xs text-gray-600">Price</label>
                <input className="input w-28" value={addonPrice} onChange={(e)=>setAddonPrice(e.target.value)} placeholder="0" />
              </div>
              <div className="flex flex-col">
                <label className="text-xs text-gray-600">Category</label>
                <select className="select" value={addonCategory} onChange={(e)=>setAddonCategory(e.target.value)}>
                  <option value="FOOD">Food</option>
                  <option value="DRINK">Drink</option>
                  <option value="SNACK">Snacks</option>
                </select>
              </div>
              <button className="btn btn-primary" onClick={async ()=>{
                setMsg("");
                const p = Number(addonPrice);
                if (!addonName.trim()) return setMsg("Enter add-on name");
                if (Number.isNaN(p)) return setMsg("Enter valid price");
                const r = await adminAddonsCreate({ name: addonName.trim(), price: p, category: addonCategory, active: 1 });
                if (r.ok) {
                  setAddonName(""); setAddonPrice(""); setAddonCategory("FOOD");
                  const list = await adminAddonsList(); setAddonItems(list);
                } else setMsg(JSON.stringify(r));
              }}>Add</button>
            </div>

            <table className="table w-full">
              <thead>
                <tr className="bg-gray-50"><th align="left">Name</th><th>Category</th><th align="right">Price</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {addonItems.map(a => (
                  <tr key={a.id} className="border-b border-gray-100">
                    <td>
                      <input className="input" value={a.name} onChange={(e)=>setAddonItems(prev=>prev.map(x=>x.id===a.id?{...x,name:e.target.value}:x))} />
                    </td>
                    <td align="center">
                      <select className="select" value={a.category} onChange={(e)=>setAddonItems(prev=>prev.map(x=>x.id===a.id?{...x,category:e.target.value}:x))}>
                        <option value="FOOD">Food</option>
                        <option value="DRINK">Drink</option>
                        <option value="SNACK">Snacks</option>
                      </select>
                    </td>
                    <td align="right">
                      <input className="input w-24 text-right" value={a.price} onChange={(e)=>setAddonItems(prev=>prev.map(x=>x.id===a.id?{...x,price:e.target.value}:x))} />
                    </td>
                    <td align="center">
                      <button className="btn btn-secondary" onClick={async ()=>{ const r = await adminAddonsPatch(a.id, { active: a.active?0:1 }); if (r.ok) { const list=await adminAddonsList(); setAddonItems(list);} }}>
                        {a.active? 'Active':'Inactive'}
                      </button>
                    </td>
                    <td align="right" className="space-x-2">
                      <button className="btn btn-secondary" onClick={async ()=>{
                        const p = Number(a.price);
                        const r = await adminAddonsPatch(a.id, { name: a.name, price: p, category: a.category });
                        if (r.ok) { const list = await adminAddonsList(); setAddonItems(list); setMsg('Saved'); }
                      }}>Save</button>
                      <button className="btn btn-danger" onClick={async ()=>{ if (!confirm(`Delete add-on "${a.name}"?`)) return; const r = await adminAddonsDelete(a.id); if (r.ok) { const list=await adminAddonsList(); setAddonItems(list);} }}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="text-gray-700">{msg}</div>
    </div>
  );
}
