import React, { useEffect, useMemo, useState } from "react";
import { createQrOrder, getMenu, getTablesPublic, getAddons } from "../api.js";

export default function QrOrder() {
  const [menu, setMenu] = useState([]);
  const [tableToken, setTableToken] = useState("");
  const [tables, setTables] = useState([]);
  const [selectedTableId, setSelectedTableId] = useState("");
  const [tab, setTab] = useState("FOOD"); // FOOD | DRINK | SNACK
  const [cart, setCart] = useState([]);
  const [msg, setMsg] = useState("");
  const [addonsByCat, setAddonsByCat] = useState({ FOOD: [], DRINK: [], SNACK: [] });
  const [addonIndex, setAddonIndex] = useState({});

  useEffect(() => {
    getMenu().then(setMenu).catch((e) => setMsg(String(e)));
    getTablesPublic().then(setTables).catch(() => {});
    Promise.all([
      getAddons('FOOD'),
      getAddons('DRINK'),
      getAddons('SNACK')
    ]).then(([food, drink, snack]) => {
      setAddonsByCat({ FOOD: food, DRINK: drink, SNACK: snack });
      const idx = {};
      [...food, ...drink, ...snack].forEach(a => { idx[a.id] = a; });
      setAddonIndex(idx);
    }).catch(() => {});
  }, []);

  const lineUnit = (x) => {
    const ids = x.addonIds || [];
    const extra = ids.reduce((s, id) => s + ((addonIndex[id]?.price) || 0), 0);
    return x.basePrice + extra;
  };
  const total = useMemo(
    () => cart.reduce((s, x) => s + x.qty * lineUnit(x), 0),
    [cart, addonIndex]
  );

  function add(item) {
    setCart((c) => {
      const found = c.find((x) => x.id === item.id);
      if (found) return c.map((x) => (x.id === item.id ? { ...x, qty: x.qty + 1 } : x));
      return [...c, { id: item.id, name: item.name, basePrice: item.price, category: item.category, qty: 1, addonIds: [] }];
    });
  }

  function removeItem(id) {
    setCart((c) => c.filter((x) => x.id !== id));
  }

  async function submit() {
    setMsg("");
    if (!tableToken) return setMsg("Please select a table or enter token");
    if (cart.length === 0) return setMsg("Cart is empty");

    const items = cart.map((x) => {
      return ({ menu_item_id: x.id, qty: x.qty, addon_ids: x.addonIds || [] });
    });
    const r = await createQrOrder(tableToken, items);
    if (r.ok) {
      setMsg(`Order #${r.order_id} created`);
      setCart([]);
    } else {
      setMsg(JSON.stringify(r));
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">QR Order</h3>
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-600">Table:</label>
          <select className="select" value={selectedTableId} onChange={(e)=>{ const id=e.target.value; setSelectedTableId(id); const t=tables.find(x=>String(x.id)===id); setTableToken(t? t.token:""); }}>
            <option value="">-- Select table --</option>
            {tables.map(t=>(<option key={t.id} value={t.id}>{t.name}</option>))}
          </select>
          <span className="text-sm text-gray-500">or token</span>
          <input className="input w-64" value={tableToken} onChange={(e)=>setTableToken(e.target.value)} />
        </div>
      </div>

      <div className="flex gap-2">
        <button className={`btn ${tab==='FOOD'?'btn-primary':'btn-secondary'}`} onClick={()=>setTab('FOOD')}>Food</button>
        <button className={`btn ${tab==='DRINK'?'btn-primary':'btn-secondary'}`} onClick={()=>setTab('DRINK')}>Drink</button>
        <button className={`btn ${tab==='SNACK'?'btn-primary':'btn-secondary'}`} onClick={()=>setTab('SNACK')}>Snacks</button>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="card">
          <div className="card-header">Menu</div>
          <div className="card-body space-y-2">
          {menu
            .map((m) => ({ ...m, category: m.category || (m.station === 'KITCHEN' ? 'FOOD' : 'DRINK') }))
            .filter((m) => m.category === tab)
            .map((m) => (
            <div key={m.id} className="flex items-center gap-3 border-b border-gray-100 pb-2">
              <div className="w-16 h-16 bg-gray-100 rounded-md overflow-hidden flex-shrink-0">
                {m.image_url ? (()=>{ const base=import.meta.env.VITE_API_URL||'http://localhost:8000'; const src=m.image_url.startsWith('http')? m.image_url:`${base}${m.image_url}`; return (<img src={src} alt="" className="w-full h-full object-cover"/>); })() : null}
              </div>
              <div className="flex-1">
                <div className="font-medium">{m.name} <span className="text-xs text-gray-500">({m.station})</span></div>
                <div className="text-sm text-gray-600">{m.price} THB</div>
              </div>
              <button className="btn btn-primary" onClick={()=>add(m)}>Add</button>
            </div>
          ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">Cart</div>
          <div className="card-body">
          {cart.map((c) => (
            <div key={c.id} className="border-b border-gray-100 py-2">
              <div className="flex items-center justify-between">
                <div className="font-medium">{c.name}</div>
                <div className="flex items-center">
                  <button className="btn btn-secondary" onClick={()=>setCart(p=>p.map(x=>x.id===c.id?{...x,qty:Math.max(1,x.qty-1)}:x))}>-</button>
                  <span className="mx-2 w-8 text-center">{c.qty}</span>
                  <button className="btn btn-secondary" onClick={()=>setCart(p=>p.map(x=>x.id===c.id?{...x,qty:x.qty+1}:x))}>+</button>
                  <button className="btn btn-danger ml-2" onClick={()=>removeItem(c.id)}>Remove</button>
                </div>
              </div>
              <div className="mt-2 text-sm">
                {(addonsByCat[c.category] || []).length === 0 ? (
                  <div className="text-gray-500">No add-ons</div>
                ) : (
                  <div className="flex flex-wrap gap-3 items-center">
                    {(addonsByCat[c.category] || []).map(a => (
                      <label key={a.id} className="flex items-center gap-2">
                        <input type="checkbox" checked={(c.addonIds||[]).includes(a.id)} onChange={(e)=>{
                          setCart(p=>p.map(x=>{
                            if (x.id!==c.id) return x;
                            const set = new Set(x.addonIds||[]);
                            if (e.target.checked) set.add(a.id); else set.delete(a.id);
                            return { ...x, addonIds: Array.from(set) };
                          }));
                        }} /> {a.name} (+{a.price})
                      </label>
                    ))}
                    <span className="ml-auto">Unit: {lineUnit(c)} THB</span>
                  </div>
                )}
              </div>
            </div>
          ))}
          <div className="mt-3 font-semibold">Total: {total} THB</div>
          <div className="mt-3 flex gap-2">
            <button className="btn btn-secondary" onClick={()=>setCart([])} disabled={cart.length===0}>Clear cart</button>
            <button className="btn btn-primary" onClick={submit} disabled={cart.length===0}>Submit</button>
          </div>
          <div className="mt-3 text-gray-700">{msg}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
