import React, { useEffect, useState } from "react";
import { adminCreateTable, adminDeleteTable, adminListTables, adminPatchTable } from "../../api.js";
import { Icon, Modal, QrCode, TableStatusDot, Topbar, errText } from "../../ui.jsx";

export const tableUrl = (t) => `${window.location.origin}/?table=${encodeURIComponent(t.token)}`;

function QrCard({ t, size = 170 }) {
  return (
    <div className="rounded-2xl p-4 text-center border" style={{ background: "#fff", borderColor: "#ddd", breakInside: "avoid" }}>
      <div className="font-display text-2xl" style={{ color: "#251A12" }}>โต๊ะ {t.name}</div>
      <div className="text-[11px] mb-2" style={{ color: "#6B5240" }}>สแกนเพื่อสั่งอาหาร · Scan to order</div>
      <div className="flex justify-center"><QrCode value={tableUrl(t)} size={size} /></div>
      <div className="mt-2 text-[10px] font-mono" style={{ color: "#6B5240" }}>StreamHome 888</div>
    </div>
  );
}

function TableEditor({ t, onClose, onSaved, notify }) {
  const [name, setName] = useState(t.name);
  async function save() {
    const r = await adminPatchTable(t.id, { name: name.trim() });
    if (r.ok) { notify("บันทึกแล้ว"); onSaved(); } else notify(errText(r), true);
  }
  async function regen() {
    if (!confirm("สร้าง QR ใหม่? QR เดิมที่พิมพ์ไว้จะใช้ไม่ได้")) return;
    const r = await adminPatchTable(t.id, { regen_token: true });
    if (r.ok) { notify("สร้าง QR ใหม่แล้ว"); onSaved(); } else notify(errText(r), true);
  }
  async function del() {
    if (!confirm(`ลบโต๊ะ "${t.name}" ?`)) return;
    const r = await adminDeleteTable(t.id);
    if (r.ok) { notify("ลบโต๊ะแล้ว"); onSaved(); } else notify(errText(r), true);
  }
  return (
    <Modal subtitle="edit table" title={`โต๊ะ ${t.name}`} onClose={onClose} maxWidth="max-w-lg"
      footer={<>
        <button onClick={del} className="text-sm ink-soft hover:text-[var(--terracotta)] flex items-center gap-1.5"><Icon name="trash" size={14} />ลบโต๊ะ</button>
        <div className="flex gap-2">
          <button onClick={onClose} className="btn-soft rounded-xl px-4 py-2 text-sm">ยกเลิก</button>
          <button onClick={save} className="brand-bg text-white rounded-xl px-4 py-2 text-sm">บันทึก</button>
        </div>
      </>}>
      <div className="space-y-4">
        <label className="block">
          <div className="text-[11px] font-mono uppercase tracking-widest ink-soft mb-1">ชื่อโต๊ะ</div>
          <input value={name} onChange={(e) => setName(e.target.value)} className="form-input" />
        </label>
        <div>
          <div className="text-[11px] font-mono uppercase tracking-widest ink-soft mb-1">ลิงก์ QR</div>
          <div className="form-input font-mono text-xs break-all">{tableUrl(t)}</div>
        </div>
        <button onClick={regen} className="btn-soft rounded-xl px-3 py-2 text-sm flex items-center gap-1.5"><Icon name="refresh" size={14} />สร้าง QR ใหม่ (regen token)</button>
      </div>
    </Modal>
  );
}

export default function TablesAdmin({ notify }) {
  const [tables, setTables] = useState([]);
  const [newName, setNewName] = useState("");
  const [edit, setEdit] = useState(null);
  const [printing, setPrinting] = useState(null); // array of tables

  const load = () => adminListTables().then((t) => setTables(Array.isArray(t) ? t : [])).catch(() => {});
  useEffect(() => { load(); }, []);

  async function add() {
    const name = newName.trim();
    if (!name) return notify("ใส่ชื่อโต๊ะก่อน", true);
    const r = await adminCreateTable(name);
    if (r.ok) { setNewName(""); load(); notify(`เพิ่มโต๊ะ ${name}`); } else notify(errText(r), true);
  }

  const busy = tables.filter((t) => t.open_order_id).length;

  return (
    <>
      <Topbar title="จัดการโต๊ะ" subtitle="tables & QR codes">
        <button onClick={() => setPrinting(tables)} className="btn-soft rounded-xl px-3 py-2 text-sm flex items-center gap-1.5"><Icon name="print" size={14} />พิมพ์ QR ทุกโต๊ะ</button>
        <div className="flex items-center gap-2">
          <input value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder="ชื่อโต๊ะใหม่ เช่น A1" className="form-input w-44" />
          <button onClick={add} className="brand-bg text-white rounded-xl px-3 py-2 text-sm flex items-center gap-1.5 shrink-0"><Icon name="plus" size={14} />เพิ่มโต๊ะ</button>
        </div>
      </Topbar>

      <div className="flex-1 overflow-y-auto scrollbar-thin px-8 py-6">
        <div className="flex items-center justify-between mb-3">
          <div className="font-display text-lg ink">โต๊ะทั้งหมด</div>
          <div className="text-[11px] font-mono ink-soft">{tables.length} โต๊ะ · {tables.length - busy} ว่าง</div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 2xl:grid-cols-6 gap-3">
          {tables.map((t) => (
            <div key={t.id} className="rounded-2xl surface border line overflow-hidden">
              <div className="p-3 flex items-start justify-between">
                <div className="min-w-0">
                  <div className="font-display text-2xl ink leading-none truncate">{t.name}</div>
                  <div className="text-[11px] ink-soft mt-1 font-mono">#{t.id}</div>
                </div>
                <TableStatusDot busy={!!t.open_order_id} />
              </div>
              <div className="px-3 pb-3">
                <div className="rounded-lg flex items-center justify-center p-1.5" style={{ background: "#fff", border: "1px solid var(--line)" }}>
                  <QrCode value={tableUrl(t)} size={96} />
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px]">
                  <span className="ink-soft">{t.open_order_id ? `เปิด #${t.open_order_id}` : "ว่าง"}</span>
                  <div className="flex gap-1">
                    <button title="แก้ไข" onClick={() => setEdit(t)} className="w-6 h-6 rounded-md btn-soft flex items-center justify-center"><Icon name="pencil" size={11} /></button>
                    <button title="พิมพ์ QR" onClick={() => setPrinting([t])} className="w-6 h-6 rounded-md btn-soft flex items-center justify-center"><Icon name="print" size={11} /></button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
        {tables.length === 0 && <div className="text-center py-16 ink-soft text-sm">ยังไม่มีโต๊ะ</div>}
      </div>

      {edit && <TableEditor t={edit} notify={notify} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} />}
      {printing && (
        <Modal subtitle="print QR" title={printing.length > 1 ? "QR ทุกโต๊ะ" : `QR โต๊ะ ${printing[0].name}`} onClose={() => setPrinting(null)} maxWidth="max-w-4xl"
          footer={<>
            <span className="text-[12px] ink-soft">QR ลิงก์ไปที่ {window.location.origin}</span>
            <button onClick={() => window.print()} className="brand-bg text-white rounded-xl px-4 py-2 text-sm flex items-center gap-2"><Icon name="print" size={14} />พิมพ์</button>
          </>}>
          <div className={"print-area grid gap-4 " + (printing.length > 1 ? "grid-cols-3" : "grid-cols-1 w-[260px] mx-auto")}>
            {printing.map((t) => <QrCard key={t.id} t={t} />)}
          </div>
        </Modal>
      )}
    </>
  );
}
