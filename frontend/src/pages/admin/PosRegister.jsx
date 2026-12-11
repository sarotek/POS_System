import React, { useEffect, useMemo, useRef, useState } from "react";
import { adminGetSettings, getAddons, getMenu, getOrder, listPosTables, pay, posAddItem, posDeleteItem } from "../../api.js";
import { CATEGORIES, FoodImage, Icon, Modal, QrCode, StatusPill, THB, Topbar, catOf, cls, errText } from "../../ui.jsx";
import { formatPromptPayId, isValidPromptPayId, promptPayPayload } from "../../promptpay.js";

function AddonPicker({ item, addons, onClose, onConfirm }) {
  const [picked, setPicked] = useState([]);
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const unit = item.price + picked.reduce((s, id) => s + (addons.find((a) => a.id === id)?.price || 0), 0);
  return (
    <Modal subtitle="add to ticket" title={item.name} onClose={onClose} maxWidth="max-w-lg"
      footer={<>
        <div className="flex items-center rounded-full p-0.5" style={{ background: "var(--paper)", border: "1px solid var(--line)" }}>
          <button onClick={() => setQty(Math.max(1, qty - 1))} className="w-8 h-8 rounded-full flex items-center justify-center"><Icon name="minus" size={14} /></button>
          <span className="w-8 text-center font-mono">{qty}</span>
          <button onClick={() => setQty(qty + 1)} className="w-8 h-8 rounded-full flex items-center justify-center text-white" style={{ background: "var(--caramel)" }}><Icon name="plus" size={14} /></button>
        </div>
        <button onClick={() => onConfirm({ qty, addonIds: picked, note })} className="brand-bg text-white rounded-xl px-4 py-2 text-sm flex items-center gap-2">
          <Icon name="plus" size={14} />เพิ่ม · {THB(unit * qty)}
        </button>
      </>}>
      <div className="text-[11px] font-mono uppercase tracking-widest ink-soft mb-2">Add-on · เลือกได้หลายรายการ</div>
      <div className="grid grid-cols-2 gap-2">
        {addons.map((a) => {
          const on = picked.includes(a.id);
          return (
            <button key={a.id} onClick={() => setPicked((p) => (on ? p.filter((x) => x !== a.id) : [...p, a.id]))}
              className={cls("rounded-xl px-3 py-2.5 text-left text-sm flex items-center justify-between gap-2", on ? "btn-ink" : "chip")}>
              <span>{a.name}</span><span className="text-[11px] font-mono">{a.price > 0 ? "+" + THB(a.price) : ""}</span>
            </button>
          );
        })}
      </div>
      <div className="text-[11px] font-mono uppercase tracking-widest ink-soft mt-4 mb-2">โน้ต</div>
      <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="เช่น ไม่ใส่ผัก" className="form-input" />
    </Modal>
  );
}

// Full-screen PromptPay QR to turn toward the customer.
function PromptPayModal({ pp, amount, label, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center fade-in" style={{ background: "rgba(26,20,14,.6)" }} onMouseDown={onClose}>
      <div className="rounded-3xl p-8 text-center slide-up" style={{ background: "#fff", color: "#251A12" }} onMouseDown={(e) => e.stopPropagation()}>
        <div className="inline-flex items-center gap-2 rounded-lg px-3 py-1 text-white text-sm font-medium" style={{ background: "#0E3B6B" }}>PromptPay · พร้อมเพย์</div>
        <div className="text-sm mt-3" style={{ color: "#6B5240" }}>{label}</div>
        <div className="font-display text-5xl mt-1">{THB(amount)}</div>
        <div className="flex justify-center mt-4"><QrCode value={promptPayPayload(pp.promptpay_id, amount)} size={340} /></div>
        <div className="mt-3 text-base">{pp.promptpay_name || "StreamHome 888"}</div>
        <div className="font-mono text-xs" style={{ color: "#6B5240" }}>{formatPromptPayId(pp.promptpay_id)}</div>
        <div className="text-xs mt-2" style={{ color: "#6B5240" }}>สแกนด้วยแอปธนาคารใดก็ได้ ยอดเงินจะขึ้นให้อัตโนมัติ</div>
        <button onClick={onClose} className="btn-ink rounded-xl px-5 py-2.5 text-sm mt-5 inline-flex items-center gap-2"><Icon name="x" size={14} />ปิด</button>
      </div>
    </div>
  );
}

function SlipModal({ slip, onClose }) {
  const ts = new Date().toLocaleString("th-TH");
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center fade-in" style={{ background: "rgba(26,20,14,.5)" }}>
      <div className="flex gap-5 slide-up">
        <div className="print-area receipt w-[320px] rounded-xl shadow-2xl p-6 font-mono text-[12px] leading-snug">
          <div className="text-center">
            <div className="font-display text-2xl">StreamHome 888</div>
            <div>ใบเสร็จรับเงิน · Receipt</div>
          </div>
          <div className="border-t border-dashed border-black/40 my-3" />
          <div className="flex justify-between"><span>โต๊ะ {slip.order.table}</span><span>{ts}</span></div>
          <div className="flex justify-between"><span>Order #{slip.order.id}</span><span>{slip.method === "CASH" ? "เงินสด" : "พร้อมเพย์"}</span></div>
          <div className="border-t border-dashed border-black/40 my-3" />
          {slip.order.items.map((it) => (
            <div key={it.id} className="mb-1.5">
              <div className="flex justify-between gap-2"><span>{it.name} ×{it.qty}</span><span>{THB(it.line_total)}</span></div>
              {it.note && <div className="text-[10px] pl-3">{it.note}</div>}
            </div>
          ))}
          <div className="border-t border-dashed border-black/40 my-3" />
          <div className="flex justify-between"><span>Subtotal</span><span>{THB(slip.res.subtotal)}</span></div>
          {slip.res.service_charge > 0 && <div className="flex justify-between"><span>Service</span><span>{THB(slip.res.service_charge)}</span></div>}
          {slip.res.vat > 0 && <div className="flex justify-between"><span>VAT</span><span>{THB(slip.res.vat)}</span></div>}
          <div className="flex justify-between text-base mt-1"><span className="font-bold">ยอดรวม</span><span className="font-bold">{THB(slip.res.total)}</span></div>
          <div className="flex justify-between"><span>รับเงิน</span><span>{THB(slip.amount)}</span></div>
          <div className="flex justify-between"><span>เงินทอน</span><span>{THB(slip.res.change)}</span></div>
          <div className="text-center mt-5 text-[11px]">ขอบคุณที่ใช้บริการ ☕</div>
        </div>
        <div className="flex flex-col gap-2 self-end">
          <button onClick={() => window.print()} className="brand-bg text-white rounded-xl px-4 py-2.5 text-sm flex items-center gap-2 whitespace-nowrap"><Icon name="print" size={16} />พิมพ์</button>
          <button onClick={onClose} className="btn-ink rounded-xl px-4 py-2.5 text-sm flex items-center gap-2"><Icon name="x" size={16} />ปิด</button>
        </div>
      </div>
    </div>
  );
}

export default function PosRegister({ notify, go }) {
  const [tables, setTables] = useState([]);
  const [tableId, setTableId] = useState(() => Number(localStorage.getItem("sh_pos_table")) || null);
  const [order, setOrder] = useState(null);
  const [menu, setMenu] = useState([]);
  const [addonsByCat, setAddonsByCat] = useState({ FOOD: [], DRINK: [], SNACK: [] });
  const [tab, setTab] = useState("FOOD");
  const [q, setQ] = useState("");
  const [picking, setPicking] = useState(null);
  const [method, setMethod] = useState("CASH");
  const [amount, setAmount] = useState("");
  const [slip, setSlip] = useState(null);
  const [pp, setPp] = useState(null);        // PromptPay settings
  const [qrAmount, setQrAmount] = useState(null); // null = follow the bill total
  const [bigQr, setBigQr] = useState(false);
  const [busy, setBusy] = useState(false);
  const tableRef = useRef(tableId);
  tableRef.current = tableId;

  const table = tables.find((t) => t.id === tableId) || null;

  async function refresh() {
    const t = await listPosTables().catch(() => null);
    if (!Array.isArray(t)) return;
    setTables(t);
    const cur = t.find((x) => x.id === tableRef.current);
    if (cur?.open_order_id) setOrder(await getOrder(cur.open_order_id).catch(() => null));
    else setOrder(null);
  }

  useEffect(() => {
    getMenu().then((m) => setMenu(Array.isArray(m) ? m : [])).catch(() => {});
    Promise.all(["FOOD", "DRINK", "SNACK"].map((c) => getAddons(c))).then(([food, drink, snack]) =>
      setAddonsByCat({ FOOD: food || [], DRINK: drink || [], SNACK: snack || [] })).catch(() => {});
    adminGetSettings().then((s) => setPp(s && !s.detail ? s : null)).catch(() => {});
    refresh();
    const id = setInterval(refresh, 3000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => { localStorage.setItem("sh_pos_table", tableId || ""); setAmount(""); setQrAmount(null); refresh(); }, [tableId]);

  const items = useMemo(() => menu.filter((m) =>
    (q.trim() ? m.name.toLowerCase().includes(q.trim().toLowerCase()) : catOf(m) === tab)), [menu, tab, q]);

  async function addItem(m, opts = { qty: 1, addonIds: [], note: "" }) {
    if (!tableId) { notify("เลือกโต๊ะก่อน", true); return; }
    const r = await posAddItem(tableId, m.id, opts.qty, opts.note, opts.addonIds);
    if (r.ok) {
      setOrder(await getOrder(r.order_id));
      notify(`เพิ่ม ${m.name}`);
      refresh();
    } else notify(errText(r), true);
  }

  function onMenuClick(m) {
    const addons = addonsByCat[catOf(m)] || [];
    if (addons.length) setPicking(m);
    else addItem(m);
  }

  async function removeItem(it) {
    if (!order || order.status !== "OPEN") return;
    const r = await posDeleteItem(order.id, it.id);
    if (r.ok) { setOrder(await getOrder(order.id)); refresh(); }
    else notify(errText(r), true);
  }

  async function doPay() {
    if (!order) return;
    const amt = method === "CASH" ? Number(amount || 0) : order.total;
    if (method === "CASH" && amt < order.total) { notify(`รับเงินไม่พอ (ยอด ${THB(order.total)})`, true); return; }
    setBusy(true);
    const r = await pay(order.id, method, amt);
    setBusy(false);
    if (r.ok) {
      setSlip({ order, res: r, method, amount: amt });
      setAmount("");
      setQrAmount(null);
      setBigQr(false);
      setOrder(null);
      refresh();
    } else notify(errText(r), true);
  }

  const ppReady = !!pp && isValidPromptPayId(pp.promptpay_id);
  const scanAmount = qrAmount !== null ? Number(qrAmount || 0) : Number(order?.total || 0);

  const change = order && method === "CASH" && amount !== "" ? Number(amount) - order.total : null;

  return (
    <>
      <Topbar title="POS หน้าร้าน" subtitle="register · in-store">
        <div className="flex items-center gap-2">
          <span className="text-sm ink-soft">โต๊ะ</span>
          <select value={tableId || ""} onChange={(e) => setTableId(Number(e.target.value) || null)}
            className="rounded-xl px-3 py-2 text-sm" style={{ background: "var(--paper-2)", border: "1px solid var(--line)" }}>
            <option value="">— เลือกโต๊ะ —</option>
            {tables.map((t) => <option key={t.id} value={t.id}>{t.name}{t.has_open_order ? ` · เปิด #${t.open_order_id}` : ""}</option>)}
          </select>
        </div>
      </Topbar>

      <div className="flex-1 grid grid-cols-[1fr_380px] overflow-hidden min-h-0">
        <div className="flex flex-col overflow-hidden min-h-0">
          {/* table strip */}
          <div className="px-8 py-3 flex items-center gap-2 border-b line overflow-x-auto no-scrollbar" style={{ background: "var(--paper)" }}>
            {tables.map((t) => (
              <button key={t.id} onClick={() => setTableId(t.id)}
                className={cls("shrink-0 px-3 py-1.5 rounded-xl text-sm flex items-center gap-2 border", t.id === tableId ? "btn-ink" : "chip")}>
                <span className="inline-block w-2 h-2 rounded-full" style={{ background: t.has_open_order ? "#C9603A" : "#6B8E5A" }} />{t.name}
              </button>
            ))}
          </div>
          <div className="px-8 py-3 flex items-center gap-2 border-b line">
            {CATEGORIES.map((c) => (
              <button key={c.id} onClick={() => { setTab(c.id); setQ(""); }} className={cls("px-3 py-1.5 rounded-full text-sm flex items-center gap-1.5", tab === c.id && !q ? "chip-active" : "chip")}>
                <Icon name={c.icon} size={14} />{c.th}
              </button>
            ))}
            <div className="ml-auto flex items-center gap-2 rounded-full px-3 py-1.5" style={{ background: "var(--paper-2)", border: "1px solid var(--line)" }}>
              <Icon name="search" size={14} className="ink-soft" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาเมนู" className="bg-transparent outline-none text-sm w-44" />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto scrollbar-thin p-6" style={{ background: "var(--cream)" }}>
            <div className="grid grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-3">
              {items.map((m) => (
                <button key={m.id} onClick={() => onMenuClick(m)} className="rounded-2xl overflow-hidden text-left surface border line hover:border-[var(--caramel)] hover:-translate-y-0.5 transition-all">
                  <FoodImage item={m} className="h-28 w-full" />
                  <div className="p-3">
                    <div className="text-sm font-medium ink line-clamp-1">{m.name}</div>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="font-mono text-sm ink">{THB(m.price)}</span>
                      <span className="text-[10px] font-mono ink-soft">{m.station}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
            {items.length === 0 && <div className="text-center py-16 ink-soft text-sm">ไม่มีเมนูในหมวดนี้</div>}
          </div>
        </div>

        {/* ticket */}
        <div className="flex flex-col border-l line min-h-0" style={{ background: "var(--paper)" }}>
          <div className="px-5 py-4 border-b line flex items-center justify-between">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-widest ink-soft">order ticket{order ? ` · #${order.id}` : ""}</div>
              <div className="font-display text-lg ink">{table ? `โต๊ะ ${table.name}` : "ยังไม่ได้เลือกโต๊ะ"}</div>
            </div>
            {order && <span className="text-[11px] font-mono px-2 py-0.5 rounded-full chip">{order.status}</span>}
          </div>

          <div className="flex-1 overflow-y-auto scrollbar-thin p-3 space-y-2">
            {(!order || order.items.length === 0) && (
              <div className="text-center py-16 ink-soft text-sm"><div className="text-4xl mb-2">🧾</div>{table ? "คลิกเมนูทางซ้ายเพื่อเริ่มออเดอร์" : "เลือกโต๊ะด้านบนก่อน"}</div>
            )}
            {order?.items.map((it) => (
              <div key={it.id} className="rounded-xl p-3 surface-2 border line">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-medium ink">{it.name} <span className="font-mono ink-soft">×{it.qty}</span></div>
                    <div className="text-[11px] ink-soft flex items-center gap-2">{it.station} · {THB(it.unit_price)} <StatusPill status={it.kitchen_status} /></div>
                    {it.note && <div className="text-[11px] brand-fg italic">{it.note}</div>}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="font-mono text-sm ink">{THB(it.line_total)}</div>
                    {order.status === "OPEN" && <button onClick={() => removeItem(it)} title="ลบ (ส่ง VOID ไปครัว)" className="ink-soft hover:text-[var(--terracotta)]"><Icon name="x" size={14} /></button>}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 border-t line space-y-1">
            <div className="flex justify-between text-sm ink-soft"><span>Subtotal</span><span className="font-mono">{THB(order?.subtotal)}</span></div>
            {order?.service_charge > 0 && <div className="flex justify-between text-sm ink-soft"><span>Service</span><span className="font-mono">{THB(order.service_charge)}</span></div>}
            {order?.vat > 0 && <div className="flex justify-between text-sm ink-soft"><span>VAT</span><span className="font-mono">{THB(order.vat)}</span></div>}
            <div className="flex justify-between text-base font-medium ink pt-2 border-t line"><span>ยอดรวม</span><span className="font-mono">{THB(order?.total)}</span></div>
            <div className="grid grid-cols-2 gap-2 pt-3">
              <button onClick={() => setMethod("CASH")} className={cls("rounded-xl py-2.5 text-sm flex items-center justify-center gap-1.5", method === "CASH" ? "btn-ink" : "btn-soft")}><Icon name="cash" size={16} />เงินสด</button>
              <button onClick={() => setMethod("PROMPTPAY")} className={cls("rounded-xl py-2.5 text-sm flex items-center justify-center gap-1.5", method === "PROMPTPAY" ? "btn-ink" : "btn-soft")}><Icon name="qr-pay" size={16} />โอน/QR</button>
            </div>
            {method === "CASH" && order && (
              <div className="pt-2 space-y-2">
                <input value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} placeholder="รับเงินมา (฿)" className="form-input font-mono" />
                <div className="flex gap-1.5">
                  {[order.total, 100, 500, 1000].map((v, i) => (
                    <button key={i} onClick={() => setAmount(String(v))} className="flex-1 chip rounded-lg py-1.5 text-xs font-mono">{i === 0 ? "พอดี" : THB(v)}</button>
                  ))}
                </div>
                {change !== null && <div className="flex justify-between text-sm"><span className="ink-soft">เงินทอน</span><span className="font-mono" style={{ color: change < 0 ? "var(--terracotta)" : "var(--sage)" }}>{THB(change)}</span></div>}
              </div>
            )}
            {method === "PROMPTPAY" && (
              <div className="pt-2 space-y-2">
                {!ppReady ? (
                  <div className="rounded-xl p-3 text-sm surface-2 border line">
                    <div className="ink">ยังไม่ได้ตั้งค่าพร้อมเพย์ของร้าน</div>
                    <button onClick={() => go?.("settings")} className="brand-fg text-sm mt-1 inline-flex items-center gap-1">ไปที่ ตั้งค่า <Icon name="arrow-r" size={14} /></button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <input value={qrAmount !== null ? qrAmount : (order?.total ? String(order.total) : "")}
                        onChange={(e) => setQrAmount(e.target.value.replace(/[^\d.]/g, ""))}
                        placeholder="ยอดที่ให้สแกน (฿)" className="form-input font-mono flex-1" />
                      {qrAmount !== null && order && <button onClick={() => setQrAmount(null)} className="chip rounded-lg px-2 py-2 text-xs whitespace-nowrap">ตามบิล</button>}
                    </div>
                    {scanAmount > 0 ? (
                      <button onClick={() => setBigQr(true)} title="แสดง QR ขนาดใหญ่ให้ลูกค้าสแกน" className="w-full rounded-xl p-3 flex items-center gap-3 text-left" style={{ background: "#fff", border: "1px solid var(--line)" }}>
                        <QrCode value={promptPayPayload(pp.promptpay_id, scanAmount)} size={120} />
                        <div className="min-w-0" style={{ color: "#251A12" }}>
                          <div className="text-[11px] font-mono uppercase tracking-widest" style={{ color: "#6B5240" }}>PromptPay</div>
                          <div className="font-mono text-xl">{THB(scanAmount)}</div>
                          <div className="text-xs truncate">{pp.promptpay_name || formatPromptPayId(pp.promptpay_id)}</div>
                          <div className="text-[11px] mt-1 inline-flex items-center gap-1" style={{ color: "#B07A3E" }}><Icon name="qr-pay" size={12} />แตะเพื่อขยาย</div>
                        </div>
                      </button>
                    ) : <div className="text-xs ink-soft">ใส่ยอดเงินเพื่อสร้าง QR</div>}
                    {order && scanAmount > 0 && Math.abs(scanAmount - order.total) > 0.001 && (
                      <div className="text-[11px]" style={{ color: "var(--terracotta)" }}>ยอด QR ไม่ตรงกับบิล ({THB(order.total)})</div>
                    )}
                  </>
                )}
              </div>
            )}
            <button onClick={doPay} disabled={!order || order.items.length === 0 || busy}
              className="w-full mt-2 rounded-xl py-3 brand-bg text-white text-sm font-medium flex items-center justify-center gap-2 disabled:opacity-40">
              <Icon name="print" size={16} />ยืนยันชำระเงิน · พิมพ์สลิป
            </button>
          </div>
        </div>
      </div>

      {picking && <AddonPicker item={picking} addons={addonsByCat[catOf(picking)] || []} onClose={() => setPicking(null)}
        onConfirm={(opts) => { const m = picking; setPicking(null); addItem(m, opts); }} />}
      {bigQr && ppReady && scanAmount > 0 && <PromptPayModal pp={pp} amount={scanAmount}
        label={order ? `โต๊ะ ${table?.name || ""} · Order #${order.id}` : "ชำระเงิน"} onClose={() => setBigQr(false)} />}
      {slip && <SlipModal slip={slip} onClose={() => setSlip(null)} />}
    </>
  );
}
