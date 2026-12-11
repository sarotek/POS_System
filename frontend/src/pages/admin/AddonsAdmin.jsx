import React, { useEffect, useState } from "react";
import { adminAddonsCreate, adminAddonsDelete, adminAddonsList, adminAddonsPatch } from "../../api.js";
import { CATEGORIES, Icon, Segmented, THB, Topbar, cls, errText } from "../../ui.jsx";

function AddonRow({ a, onChanged, notify }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(a.name);
  const [price, setPrice] = useState(a.price);

  async function save() {
    const p = Number(price);
    if (!name.trim() || Number.isNaN(p)) return notify("ชื่อหรือราคาไม่ถูกต้อง", true);
    const r = await adminAddonsPatch(a.id, { name: name.trim(), price: p });
    if (r.ok) { setEditing(false); onChanged(); notify("บันทึกแล้ว"); } else notify(errText(r), true);
  }

  if (editing) {
    return (
      <div className="px-5 py-2.5 flex items-center gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} className="form-input flex-1" />
        <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} className="form-input w-24 text-right font-mono" />
        <button onClick={save} className="w-8 h-8 rounded-lg brand-bg text-white flex items-center justify-center shrink-0"><Icon name="check" size={14} /></button>
        <button onClick={() => { setEditing(false); setName(a.name); setPrice(a.price); }} className="w-8 h-8 rounded-lg btn-soft flex items-center justify-center shrink-0"><Icon name="x" size={14} /></button>
      </div>
    );
  }
  return (
    <div className={cls("dn-row px-5 flex items-center gap-3 group", !a.active && "opacity-50")}>
      <span className="w-2 h-2 rounded-full" style={{ background: a.active ? "var(--caramel)" : "var(--line-2)" }} />
      <div className="flex-1 min-w-0">
        <div className="text-sm ink">{a.name}</div>
        <div className="text-[11px] ink-soft font-mono">#{a.id} · {a.active ? "active" : "inactive"}</div>
      </div>
      <span className="font-mono text-sm ink">{a.price > 0 ? "+" + THB(a.price) : "—"}</span>
      <button onClick={async () => { const r = await adminAddonsPatch(a.id, { active: a.active ? 0 : 1 }); if (r.ok) onChanged(); }}
        title={a.active ? "ปิดใช้งาน" : "เปิดใช้งาน"} className="w-7 h-7 rounded-lg btn-soft flex items-center justify-center"><Icon name="eye" size={12} /></button>
      <button onClick={() => setEditing(true)} className="w-7 h-7 rounded-lg btn-soft flex items-center justify-center"><Icon name="pencil" size={12} /></button>
      <button onClick={async () => { if (!confirm(`ลบ add-on "${a.name}" ?`)) return; const r = await adminAddonsDelete(a.id); if (r.ok) onChanged(); else notify(errText(r), true); }}
        className="w-7 h-7 rounded-lg btn-soft flex items-center justify-center" style={{ color: "var(--terracotta)" }}><Icon name="trash" size={12} /></button>
    </div>
  );
}

function NewAddonRow({ category, onChanged, notify }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  async function add() {
    const p = Number(price || 0);
    if (!name.trim() || Number.isNaN(p)) return notify("ชื่อหรือราคาไม่ถูกต้อง", true);
    const r = await adminAddonsCreate({ name: name.trim(), price: p, category, active: 1 });
    if (r.ok) { setName(""); setPrice(""); setOpen(false); onChanged(); notify("เพิ่ม add-on แล้ว"); } else notify(errText(r), true);
  }
  if (!open) {
    return (
      <div className="px-5 py-2.5">
        <button onClick={() => setOpen(true)} className="text-[12px] brand-fg flex items-center gap-1.5"><Icon name="plus" size={12} />เพิ่มตัวเลือกในหมวดนี้</button>
      </div>
    );
  }
  return (
    <div className="px-5 py-2.5 flex items-center gap-2">
      <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="เช่น ไข่ดาว" className="form-input flex-1" />
      <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="ราคา" className="form-input w-24 text-right font-mono" />
      <button onClick={add} className="w-8 h-8 rounded-lg brand-bg text-white flex items-center justify-center shrink-0"><Icon name="check" size={14} /></button>
      <button onClick={() => setOpen(false)} className="w-8 h-8 rounded-lg btn-soft flex items-center justify-center shrink-0"><Icon name="x" size={14} /></button>
    </div>
  );
}

export default function AddonsAdmin({ notify }) {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("all");
  const load = () => adminAddonsList().then((x) => setItems(Array.isArray(x) ? x : [])).catch(() => {});
  useEffect(() => { load(); }, []);
  const cats = CATEGORIES.filter((c) => filter === "all" || c.id === filter);

  return (
    <>
      <Topbar title="จัดการ Add-on" subtitle="add-ons · grouped by category">
        <Segmented value={filter} onChange={setFilter} options={[
          { id: "all", label: "ทั้งหมด" },
          ...CATEGORIES.map((c) => ({ id: c.id, label: c.th, icon: c.icon })),
        ]} />
      </Topbar>
      <div className="flex-1 overflow-y-auto scrollbar-thin px-8 py-6">
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {cats.map((c) => {
            const list = items.filter((a) => a.category === c.id);
            return (
              <div key={c.id} className="rounded-2xl surface border line overflow-hidden self-start">
                <div className="px-5 py-4 flex items-center gap-3 border-b line">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "var(--paper-2)", color: "var(--mocha)" }}><Icon name={c.icon} size={18} /></div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium ink">Add-on {c.th}</div>
                    <div className="text-[11px] ink-soft font-mono uppercase tracking-wide">{c.en} · {list.length} options · multi-select</div>
                  </div>
                </div>
                <div className="divide-line">
                  {list.map((a) => <AddonRow key={a.id + ":" + a.name + ":" + a.price} a={a} onChanged={load} notify={notify} />)}
                  {list.length === 0 && <div className="px-5 py-4 text-[12px] ink-soft">ยังไม่มีตัวเลือก</div>}
                  <NewAddonRow category={c.id} onChanged={load} notify={notify} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
