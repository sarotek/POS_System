import React, { useEffect, useRef, useState } from "react";
import { adminCreateMenu, adminDeleteMenu, adminListMenu, adminPatchMenu, adminUploadMedia } from "../../api.js";
import { CATEGORIES, FoodImage, FormRow, Icon, Modal, Segmented, THB, Topbar, catInfo, catOf, cls, errText, mediaSrc } from "../../ui.jsx";

function MenuEditor({ item, onClose, onSaved, notify }) {
  const isNew = !item.id;
  const [name, setName] = useState(item.name || "");
  const [price, setPrice] = useState(item.price ?? "");
  const [cat, setCat] = useState(item.id ? catOf(item) : "FOOD");
  const [station, setStation] = useState(item.station || "KITCHEN");
  const [active, setActive] = useState(item.active ?? 1);
  // undefined = unchanged, "" = remove, "file.jpg" = new upload
  const [imagePath, setImagePath] = useState(undefined);
  const [preview, setPreview] = useState(mediaSrc(item.image_url));
  const [saving, setSaving] = useState(false);
  const fileRef = useRef();

  async function upload(f) {
    if (!f) return;
    const up = await adminUploadMedia(f);
    if (up.ok) { setImagePath(up.path); setPreview(mediaSrc(up.url)); }
    else notify(errText(up), true);
  }

  async function save() {
    const p = Number(price);
    if (!name.trim()) return notify("กรุณาใส่ชื่อเมนู", true);
    if (price === "" || Number.isNaN(p) || p < 0) return notify("ราคาไม่ถูกต้อง", true);
    setSaving(true);
    const payload = { name: name.trim(), price: p, category: cat, station, active };
    if (imagePath !== undefined) payload.image_path = imagePath;
    const r = isNew ? await adminCreateMenu({ ...payload, image_path: imagePath || null }) : await adminPatchMenu(item.id, payload);
    setSaving(false);
    if (r.ok) { notify(isNew ? "เพิ่มเมนูแล้ว" : "บันทึกแล้ว"); onSaved(); }
    else notify(errText(r), true);
  }

  async function del() {
    if (!confirm(`ลบเมนู "${item.name}" ?`)) return;
    const r = await adminDeleteMenu(item.id);
    if (r.ok) { notify("ลบเมนูแล้ว"); onSaved(); } else notify(errText(r), true);
  }

  return (
    <Modal subtitle={isNew ? "add new menu" : "edit menu"} title={isNew ? "เพิ่มเมนูใหม่" : "แก้ไขเมนู"} onClose={onClose}
      footer={<>
        {!isNew ? <button onClick={del} className="text-sm ink-soft hover:text-[var(--terracotta)] flex items-center gap-1.5"><Icon name="trash" size={14} />ลบเมนูนี้</button> : <span />}
        <div className="flex gap-2">
          <button onClick={onClose} className="btn-soft rounded-xl px-4 py-2 text-sm">ยกเลิก</button>
          <button onClick={save} disabled={saving} className="brand-bg text-white rounded-xl px-4 py-2 text-sm disabled:opacity-50">บันทึก</button>
        </div>
      </>}>
      <div className="grid grid-cols-2 gap-5">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-widest ink-soft mb-2">รูปเมนู</div>
          <div onClick={() => fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files?.[0]); }}
            className="rounded-2xl overflow-hidden border-2 border-dashed line aspect-[4/3] flex flex-col items-center justify-center img-ph cursor-pointer relative">
            {preview ? <img src={preview} alt="" className="absolute inset-0 w-full h-full object-cover" /> : (
              <>
                <Icon name="img" size={32} className="ink-soft mb-2" />
                <div className="text-sm ink">ลาก & วาง หรือคลิกอัปโหลด</div>
                <div className="text-[11px] ink-soft">JPG / PNG / WEBP</div>
              </>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
          <div className="flex gap-2 mt-2">
            <button onClick={() => fileRef.current?.click()} className="px-3 py-1.5 rounded-full btn-ink text-xs">เลือกไฟล์…</button>
            {preview && <button onClick={() => { setImagePath(""); setPreview(null); }} className="px-3 py-1.5 rounded-full btn-soft text-xs">ลบรูป</button>}
          </div>
        </div>
        <div className="space-y-3">
          <FormRow label="ชื่อเมนู"><input value={name} onChange={(e) => setName(e.target.value)} className="form-input" /></FormRow>
          <FormRow label="ราคา (฿)"><input type="number" min="0" value={price} onChange={(e) => setPrice(e.target.value)} className="form-input font-mono" /></FormRow>
          <FormRow label="หมวดหมู่">
            <div className="flex gap-2">
              {CATEGORIES.map((c) => (
                <button type="button" key={c.id} onClick={() => { setCat(c.id); if (isNew) setStation(c.id === "DRINK" ? "BAR" : "KITCHEN"); }}
                  className={cls("flex-1 px-3 py-2 rounded-xl text-sm border", cat === c.id ? "btn-ink" : "btn-soft")}>{c.th}</button>
              ))}
            </div>
          </FormRow>
          <FormRow label="ส่งตั๋วไปที่">
            <div className="flex gap-2">
              {[{ id: "KITCHEN", th: "ครัว · KITCHEN" }, { id: "BAR", th: "บาร์ · BAR" }].map((s) => (
                <button type="button" key={s.id} onClick={() => setStation(s.id)} className={cls("flex-1 px-3 py-2 rounded-xl text-sm border", station === s.id ? "btn-ink" : "btn-soft")}>{s.th}</button>
              ))}
            </div>
          </FormRow>
          <FormRow label="สถานะ">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!active} onChange={(e) => setActive(e.target.checked ? 1 : 0)} />เปิดขาย (แสดงในเมนูลูกค้าและ POS)</label>
          </FormRow>
        </div>
      </div>
    </Modal>
  );
}

export default function MenuAdmin({ notify }) {
  const [menu, setMenu] = useState([]);
  const [cat, setCat] = useState("all");
  const [edit, setEdit] = useState(null);

  const load = () => adminListMenu().then((m) => setMenu(Array.isArray(m) ? m : [])).catch(() => {});
  useEffect(() => { load(); }, []);

  const list = menu.filter((m) => cat === "all" || catOf(m) === cat);

  async function toggle(m) {
    const r = await adminPatchMenu(m.id, { active: m.active ? 0 : 1 });
    if (r.ok) load(); else notify(errText(r), true);
  }

  return (
    <>
      <Topbar title="จัดการเมนู" subtitle="menu management">
        <Segmented value={cat} onChange={setCat} options={[
          { id: "all", label: `ทั้งหมด ${menu.length}` },
          ...CATEGORIES.map((c) => ({ id: c.id, label: c.th, icon: c.icon })),
        ]} />
        <button onClick={() => setEdit({})} className="brand-bg text-white rounded-xl px-3 py-2 text-sm flex items-center gap-1.5"><Icon name="plus" size={14} />เพิ่มเมนู</button>
      </Topbar>

      <div className="flex-1 overflow-y-auto scrollbar-thin px-8 py-6">
        <div className="rounded-2xl surface border line overflow-hidden">
          <table className="w-full text-sm">
            <thead style={{ background: "var(--paper-2)" }}>
              <tr className="text-left ink-soft text-[11px] font-mono uppercase tracking-widest">
                <th className="px-5 py-3 w-16">รูป</th>
                <th className="px-2 py-3">เมนู</th>
                <th className="px-2 py-3">หมวด</th>
                <th className="px-2 py-3">สถานี</th>
                <th className="px-2 py-3 text-right">ราคา</th>
                <th className="px-2 py-3">สถานะ</th>
                <th className="px-5 py-3 w-28 text-right">การจัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-line">
              {list.map((m) => (
                <tr key={m.id} className={cls("hover:bg-[var(--paper-2)]", !m.active && "opacity-60")}>
                  <td className="px-5 py-3"><FoodImage item={m} className="w-12 h-12 rounded-lg" /></td>
                  <td className="px-2 py-3">
                    <div className="ink font-medium">{m.name}</div>
                    <div className="text-[11px] ink-soft font-mono">#{m.id}</div>
                  </td>
                  <td className="px-2 py-3"><span className="text-[11px] uppercase font-mono px-2 py-0.5 rounded-full chip">{catInfo(catOf(m)).en}</span></td>
                  <td className="px-2 py-3 ink-soft text-[12px] font-mono">{m.station}</td>
                  <td className="px-2 py-3 text-right font-mono ink">{THB(m.price)}</td>
                  <td className="px-2 py-3">
                    <button onClick={() => toggle(m)} className={cls("text-[11px] px-2 py-0.5 rounded-full font-medium", m.active ? "bg-[#D7E6CB] text-[#3C6131]" : "bg-[#F2D1CE] text-[#7B3838]")}>
                      {m.active ? "เปิดขาย" : "ปิดขาย"}
                    </button>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="inline-flex gap-1">
                      <button onClick={() => setEdit(m)} className="w-8 h-8 rounded-lg btn-soft flex items-center justify-center"><Icon name="pencil" size={14} /></button>
                      <button onClick={async () => { if (!confirm(`ลบเมนู "${m.name}" ?`)) return; const r = await adminDeleteMenu(m.id); if (r.ok) load(); else notify(errText(r), true); }}
                        className="w-8 h-8 rounded-lg btn-soft flex items-center justify-center" style={{ color: "var(--terracotta)" }}><Icon name="trash" size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {list.length === 0 && <div className="text-center py-12 ink-soft text-sm">ยังไม่มีเมนูในหมวดนี้</div>}
        </div>
      </div>

      {edit && <MenuEditor item={edit} notify={notify} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} />}
    </>
  );
}
