// Customer QR ordering flow (mobile) — StreamHome 888 design
import React, { useEffect, useMemo, useState } from "react";
import { createQrOrder, getAddons, getMenu, getTablesPublic, listPosTables, qrOrderStatus } from "../api.js";
import { CATEGORIES, FoodImage, Icon, QrCode, THB, TableStatusDot, catInfo, catOf, cls, errText, kitchenIdx, orderStage } from "../ui.jsx";

// ===== Landing =====
function ScreenWelcome({ onStart }) {
  const qrUrl = typeof window !== "undefined" ? window.location.origin : "";
  return (
    <div className="absolute inset-0 flex flex-col" style={{ background: "linear-gradient(180deg,#2A1F17 0%, #1A140E 60%, #251A12 100%)", color: "#F4ECDC" }}>
      <div className="flex-1 flex flex-col items-center justify-center px-8 text-center">
        <div className="text-[11px] tracking-[0.3em] font-mono uppercase opacity-70">StreamHome 888</div>
        <div className="font-display text-[42px] leading-[1.05] mt-3" style={{ color: "#E7D3B3" }}>คาเฟ่ &<br />ครัวบ้าน</div>
        <div className="mt-3 opacity-70 text-sm">Welcome, please scan to order from your table</div>
        <div className="mt-10 rounded-3xl p-4 bg-white/95">
          <QrCode value={qrUrl} size={150} />
        </div>
        <div className="mt-3 font-mono text-xs opacity-60">สแกน QR ที่โต๊ะ หรือเลือกโต๊ะด้านล่าง</div>
        <button onClick={onStart} className="mt-10 w-full rounded-full py-3.5 font-medium tracking-wide" style={{ background: "#E7D3B3", color: "#2A1F17" }}>
          เริ่มสั่งอาหาร — Start ordering
        </button>
      </div>
      <div className="h-6" />
    </div>
  );
}

// ===== Table picker =====
function ScreenTablePick({ tables, busyIds, onPick, onBack }) {
  return (
    <div className="absolute inset-0 flex flex-col" style={{ background: "var(--paper)" }}>
      <div className="pt-8 px-5 pb-3 flex items-start gap-3">
        <button onClick={onBack} className="w-10 h-10 rounded-full flex items-center justify-center surface-2 border line shrink-0"><Icon name="chev-l" size={18} /></button>
        <div>
          <div className="text-[11px] font-mono uppercase tracking-widest ink-soft">step 1 / 4</div>
          <div className="font-display text-[28px] leading-tight ink mt-1">เลือกโต๊ะของคุณ</div>
          <div className="ink-soft text-sm">Pick a table — staff will bring your order</div>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto no-scrollbar px-5 pb-20">
        <div className="flex items-center justify-between mb-2">
          <div className="text-[13px] font-medium ink">โต๊ะทั้งหมด</div>
          <div className="text-[11px] ink-soft font-mono">{tables.filter((t) => !busyIds.has(t.id)).length}/{tables.length} ว่าง</div>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {tables.map((t) => {
            const busy = busyIds.has(t.id);
            return (
              <button key={t.id} onClick={() => onPick(t)}
                className="rounded-2xl p-3 text-left border transition-all border-[var(--line)] hover:border-[var(--caramel)] hover:-translate-y-0.5 surface-2">
                <div className="flex items-center justify-between gap-1">
                  <div className="font-display text-xl ink truncate">{t.name}</div>
                  <TableStatusDot busy={busy} />
                </div>
                <div className="text-[11px] ink-soft mt-1">{busy ? "มีออเดอร์อยู่" : "ว่าง"}</div>
              </button>
            );
          })}
        </div>
        {tables.length === 0 && <div className="text-center py-12 ink-soft text-sm">ยังไม่มีโต๊ะในระบบ</div>}
      </div>
      <div className="absolute bottom-0 left-0 right-0 p-4 border-t line" style={{ background: "var(--paper)" }}>
        <div className="flex items-center gap-3 text-[12px] ink-soft">
          <span className="flex items-center gap-1.5"><TableStatusDot />ว่าง</span>
          <span className="flex items-center gap-1.5"><TableStatusDot busy />มีออเดอร์อยู่ (สั่งเพิ่มได้)</span>
        </div>
      </div>
    </div>
  );
}

// ===== Menu home =====
function ScreenMenu({ table, menu, cart, onOpen, onCart, onChangeTable, lineTotal }) {
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");
  const items = menu.filter((m) =>
    (tab === "all" || catOf(m) === tab) && (q.trim() === "" || m.name.toLowerCase().includes(q.trim().toLowerCase())));
  const cartCount = cart.reduce((s, l) => s + l.qty, 0);
  const cartTotal = cart.reduce((s, l) => s + lineTotal(l), 0);

  return (
    <div className="absolute inset-0 flex flex-col" style={{ background: "var(--cream)" }}>
      <div className="pt-7 px-5 pb-3" style={{ background: "var(--paper)", borderBottom: "1px solid var(--line)" }}>
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <div className="text-[11px] font-mono uppercase tracking-widest ink-soft">โต๊ะ · table</div>
              <span className="font-display text-xl ink leading-none">{table?.name || "—"}</span>
            </div>
            <div className="font-display text-[22px] ink leading-tight mt-1">สวัสดีค่ะ คุณลูกค้า</div>
          </div>
          {onChangeTable && (
            <button onClick={onChangeTable} title="เปลี่ยนโต๊ะ" className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{ background: "var(--paper-2)", border: "1px solid var(--line)" }}>
              <Icon name="table" size={18} />
            </button>
          )}
        </div>
        <div className="mt-3 flex items-center gap-2 rounded-full px-4 py-2.5" style={{ background: "var(--paper-2)", border: "1px solid var(--line)" }}>
          <Icon name="search" size={16} className="ink-soft" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาเมนู · search…"
            className="flex-1 bg-transparent outline-none text-sm placeholder:opacity-60" />
        </div>
        <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5">
          {[{ id: "all", th: "ทั้งหมด", en: "All", icon: "sparkle" }, ...CATEGORIES].map((c) => (
            <button key={c.id} onClick={() => setTab(c.id)}
              className={cls("shrink-0 px-3.5 py-1.5 rounded-full text-sm flex items-center gap-1.5", tab === c.id ? "chip-active" : "chip")}>
              <Icon name={c.icon} size={14} /> <span>{c.th}</span>
              <span className="opacity-50 text-[11px]">{c.en}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar pb-28">
        <div className="px-5 pt-4">
          {tab === "all" ? CATEGORIES.map((c) => {
            const list = items.filter((m) => catOf(m) === c.id);
            if (!list.length) return null;
            return (
              <div key={c.id} className="mb-5">
                <div className="flex items-center gap-2 mb-2">
                  <div className="font-display text-xl ink">{c.th}</div>
                  <span className="text-[11px] ink-soft font-mono uppercase tracking-wider">{c.en} · {list.length}</span>
                </div>
                <MenuGrid items={list} onOpen={onOpen} />
              </div>
            );
          }) : <MenuGrid items={items} onOpen={onOpen} />}
          {items.length === 0 && (
            <div className="text-center py-12 ink-soft text-sm"><div className="text-3xl mb-2">🍃</div>ไม่พบเมนูที่ค้นหา</div>
          )}
        </div>
      </div>

      {cartCount > 0 && (
        <button onClick={onCart} className="absolute bottom-5 left-4 right-4 rounded-2xl px-5 py-3.5 flex items-center justify-between slide-up"
          style={{ background: "var(--espresso)", color: "var(--paper)", boxShadow: "0 14px 28px -8px rgba(42,31,23,.5)" }}>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full flex items-center justify-center font-mono text-sm text-white" style={{ background: "var(--caramel)" }}>{cartCount}</div>
            <span className="font-medium">ดูตะกร้า · View cart</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono">{THB(cartTotal)}</span>
            <Icon name="arrow-r" size={16} />
          </div>
        </button>
      )}
    </div>
  );
}

function MenuGrid({ items, onOpen }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {items.map((m) => (
        <button key={m.id} onClick={() => onOpen(m)} className="rounded-2xl overflow-hidden text-left surface border line hover:border-[var(--caramel)]">
          <div className="relative">
            <FoodImage item={m} className="h-28 w-full" />
            <div className="absolute bottom-1.5 right-1.5 w-7 h-7 rounded-full flex items-center justify-center text-white shadow-md" style={{ background: "var(--caramel)" }}><Icon name="plus" size={14} /></div>
          </div>
          <div className="p-2.5">
            <div className="text-[13px] font-medium ink line-clamp-1">{m.name}</div>
            <div className="text-[10px] ink-soft line-clamp-1">{catInfo(catOf(m)).en}</div>
            <div className="font-mono text-[13px] ink mt-1">{THB(m.price)}</div>
          </div>
        </button>
      ))}
    </div>
  );
}

// ===== Item detail =====
function ScreenItem({ item, addons, onBack, onAdd }) {
  const [picked, setPicked] = useState([]);
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const addOnSum = picked.reduce((s, id) => s + (addons.find((a) => a.id === id)?.price || 0), 0);
  const total = (item.price + addOnSum) * qty;

  return (
    <div className="absolute inset-0 flex flex-col" style={{ background: "var(--paper)" }}>
      <div className="relative shrink-0">
        <FoodImage item={item} className="h-[240px] w-full" />
        <div className="absolute inset-x-0 top-0 h-28" style={{ background: "linear-gradient(180deg, rgba(0,0,0,.3), transparent)" }} />
        <button onClick={onBack} className="absolute top-8 left-4 w-10 h-10 rounded-full flex items-center justify-center bg-white/85 backdrop-blur ink">
          <Icon name="chev-l" size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar -mt-5 rounded-t-3xl pt-5 pb-44 relative" style={{ background: "var(--paper)" }}>
        <div className="px-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="font-display text-[26px] leading-tight ink">{item.name}</div>
              <div className="text-sm ink-soft">{catInfo(catOf(item)).th} · {catInfo(catOf(item)).en}</div>
            </div>
            <div className="text-right">
              <div className="font-mono text-lg ink">{THB(item.price)}</div>
              <div className="text-[11px] ink-soft">ต่อรายการ</div>
            </div>
          </div>
        </div>

        <div className="mt-5 space-y-5">
          {addons.length > 0 && (
            <div className="px-5">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <div className="text-[14px] font-medium ink">ตัวเลือกเพิ่มเติม</div>
                  <div className="text-[11px] ink-soft">Add-ons · เลือกได้หลายรายการ</div>
                </div>
                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full chip">multi</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {addons.map((a) => {
                  const on = picked.includes(a.id);
                  return (
                    <button key={a.id} onClick={() => toggle(a.id)}
                      className={cls("rounded-xl px-3 py-2.5 text-left text-sm flex items-center justify-between gap-2 transition", on ? "btn-ink" : "chip")}>
                      <span>{a.name}</span>
                      <span className="text-[11px] font-mono shrink-0">{a.price > 0 ? "+" + THB(a.price) : ""}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div className="px-5">
            <div className="text-[14px] font-medium ink mb-2">โน้ตเพิ่มเติม · Special note</div>
            <textarea rows="2" value={note} onChange={(e) => setNote(e.target.value)}
              placeholder="เช่น ไม่ใส่ผักชี / ไม่หวาน / ห่อแยก…"
              className="w-full rounded-xl p-3 text-sm outline-none" style={{ background: "var(--paper-2)", border: "1px solid var(--line)" }} />
          </div>
        </div>
      </div>

      <div className="absolute bottom-0 inset-x-0 p-4 border-t line" style={{ background: "var(--paper)", boxShadow: "0 -8px 20px -10px rgba(0,0,0,.1)" }}>
        <div className="flex items-center justify-between mb-3">
          <Stepper qty={qty} setQty={setQty} />
          <div className="text-right">
            <div className="text-[11px] ink-soft">รวม · total</div>
            <div className="font-mono text-lg ink">{THB(total)}</div>
          </div>
        </div>
        <button onClick={() => onAdd({ menu: item, qty, addonIds: picked, note: note.trim() })}
          className="w-full rounded-2xl py-3.5 font-medium brand-bg text-white flex items-center justify-center gap-2">
          <Icon name="plus" size={18} /> เพิ่มลงตะกร้า · Add to cart
        </button>
      </div>
    </div>
  );
}

function Stepper({ qty, setQty, small }) {
  const s = small ? "w-7 h-7" : "w-9 h-9";
  return (
    <div className={cls("flex items-center rounded-full", small ? "p-0.5" : "p-1")} style={{ background: "var(--paper-2)", border: "1px solid var(--line)" }}>
      <button onClick={() => setQty(Math.max(1, qty - 1))} className={cls(s, "rounded-full flex items-center justify-center")}><Icon name="minus" size={small ? 14 : 16} /></button>
      <span className={cls(small ? "w-7 text-sm" : "w-8", "text-center font-mono")}>{qty}</span>
      <button onClick={() => setQty(qty + 1)} className={cls(s, "rounded-full flex items-center justify-center")} style={{ background: "var(--caramel)", color: "#fff" }}><Icon name="plus" size={small ? 14 : 16} /></button>
    </div>
  );
}

// ===== Cart =====
function ScreenCart({ cart, table, addonIndex, lineTotal, onBack, onChange, onCheckout, sending, error }) {
  const total = cart.reduce((s, l) => s + lineTotal(l), 0);
  return (
    <div className="absolute inset-0 flex flex-col" style={{ background: "var(--paper)" }}>
      <div className="pt-8 px-5 pb-3 flex items-center gap-3 border-b line">
        <button onClick={onBack} className="w-10 h-10 rounded-full flex items-center justify-center surface-2 border line"><Icon name="chev-l" size={18} /></button>
        <div>
          <div className="text-[11px] font-mono uppercase tracking-widest ink-soft">step 3 / 4</div>
          <div className="font-display text-[22px] ink leading-tight">ตะกร้าของคุณ</div>
        </div>
        <div className="ml-auto text-right text-[12px] ink-soft">โต๊ะ <span className="font-display ink">{table?.name}</span></div>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar pb-48">
        {cart.length === 0 && (
          <div className="text-center py-24 ink-soft">
            <div className="text-5xl mb-2">🛒</div>
            <div className="text-sm">ตะกร้ายังว่าง<br />กลับไปเลือกเมนูได้เลย</div>
          </div>
        )}
        <div className="px-5 pt-3 space-y-3">
          {cart.map((line, idx) => (
            <div key={idx} className="rounded-2xl p-3 surface border line">
              <div className="flex gap-3">
                <FoodImage item={line.menu} className="w-16 h-16 rounded-xl shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[14px] font-medium ink">{line.menu.name}</div>
                      <div className="text-[11px] ink-soft">{THB(line.menu.price)}</div>
                    </div>
                    <button onClick={() => onChange("remove", idx)} className="ink-soft hover:text-[var(--terracotta)]"><Icon name="trash" size={16} /></button>
                  </div>
                  {line.addonIds.length > 0 && (
                    <div className="text-[11px] ink-soft mt-1 line-clamp-2">+ {line.addonIds.map((id) => addonIndex[id]?.name).filter(Boolean).join(", ")}</div>
                  )}
                  {line.note && <div className="text-[11px] mt-1 brand-fg italic">"{line.note}"</div>}
                  <div className="flex items-center justify-between mt-2">
                    <Stepper small qty={line.qty} setQty={(v) => onChange("qty", idx, v)} />
                    <div className="font-mono text-sm ink">{THB(lineTotal(line))}</div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {cart.length > 0 && (
        <div className="absolute bottom-0 inset-x-0 p-4 border-t line" style={{ background: "var(--paper)" }}>
          <div className="space-y-1 text-sm mb-3">
            <div className="flex justify-between ink-soft"><span>ราคารวมเมนู · Subtotal</span><span className="font-mono">{THB(total)}</span></div>
            <div className="flex justify-between text-base font-medium ink pt-1.5 mt-1.5 border-t line"><span>ยอดรวม · Total</span><span className="font-mono">{THB(total)}</span></div>
          </div>
          {error && <div className="text-[12px] mb-2" style={{ color: "var(--terracotta)" }}>{error}</div>}
          <button disabled={sending} onClick={onCheckout} className="w-full rounded-2xl py-3.5 font-medium brand-bg text-white flex items-center justify-center gap-2 disabled:opacity-50">
            {sending ? "กำลังส่ง…" : <>ยืนยันคำสั่งซื้อ · Confirm order <Icon name="arrow-r" size={18} /></>}
          </button>
        </div>
      )}
    </div>
  );
}

// ===== Order placed / live status =====
const STAGES = [
  { th: "ส่งออเดอร์ให้ครัวแล้ว", en: "Sent to kitchen", icon: "check" },
  { th: "พ่อครัวกำลังทำ", en: "Cooking", icon: "coffee" },
  { th: "พร้อมเสิร์ฟ", en: "Ready", icon: "bell" },
  { th: "เสิร์ฟแล้ว — ขอบคุณค่ะ", en: "Served", icon: "star" },
];

function ScreenStatus({ placed, table, addonIndex, lineTotal, onDone }) {
  const { orderId, cart, itemIds } = placed;
  const total = cart.reduce((s, l) => s + lineTotal(l), 0);
  const [stage, setStage] = useState(0); // index into STAGES: 0 pending … 3 served

  useEffect(() => {
    if (!table?.token) return;
    let alive = true;
    const poll = () => qrOrderStatus(orderId, table.token, itemIds).then((r) => {
      if (!alive || !Array.isArray(r?.items)) return;
      // a paid order has been served even if nobody moved it on the board
      setStage(r.status === "PAID" ? 3 : kitchenIdx(orderStage(r.items)));
    }).catch(() => {});
    poll();
    const id = setInterval(poll, 4000);
    return () => { alive = false; clearInterval(id); };
  }, [orderId, table?.token]);

  return (
    <div className="absolute inset-0 flex flex-col" style={{ background: "var(--paper)" }}>
      <div className="pt-8 px-5 pb-3">
        <div className="text-[11px] font-mono uppercase tracking-widest ink-soft">step 4 / 4</div>
        <div className="font-display text-[26px] ink leading-tight">ขอบคุณสำหรับการสั่ง</div>
        <div className="ink-soft text-sm">Order #{orderId} · โต๊ะ {table?.name}</div>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar px-5 pb-10">
        <div className="rounded-2xl p-4 surface border line">
          {STAGES.map((s, i) => {
            // step 0 is done once the kitchen has the order; the step matching the kitchen stage pulses
            const done = i === 0 || stage > i || stage === 3;
            const current = !done && i === Math.max(1, stage);
            return (
              <div key={i} className="flex items-start gap-3 py-2">
                <div className={cls("w-9 h-9 rounded-full flex items-center justify-center shrink-0",
                  done ? "btn-ink" : current ? "brand-bg text-white pulse-soft" : "chip")}>
                  <Icon name={s.icon} size={16} />
                </div>
                <div className="flex-1">
                  <div className={cls("text-sm font-medium", (done || current) ? "ink" : "ink-soft")}>{s.th}</div>
                  <div className="text-[11px] ink-soft">{s.en}</div>
                </div>
                {done && <Icon name="check" size={16} className="brand-fg" />}
              </div>
            );
          })}
        </div>

        <div className="mt-5">
          <div className="text-sm font-medium ink mb-2">รายการที่สั่ง</div>
          <div className="rounded-2xl surface border line divide-line">
            {cart.map((line, i) => (
              <div key={i} className="dn-row px-3 flex items-center gap-3">
                <FoodImage item={line.menu} className="w-12 h-12 rounded-lg shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm ink line-clamp-1">{line.menu.name} <span className="font-mono ink-soft">×{line.qty}</span></div>
                  {line.addonIds.length > 0 && <div className="text-[11px] ink-soft line-clamp-1">+ {line.addonIds.map((id) => addonIndex[id]?.name).filter(Boolean).join(", ")}</div>}
                </div>
                <div className="font-mono text-sm ink">{THB(lineTotal(line))}</div>
              </div>
            ))}
            <div className="dn-row px-3 flex items-center justify-between">
              <div className="text-sm font-medium ink">ยอดรวม</div>
              <div className="font-mono ink">{THB(total)}</div>
            </div>
          </div>
        </div>

        <button onClick={onDone} className="mt-4 w-full rounded-2xl py-3 btn-ink text-sm flex items-center justify-center gap-2"><Icon name="home" size={16} />สั่งเพิ่ม · กลับสู่เมนู</button>
      </div>
    </div>
  );
}

// ===== Container =====
export default function CustomerApp({ initialToken = "" }) {
  const [screen, setScreen] = useState(initialToken ? "menu" : "welcome");
  const [tables, setTables] = useState([]);
  const [busyIds, setBusyIds] = useState(new Set());
  const [table, setTable] = useState(null);
  const [menu, setMenu] = useState([]);
  const [addonsByCat, setAddonsByCat] = useState({ FOOD: [], DRINK: [], SNACK: [] });
  const [openItem, setOpenItem] = useState(null);
  const [cart, setCart] = useState([]);
  const [placed, setPlaced] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getMenu().then((m) => setMenu(Array.isArray(m) ? m : [])).catch(() => {});
    getTablesPublic().then((t) => {
      const list = Array.isArray(t) ? t : [];
      setTables(list);
      if (initialToken) setTable(list.find((x) => x.token === initialToken) || { name: "?", token: initialToken });
    }).catch(() => {});
    listPosTables().then((t) => setBusyIds(new Set((Array.isArray(t) ? t : []).filter((x) => x.has_open_order).map((x) => x.id)))).catch(() => {});
    Promise.all(["FOOD", "DRINK", "SNACK"].map((c) => getAddons(c))).then(([food, drink, snack]) => {
      setAddonsByCat({ FOOD: food || [], DRINK: drink || [], SNACK: snack || [] });
    }).catch(() => {});
  }, []);

  const addonIndex = useMemo(() => {
    const idx = {};
    Object.values(addonsByCat).flat().forEach((a) => { idx[a.id] = a; });
    return idx;
  }, [addonsByCat]);

  const lineTotal = (l) => (l.menu.price + l.addonIds.reduce((s, id) => s + (addonIndex[id]?.price || 0), 0)) * l.qty;

  const cartChange = (op, idx, val) => setCart((c) => {
    if (op === "remove") return c.filter((_, i) => i !== idx);
    if (op === "qty") return c.map((l, i) => (i === idx ? { ...l, qty: val } : l));
    return c;
  });

  async function checkout() {
    if (!table?.token) { setError("กรุณาเลือกโต๊ะก่อน"); return; }
    setSending(true); setError("");
    try {
      const items = cart.map((l) => ({ menu_item_id: l.menu.id, qty: l.qty, addon_ids: l.addonIds, note: l.note || "" }));
      const r = await createQrOrder(table.token, items);
      if (r.ok) {
        setPlaced({ orderId: r.order_id, cart, itemIds: r.item_ids || [] });
        setCart([]);
        setScreen("status");
      } else setError(errText(r));
    } catch (e) {
      setError(String(e));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="absolute inset-0">
      {screen === "welcome" && <ScreenWelcome onStart={() => setScreen("tables")} />}
      {screen === "tables" && <ScreenTablePick tables={tables} busyIds={busyIds} onBack={() => setScreen("welcome")}
        onPick={(t) => { setTable(t); setScreen("menu"); }} />}
      {screen === "menu" && <ScreenMenu table={table} menu={menu} cart={cart} lineTotal={lineTotal}
        onChangeTable={initialToken ? null : () => setScreen("tables")}
        onOpen={(it) => { setOpenItem(it); setScreen("item"); }}
        onCart={() => { setError(""); setScreen("cart"); }} />}
      {screen === "item" && openItem && <ScreenItem item={openItem} addons={addonsByCat[catOf(openItem)] || []}
        onBack={() => setScreen("menu")}
        onAdd={(line) => { setCart((c) => [...c, line]); setOpenItem(null); setScreen("menu"); }} />}
      {screen === "cart" && <ScreenCart cart={cart} table={table} addonIndex={addonIndex} lineTotal={lineTotal}
        sending={sending} error={error}
        onBack={() => setScreen("menu")} onChange={cartChange} onCheckout={checkout} />}
      {screen === "status" && placed && <ScreenStatus key={placed.orderId + ":" + placed.itemIds.join(",")} placed={placed} table={table}
        addonIndex={addonIndex} lineTotal={lineTotal} onDone={() => setScreen("menu")} />}
    </div>
  );
}
