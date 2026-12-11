import React, { useEffect, useState } from "react";
import { adminReportDetails } from "../../api.js";
import { addDays, fetchDaily, flattenItems, today } from "../../reportData.js";
import { BarChart, Donut, Icon, Segmented, StatCard, THB, Topbar, catInfo, errText } from "../../ui.jsx";

function presetRange(id) {
  const end = today();
  const d = new Date();
  if (id === "today") return [end, end];
  if (id === "7d") return [addDays(end, -6), end];
  if (id === "14d") return [addDays(end, -13), end];
  if (id === "30d") return [addDays(end, -29), end];
  if (id === "week") { const wd = (d.getDay() + 6) % 7; return [addDays(end, -wd), end]; }
  if (id === "month") return [end.slice(0, 8) + "01", end];
  return null;
}

function downloadBlob(content, mime, filename) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}
const csvCell = (v) => {
  const s = (v ?? "").toString();
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};

export default function Reports({ notify }) {
  const [range, setRange] = useState("7d");
  const [start, setStart] = useState(() => presetRange("7d")[0]);
  const [end, setEnd] = useState(() => presetRange("7d")[1]);
  const [details, setDetails] = useState(null);
  const [daily, setDaily] = useState([]);
  const [loading, setLoading] = useState(false);

  async function load(s = start, e = end) {
    if (!s || !e || e < s) { notify("ช่วงวันที่ไม่ถูกต้อง", true); return; }
    setLoading(true);
    try {
      const [d, days] = await Promise.all([adminReportDetails(null, null, s, e), fetchDaily(s, e)]);
      if (d?.totals) setDetails(d); else notify(errText(d), true);
      setDaily(days);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  function pick(id) {
    setRange(id);
    const r = presetRange(id);
    if (r) { setStart(r[0]); setEnd(r[1]); load(r[0], r[1]); }
  }

  const t = details?.totals || { FOOD: 0, DRINK: 0, SNACK: 0, GRAND: 0 };
  const items = flattenItems(details);
  const qty = items.reduce((s, x) => s + x.qty, 0);
  const fname = (ext) => `streamhome888_report_${start}_to_${end}.${ext}`;

  function exportCsv() {
    if (!details) return;
    const rows = [["Category", "Item", "Qty", "Amount"]];
    items.forEach((it) => rows.push([it.category, it.name, it.qty, it.amount]));
    rows.push([]);
    ["FOOD", "DRINK", "SNACK", "GRAND"].forEach((k) => rows.push(["TOTALS", k, "", t[k] ?? 0]));
    rows.push([]);
    rows.push(["Date", "Total", "Food", "Drink", "Snack"]);
    daily.forEach((d) => rows.push([d.date, d.total, d.food, d.drink, d.snack]));
    downloadBlob("﻿" + rows.map((r) => r.map(csvCell).join(",")).join("\n"), "text/csv;charset=utf-8", fname("csv"));
  }

  function exportExcel() {
    if (!details) return;
    const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const section = (title, arr = []) => `
      <h3>${esc(title)}</h3>
      <table border="1" cellspacing="0" cellpadding="4">
        <tr style="background:#f4f4f4"><th align="left">Item</th><th align="right">Qty</th><th align="right">Amount</th></tr>
        ${arr.map((it) => `<tr><td>${esc(it.name)}</td><td align="right">${esc(it.qty)}</td><td align="right">${esc(it.amount)}</td></tr>`).join("")}
      </table>`;
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"></head><body>
      <h2>Report: ${esc(start)} to ${esc(end)}</h2>
      <table border="1" cellspacing="0" cellpadding="4">
        <tr style="background:#f4f4f4"><th>Category</th><th align="right">Amount</th></tr>
        <tr><td>FOOD</td><td align="right">${esc(t.FOOD)}</td></tr>
        <tr><td>DRINK</td><td align="right">${esc(t.DRINK)}</td></tr>
        <tr><td>SNACK</td><td align="right">${esc(t.SNACK)}</td></tr>
        <tr><td><b>GRAND</b></td><td align="right"><b>${esc(t.GRAND)}</b></td></tr>
      </table>
      ${section("Food", details.food)}${section("Drink", details.drink)}${section("Snacks", details.snack)}
    </body></html>`;
    downloadBlob(html, "application/vnd.ms-excel", fname("xls"));
  }

  return (
    <>
      <Topbar title="รายงานยอดขาย" subtitle="reports & export">
        <div className="flex items-center gap-2 rounded-xl px-3 py-1.5" style={{ background: "var(--paper-2)", border: "1px solid var(--line)" }}>
          <Icon name="clock" size={14} className="ink-soft" />
          <input type="date" value={start} onChange={(e) => { setStart(e.target.value); setRange("custom"); }} className="bg-transparent outline-none text-sm font-mono" />
          <span className="ink-soft">—</span>
          <input type="date" value={end} onChange={(e) => { setEnd(e.target.value); setRange("custom"); }} className="bg-transparent outline-none text-sm font-mono" />
          {range === "custom" && <button onClick={() => load()} className="ml-1 px-2 py-0.5 rounded-full btn-ink text-xs">ดู</button>}
        </div>
        <Segmented value={range} onChange={pick} options={[
          { id: "today", label: "วันนี้" }, { id: "7d", label: "7 วัน" }, { id: "14d", label: "14 วัน" },
          { id: "30d", label: "30 วัน" }, { id: "month", label: "เดือนนี้" },
        ]} />
        <button onClick={exportCsv} disabled={!details} className="brand-bg text-white rounded-xl px-3 py-2 text-sm flex items-center gap-1.5 disabled:opacity-50"><Icon name="download" size={14} />Export CSV</button>
      </Topbar>

      <div className="flex-1 overflow-y-auto scrollbar-thin px-8 py-6 space-y-5">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="ยอดขายรวม" value={THB(t.GRAND)} sub={`${daily.length} วัน · ${qty} รายการ`} icon="cash" accent="var(--caramel)" />
          <StatCard label="อาหาร" value={THB(t.FOOD)} sub="Food" icon="food" />
          <StatCard label="เครื่องดื่ม" value={THB(t.DRINK)} sub="Drink" icon="coffee" />
          <StatCard label="ของว่าง" value={THB(t.SNACK)} sub="Snack" icon="snack" />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <div className="xl:col-span-2 rounded-2xl p-5 surface border line">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-widest ink-soft">ยอดขายรายวัน {loading && "· กำลังโหลด…"}</div>
                <div className="font-display text-xl ink">Sales · {start} → {end}</div>
              </div>
              <div className="flex gap-2">
                <button onClick={exportCsv} className="btn-soft text-xs rounded-full px-3 py-1.5 flex items-center gap-1.5"><Icon name="download" size={12} />.csv</button>
                <button onClick={exportExcel} className="btn-soft text-xs rounded-full px-3 py-1.5 flex items-center gap-1.5"><Icon name="download" size={12} />.xls</button>
              </div>
            </div>
            <BarChart data={daily} h={220} />
          </div>
          <div className="rounded-2xl p-5 surface border line">
            <div className="text-[11px] font-mono uppercase tracking-widest ink-soft">สัดส่วนหมวด</div>
            <div className="font-display text-xl ink mb-3">Category split</div>
            <Donut parts={[
              { id: "drink", label: "เครื่องดื่ม", value: t.DRINK, color: "var(--caramel)" },
              { id: "food", label: "อาหาร", value: t.FOOD, color: "var(--espresso)" },
              { id: "snack", label: "ของว่าง", value: t.SNACK, color: "var(--latte)" },
            ]} />
          </div>
        </div>

        <div className="rounded-2xl surface border line overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between border-b line">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-widest ink-soft">ยอดขายรายเมนู</div>
              <div className="font-display text-lg ink">Items breakdown</div>
            </div>
            <button onClick={exportExcel} className="btn-soft text-xs rounded-full px-3 py-1.5 flex items-center gap-1.5"><Icon name="download" size={12} />Export Excel</button>
          </div>
          <table className="w-full text-sm">
            <thead style={{ background: "var(--paper-2)" }}>
              <tr className="text-left ink-soft text-[11px] font-mono uppercase tracking-widest">
                <th className="px-5 py-3">#</th>
                <th className="px-2 py-3">เมนู</th>
                <th className="px-2 py-3">หมวด</th>
                <th className="px-2 py-3 text-right">จำนวนที่ขาย</th>
                <th className="px-2 py-3 text-right">รายได้</th>
                <th className="px-5 py-3 w-48">% ของยอดรวม</th>
              </tr>
            </thead>
            <tbody className="divide-line">
              {items.map((it, i) => {
                const pct = t.GRAND ? (it.amount / t.GRAND) * 100 : 0;
                return (
                  <tr key={it.category + it.name}>
                    <td className="px-5 py-3 font-display text-lg ink-soft">{i + 1}</td>
                    <td className="px-2 py-3 ink">{it.name}</td>
                    <td className="px-2 py-3"><span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded-full chip">{catInfo(it.category).en}</span></td>
                    <td className="px-2 py-3 text-right font-mono ink">{it.qty}</td>
                    <td className="px-2 py-3 text-right font-mono ink">{THB(it.amount)}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 rounded-full overflow-hidden" style={{ background: "var(--paper-2)" }}>
                          <div className="h-full brand-bg" style={{ width: Math.min(100, pct) + "%" }} />
                        </div>
                        <span className="text-[11px] font-mono ink-soft w-12 text-right">{pct.toFixed(1)}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {items.length === 0 && <div className="text-center py-12 ink-soft text-sm">ไม่มียอดขายในช่วงนี้</div>}
        </div>
      </div>
    </>
  );
}
