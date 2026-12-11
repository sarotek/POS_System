import React, { useEffect, useState } from "react";
import { getMenu, getOrder, listPosTables, pay, posAddItem, posDeleteItem } from "../api.js";

export default function Pos() {
  const [tables, setTables] = useState([]);
  const [menu, setMenu] = useState([]);
  const [selectedTable, setSelectedTable] = useState(null);
  const [order, setOrder] = useState(null);
  const [payAmount, setPayAmount] = useState("");
  const [msg, setMsg] = useState("");

  async function refresh() {
    const t = await listPosTables();
    setTables(t);
    if (selectedTable?.open_order_id) {
      const o = await getOrder(selectedTable.open_order_id);
      setOrder(o);
    }
  }

  useEffect(() => {
    getMenu().then(setMenu).catch(() => {});
    refresh();
    const id = setInterval(refresh, 2000);
    return () => clearInterval(id);
    // eslint-disable-next-line
  }, []);

  async function selectTable(t) {
    setSelectedTable(t);
    setMsg("");
    if (t.open_order_id) {
      const o = await getOrder(t.open_order_id);
      setOrder(o);
    } else {
      setOrder(null);
    }
  }

  async function addQuick(menuItemId) {
    if (!selectedTable) return setMsg("Select a table first");
    const r = await posAddItem(selectedTable.id, menuItemId, 1, "");
    if (r.ok) {
      const o = await getOrder(r.order_id);
      setOrder(o);
      setMsg("Item added");
      refresh();
    } else setMsg(JSON.stringify(r));
  }

  async function doPay() {
    if (!order) return;
    const amt = Number(payAmount);
    const r = await pay(order.id, "CASH", amt);
    if (r.ok) {
      setMsg(`Change: ${r.change} THB`);
      setOrder(null);
      setSelectedTable(null);
      setPayAmount("");
      refresh();
    } else {
      setMsg(JSON.stringify(r));
    }
  }

  async function removeItem(it) {
    if (!order || order.status !== 'OPEN') return;
    const r = await posDeleteItem(order.id, it.id);
    if (r.ok) {
      const o = await getOrder(order.id);
      setOrder(o);
      setMsg("Item removed");
      refresh();
    } else {
      setMsg(JSON.stringify(r));
    }
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">POS</h3>

      <div className="grid grid-cols-1 md:grid-cols-[320px_1fr] gap-4">
        <div className="card">
          <div className="card-header">Tables</div>
          <div className="card-body space-y-2">
            {tables.map(t => (
              <button key={t.id} onClick={()=>selectTable(t)} className={`w-full text-left px-3 py-2 rounded-md border ${t.has_open_order? 'bg-amber-50 border-amber-200':'bg-white border-gray-200 hover:bg-gray-50'}`}>
                <div className="flex items-center justify-between">
                  <span>{t.name}</span>
                  {t.has_open_order && <span className="badge badge-open">OPEN #{t.open_order_id}</span>}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="card">
            <div className="card-header">Selected</div>
            <div className="card-body">
              {!selectedTable ? (
                <div className="text-gray-600">Select a table</div>
              ) : (
                <>
                  <div className="font-semibold">{selectedTable.name}</div>
                  {!order ? (
                    <div className="text-gray-600">No open order (add items below)</div>
                  ) : (
                    <div className="mt-2">
                      <div className="text-sm text-gray-600">Order #{order.id} / {order.status}</div>
                      <table className="table w-full mt-2">
                        <thead>
                          <tr className="bg-gray-50">
                            <th>Item</th><th className="text-center">Qty</th><th className="text-right">Total</th><th></th>
                          </tr>
                        </thead>
                        <tbody>
                          {order.items.map(it => (
                            <tr key={it.id} className="border-b border-gray-100">
                              <td>{it.name} <span className="text-xs text-gray-500">({it.station})</span></td>
                              <td className="text-center">{it.qty}</td>
                              <td className="text-right">{it.line_total}</td>
                              <td className="text-right">{order.status==='OPEN' && (<button className="btn btn-danger" onClick={()=>removeItem(it)}>Remove</button>)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      <div className="mt-2 text-sm">
                        Subtotal: {order.subtotal} <br/>
                        Service charge: {order.service_charge} <br/>
                        VAT: {order.vat} <br/>
                        <span className="font-semibold">Total: {order.total}</span>
                      </div>

                      <div className="mt-3 flex items-center gap-2">
                        <input className="input" placeholder="Amount received" value={payAmount} onChange={(e)=>setPayAmount(e.target.value)} />
                        <button className="btn btn-primary" onClick={doPay}>Pay (Cash)</button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">Add item (Quick)</div>
            <div className="card-body">
              <div className="flex flex-wrap gap-2">
                {menu.map(m => (
                  <button key={m.id} className="btn btn-secondary" onClick={()=>addQuick(m.id)}>
                    {m.name} ({m.station})
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="text-gray-700">{msg}</div>
        </div>
      </div>
    </div>
  );
}
