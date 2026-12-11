import React, { useEffect, useState } from "react";
import { fetchOpenOrders } from "../../reportData.js";
import { Icon, THB, Topbar } from "../../ui.jsx";

export default function Orders({ go }) {
  const [data, setData] = useState({ tables: [], orders: [] });
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const load = () => fetchOpenOrders().then((d) => { setData(d); setLoaded(true); }).catch(() => {});
    load();
    const id = setInterval(load, 3000);
    return () => clearInterval(id);
  }, []);

  const openPos = (tableName) => {
    const t = data.tables.find((x) => x.name === tableName);
    if (t) localStorage.setItem("sh_pos_table", t.id);
    go("pos");
  };

  return (
    <>
      <Topbar title="ออเดอร์ที่เปิดอยู่" subtitle="orders · live board">
        <div className="text-sm ink-soft flex items-center gap-2">
          <span className="w-2 h-2 rounded-full pulse-soft" style={{ background: "var(--sage)" }} />อัปเดตทุก 3 วินาที
        </div>
      </Topbar>
      <div className="flex-1 overflow-y-auto scrollbar-thin px-8 py-6">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {data.orders.map((o) => (
            <div key={o.id} className="rounded-2xl p-3 border line flex flex-col" style={{ background: "#FAD9C760" }}>
              <div className="rounded-xl p-3 surface border line flex-1 flex flex-col">
                <div className="flex items-center justify-between">
                  <div className="font-display text-lg ink">โต๊ะ {o.table}</div>
                  <span className="text-[11px] font-mono ink-soft">#{o.id}</span>
                </div>
                <div className="text-[11px] ink-soft mb-2 font-mono">{o.items.reduce((s, i) => s + i.qty, 0)} รายการ</div>
                <div className="space-y-1 flex-1">
                  {o.items.map((it) => (
                    <div key={it.id} className="text-[12px] ink leading-snug">
                      <span className="font-mono ink-soft">×{it.qty}</span> {it.name}
                      <span className="text-[10px] ink-soft"> · {it.station}</span>
                      {it.note && <div className="text-[10px] brand-fg italic pl-5">{it.note}</div>}
                    </div>
                  ))}
                </div>
                <div className="mt-2 pt-2 border-t line flex items-center justify-between">
                  <div className="font-mono text-sm ink">{THB(o.total)}</div>
                  <button onClick={() => openPos(o.table)} className="text-[11px] ink-soft hover:ink flex items-center gap-1">เก็บเงินที่ POS<Icon name="arrow-r" size={12} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
        {loaded && data.orders.length === 0 && (
          <div className="text-center py-24 ink-soft"><div className="text-5xl mb-2">🍃</div>ยังไม่มีออเดอร์ที่เปิดอยู่</div>
        )}
        <div className="mt-6 text-[12px] ink-soft">
          หมายเหตุ: ระบบตอนนี้มีสถานะออเดอร์แค่ “เปิด” และ “ชำระแล้ว” ส่วนสถานะครัว (รอยืนยัน / กำลังทำ / พร้อมเสิร์ฟ) ต้องเพิ่มใน backend ก่อน
        </div>
      </div>
    </>
  );
}
