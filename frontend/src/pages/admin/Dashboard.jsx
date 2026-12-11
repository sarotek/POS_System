import React, { useEffect, useState } from "react";
import { adminReportDetails } from "../../api.js";
import { addDays, fetchDaily, fetchOpenOrders, flattenItems, today } from "../../reportData.js";
import { BarChart, Donut, Icon, StatCard, StatusPill, THB, Topbar, catInfo, orderStage } from "../../ui.jsx";

export default function Dashboard({ go }) {
  const [daily, setDaily] = useState([]);
  const [top, setTop] = useState([]);
  const [live, setLive] = useState({ tables: [], orders: [] });

  async function load() {
    const end = today();
    const [d, week, l] = await Promise.all([
      fetchDaily(addDays(end, -13), end),
      adminReportDetails(null, null, addDays(end, -6), end).catch(() => null),
      fetchOpenOrders().catch(() => ({ tables: [], orders: [] })),
    ]);
    setDaily(d);
    setTop(flattenItems(week).slice(0, 5));
    setLive(l);
  }
  useEffect(() => {
    load();
    const id = setInterval(() => fetchOpenOrders().then(setLive).catch(() => {}), 5000);
    return () => clearInterval(id);
  }, []);

  const t = daily[daily.length - 1] || { total: 0, qty: 0 };
  const y = daily[daily.length - 2] || { total: 0 };
  const trend = y.total ? (((t.total - y.total) / y.total) * 100).toFixed(1) : null;
  const sum = (k) => daily.reduce((s, d) => s + d[k], 0);
  const occ = live.tables.filter((x) => x.has_open_order).length;
  const openValue = live.orders.reduce((s, o) => s + (o.total || 0), 0);
  const dateTh = new Date().toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" });

  return (
    <>
      <Topbar title="ภาพรวมประจำวัน" subtitle={`dashboard · ${dateTh}`}>
        <button onClick={load} className="btn-soft rounded-xl px-3 py-2 text-sm flex items-center gap-1.5"><Icon name="refresh" size={14} />รีเฟรช</button>
        <button onClick={() => go("pos")} className="btn-ink rounded-xl px-3 py-2 text-sm flex items-center gap-1.5"><Icon name="plus" size={14} />เปิดออเดอร์ใหม่</button>
      </Topbar>

      <div className="flex-1 overflow-y-auto scrollbar-thin px-8 py-6 space-y-6">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="ยอดขายวันนี้" value={THB(t.total)} sub={trend !== null ? `${trend > 0 ? "▲" : "▼"} ${Math.abs(trend)}% vs. เมื่อวาน` : "ชำระแล้ววันนี้"} icon="cash" accent="var(--caramel)" />
          <StatCard label="จำนวนที่ขายวันนี้" value={t.qty} sub="รายการ (ชำระแล้ว)" icon="bell" />
          <StatCard label="โต๊ะที่ใช้งาน" value={`${occ}/${live.tables.length}`} sub="มีออเดอร์เปิด" icon="table" />
          <StatCard label="ยอดค้างชำระ" value={THB(openValue)} sub={`${live.orders.length} ออเดอร์เปิด`} icon="clock" />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <div className="xl:col-span-2 rounded-2xl p-5 surface border line">
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-widest ink-soft">ยอดขาย 14 วันล่าสุด</div>
                <div className="font-display text-xl ink">{THB(sum("total"))} <span className="text-sm ink-soft font-mono">total</span></div>
              </div>
              <button onClick={() => go("reports")} className="text-sm brand-fg hover:underline">ดูรายงาน →</button>
            </div>
            <BarChart data={daily} h={200} />
            <div className="mt-3 flex items-center gap-4 text-[11px] ink-soft font-mono">
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded" style={{ background: "var(--caramel)" }} />peak day</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded" style={{ background: "var(--latte)" }} />regular</span>
            </div>
          </div>
          <div className="rounded-2xl p-5 surface border line">
            <div className="text-[11px] font-mono uppercase tracking-widest ink-soft">สัดส่วนหมวด · 14 วัน</div>
            <div className="font-display text-xl ink mb-4">Drink / Food / Snack</div>
            <Donut parts={[
              { id: "drink", label: "เครื่องดื่ม", value: sum("drink"), color: "var(--caramel)" },
              { id: "food", label: "อาหาร", value: sum("food"), color: "var(--espresso)" },
              { id: "snack", label: "ของว่าง", value: sum("snack"), color: "var(--latte)" },
            ]} />
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <div className="xl:col-span-2 rounded-2xl surface border line overflow-hidden">
            <div className="px-5 py-4 flex items-center justify-between border-b line">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-widest ink-soft">ออเดอร์สดในร้าน</div>
                <div className="font-display text-lg ink">Live orders</div>
              </div>
              <button onClick={() => go("orders")} className="text-sm brand-fg hover:underline">ดูทั้งหมด →</button>
            </div>
            <div className="divide-line">
              {live.orders.slice(0, 5).map((o) => (
                <div key={o.id} className="dn-row px-5 flex items-center gap-4">
                  <div className="min-w-[48px] h-12 px-2 rounded-xl flex items-center justify-center font-display text-lg" style={{ background: "var(--paper-2)", color: "var(--espresso)" }}>{o.table}</div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm ink line-clamp-1">{o.items.map((it) => it.name + (it.qty > 1 ? ` ×${it.qty}` : "")).join(", ") || "—"}</div>
                    <div className="text-[11px] ink-soft font-mono">#{o.id} · {o.items.reduce((s, i) => s + i.qty, 0)} รายการ</div>
                  </div>
                  <StatusPill status={orderStage(o.items)} />
                  <div className="font-mono text-sm ink w-20 text-right">{THB(o.total)}</div>
                </div>
              ))}
              {live.orders.length === 0 && <div className="px-5 py-10 text-center text-sm ink-soft">ยังไม่มีออเดอร์เปิดอยู่</div>}
            </div>
          </div>

          <div className="rounded-2xl surface border line overflow-hidden">
            <div className="px-5 py-4 border-b line">
              <div className="text-[11px] font-mono uppercase tracking-widest ink-soft">เมนูขายดี</div>
              <div className="font-display text-lg ink">Top items · 7 days</div>
            </div>
            <div className="divide-line">
              {top.map((it, i) => (
                <div key={it.name + i} className="dn-row px-5 flex items-center gap-3">
                  <div className="font-display text-lg ink-soft w-5">{i + 1}</div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm ink line-clamp-1">{it.name}</div>
                    <div className="text-[11px] ink-soft font-mono">{it.qty} pcs · {catInfo(it.category).th}</div>
                  </div>
                  <div className="font-mono text-sm ink">{THB(it.amount)}</div>
                </div>
              ))}
              {top.length === 0 && <div className="px-5 py-10 text-center text-sm ink-soft">ยังไม่มียอดขาย</div>}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
