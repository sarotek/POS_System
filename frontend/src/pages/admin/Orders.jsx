import React, { useEffect, useState } from "react";
import { kitchenAdvance, kitchenOrders, kitchenSetItem } from "../../api.js";
import { Icon, KITCHEN, Segmented, THB, Topbar, cls, errText, kitchenIdx } from "../../ui.jsx";

const minutesAgo = (iso) => {
  if (!iso) return null;
  const m = Math.floor((Date.now() - new Date(iso + (iso.endsWith("Z") ? "" : "Z")).getTime()) / 60000);
  return m < 1 ? "เมื่อสักครู่" : `${m} นาทีที่แล้ว`;
};

function OrderCard({ o, col, onAdvance, onItem }) {
  const isLast = col.id === "SERVED";
  const oldest = o.items.reduce((a, it) => (!a || (it.created_at && it.created_at < a) ? it.created_at : a), null);
  return (
    <div className="rounded-xl p-3 surface border line slide-up">
      <div className="flex items-center justify-between">
        <div className="font-display text-lg ink">โต๊ะ {o.table}</div>
        <span className="text-[11px] font-mono ink-soft">#{o.id}</span>
      </div>
      <div className="text-[11px] ink-soft mb-2 font-mono">
        {minutesAgo(oldest) || "—"} · {o.items.reduce((s, i) => s + i.qty, 0)} รายการ
      </div>
      <div className="space-y-1">
        {o.items.map((it) => (
          <div key={it.id} className="text-[12px] ink leading-snug flex items-start gap-1 group">
            <div className="flex-1 min-w-0">
              <span className="font-mono ink-soft">×{it.qty}</span> {it.name}
              <span className="text-[10px] ink-soft"> · {it.station}</span>
              {it.note && <div className="text-[10px] brand-fg italic pl-5">{it.note}</div>}
            </div>
            {!isLast && (
              <button title="เลื่อนเฉพาะรายการนี้" onClick={() => onItem(it)} className="opacity-0 group-hover:opacity-100 ink-soft hover:ink shrink-0">
                <Icon name="chev-r" size={14} />
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="mt-2 pt-2 border-t line flex items-center justify-between">
        <div className="font-mono text-sm ink">{THB(o.items.reduce((s, i) => s + i.line_total, 0))}</div>
        {!isLast && (
          <button onClick={onAdvance} className="text-[11px] rounded-full px-2.5 py-1 btn-ink flex items-center gap-1">
            {KITCHEN[kitchenIdx(col.id) + 1].th}<Icon name="arrow-r" size={12} />
          </button>
        )}
      </div>
    </div>
  );
}

export default function Orders({ notify }) {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState("all");
  const [station, setStation] = useState("all");

  const load = () => kitchenOrders().then((x) => setOrders(Array.isArray(x) ? x : [])).catch(() => {});
  useEffect(() => {
    load();
    const id = setInterval(load, 3000);
    return () => clearInterval(id);
  }, []);

  // One card per order per status column, holding that order's items in that status.
  const cardsFor = (statusId) => orders.map((o) => ({
    ...o,
    items: o.items.filter((it) => (it.kitchen_status || "PENDING") === statusId && (station === "all" || it.station === station)),
  })).filter((o) => o.items.length);

  async function advance(o, statusId) {
    const r = await kitchenAdvance(o.id, statusId);
    if (r.ok) load(); else notify?.(errText(r), true);
  }
  async function advanceItem(it) {
    const next = KITCHEN[kitchenIdx(it.kitchen_status) + 1];
    if (!next) return;
    const r = await kitchenSetItem(it.id, next.id);
    if (r.ok) load(); else notify?.(errText(r), true);
  }

  const cols = KITCHEN.filter((k) => filter === "all" || k.id === filter);

  return (
    <>
      <Topbar title="ออเดอร์ทั้งหมด" subtitle="orders · kitchen board">
        <Segmented value={station} onChange={setStation} options={[
          { id: "all", label: "ทุกสถานี" }, { id: "KITCHEN", label: "ครัว", icon: "food" }, { id: "BAR", label: "บาร์", icon: "coffee" },
        ]} />
        <Segmented value={filter} onChange={setFilter} options={[
          { id: "all", label: "ทั้งหมด" }, ...KITCHEN.map((k) => ({ id: k.id, label: k.th })),
        ]} />
      </Topbar>
      <div className="flex-1 overflow-y-auto scrollbar-thin px-8 py-6">
        <div className={cls("grid gap-4", cols.length > 1 ? "grid-cols-2 xl:grid-cols-4" : "grid-cols-1 max-w-md")}>
          {cols.map((col) => {
            const cards = cardsFor(col.id);
            return (
              <div key={col.id} className="rounded-2xl p-3 border line self-start" style={{ background: col.tone + "60" }}>
                <div className="flex items-center justify-between mb-3 px-2">
                  <div className="font-medium ink">{col.th}</div>
                  <div className="text-xs font-mono ink-soft">{cards.length} ออเดอร์</div>
                </div>
                <div className="space-y-2">
                  {cards.map((o) => <OrderCard key={o.id} o={o} col={col} onAdvance={() => advance(o, col.id)} onItem={advanceItem} />)}
                  {cards.length === 0 && <div className="text-center text-[12px] ink-soft py-8">ไม่มีออเดอร์</div>}
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-6 text-[12px] ink-soft">
          ออเดอร์จะหายจากบอร์ดเมื่อเก็บเงินที่ POS แล้ว · ชี้ที่รายการเพื่อเลื่อนสถานะทีละรายการ
        </div>
      </div>
    </>
  );
}
