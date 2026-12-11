// Admin / POS desktop shell — StreamHome 888 design
import React, { useState } from "react";
import { API } from "../api.js";
import { Icon, Toast, cls } from "../ui.jsx";
import Dashboard from "./admin/Dashboard.jsx";
import PosRegister from "./admin/PosRegister.jsx";
import Orders from "./admin/Orders.jsx";
import MenuAdmin from "./admin/MenuAdmin.jsx";
import AddonsAdmin from "./admin/AddonsAdmin.jsx";
import TablesAdmin from "./admin/TablesAdmin.jsx";
import Reports from "./admin/Reports.jsx";
import Settings from "./admin/Settings.jsx";

const NAV = [
  { id: "dash", th: "ภาพรวม", en: "Dashboard", icon: "chart" },
  { id: "pos", th: "POS หน้าร้าน", en: "POS", icon: "cash" },
  { id: "orders", th: "ออเดอร์", en: "Orders", icon: "bell" },
  { id: "menu", th: "จัดการเมนู", en: "Menu", icon: "menu" },
  { id: "addons", th: "Add-on", en: "Add-ons", icon: "sparkle" },
  { id: "tables", th: "โต๊ะ", en: "Tables", icon: "table" },
  { id: "reports", th: "รายงาน", en: "Reports", icon: "chart" },
  { id: "settings", th: "ตั้งค่า", en: "Settings", icon: "cog" },
];
// In the design, but the backend has no support yet.
const SOON = [
  { id: "members", th: "สมาชิก", en: "Members", icon: "users" },
  { id: "promo", th: "โปรโมชั่น", en: "Promotions", icon: "tag" },
];

// ===== Login =====
function AdminLogin({ onLogin }) {
  const [secret, setSecret] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e?.preventDefault();
    setErr("");
    const s = secret.trim();
    if (!s) { setErr("กรุณากรอก admin secret"); return; }
    setBusy(true);
    try {
      const r = await fetch(`${API}/admin/menu`, { headers: { "X-Admin-Secret": s } });
      if (r.ok) {
        localStorage.setItem("admin_secret", s);
        onLogin();
      } else {
        setErr(`เข้าสู่ระบบไม่สำเร็จ (${r.status})`);
      }
    } catch (ex) {
      setErr("เชื่อมต่อ backend ไม่ได้: " + String(ex));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="absolute inset-0 grid md:grid-cols-2" style={{ background: "var(--cream)" }}>
      <div className="relative hidden md:flex flex-col p-12" style={{ background: "linear-gradient(160deg, #2A1F17 0%, #3A2A1F 60%, #5A3F28 100%)", color: "#F4ECDC" }}>
        <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.3em] opacity-70">
          <span className="w-7 h-7 rounded-full flex items-center justify-center" style={{ background: "#B07A3E", color: "#fff" }}>SH</span>
          StreamHome 888 · admin
        </div>
        <div className="mt-auto">
          <div className="font-display text-[64px] leading-[0.95]" style={{ color: "#E7D3B3" }}>คุมร้าน<br />ทุกอย่าง<br />ในที่เดียว</div>
          <div className="mt-4 max-w-md text-sm opacity-80 leading-relaxed">POS หน้าร้าน · ออเดอร์ · เมนู · โต๊ะ · Add-on · รายงานยอดขาย ทั้งหมดในแดชบอร์ดเดียว ปกป้องด้วย admin secret</div>
        </div>
      </div>

      <div className="flex items-center justify-center px-12">
        <form onSubmit={submit} className="w-full max-w-sm">
          <div className="text-[11px] font-mono uppercase tracking-widest ink-soft">เข้าสู่ระบบ · admin sign in</div>
          <div className="font-display text-[36px] ink leading-tight mt-1">ยินดีต้อนรับกลับ</div>
          <div className="ink-soft text-sm mt-1">โปรดยืนยัน admin secret เพื่อเข้าสู่ระบบ</div>
          <div className="space-y-3 mt-7">
            <div className="rounded-2xl px-3.5 py-1.5 flex items-center gap-2.5" style={{ background: "var(--paper)", border: "1px solid var(--line)" }}>
              <Icon name="lock" size={16} className="ink-soft" />
              <div className="flex-1 min-w-0">
                <div className="text-[10px] uppercase tracking-widest ink-soft font-mono flex items-center justify-between">
                  <span>Admin secret</span><span className="opacity-60 normal-case tracking-normal">X-Admin-Secret</span>
                </div>
                <div className="flex items-center -mt-0.5">
                  <input autoFocus type={show ? "text" : "password"} value={secret} onChange={(e) => setSecret(e.target.value)}
                    placeholder="โทเค็นจากเจ้าของร้าน" className="w-full bg-transparent outline-none py-2 text-sm font-mono" />
                  <button type="button" onClick={() => setShow((s) => !s)} className="ink-soft hover:ink"><Icon name="eye" size={16} /></button>
                </div>
              </div>
            </div>
            {err && <div className="text-[12px]" style={{ color: "var(--terracotta)" }}>{err}</div>}
            <button type="submit" disabled={busy} className="w-full mt-3 rounded-2xl py-3 brand-bg text-white font-medium flex items-center justify-center gap-2 disabled:opacity-60">
              {busy ? "กำลังตรวจสอบ…" : <>เข้าสู่ระบบ <Icon name="arrow-r" size={16} /></>}
            </button>
            <div className="text-[12px] ink-soft text-center mt-1">ลืม admin secret? ติดต่อเจ้าของร้าน</div>
          </div>
        </form>
      </div>
    </div>
  );
}

// ===== Shell =====
function AdminShell({ tab, setTab, onLogout, children }) {
  return (
    <div className="absolute inset-0 grid" style={{ gridTemplateColumns: "232px 1fr", background: "var(--cream)" }}>
      <aside className="flex flex-col border-r line min-h-0" style={{ background: "var(--paper)" }}>
        <div className="px-5 py-5 flex items-center gap-2.5 border-b line">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-display text-lg" style={{ background: "var(--caramel)" }}>S</div>
          <div className="leading-tight">
            <div className="font-display text-[18px] ink">StreamHome</div>
            <div className="text-[10px] font-mono ink-soft uppercase tracking-widest">888 · admin</div>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-0.5">
          {NAV.map((n) => (
            <button key={n.id} onClick={() => setTab(n.id)}
              className={cls("w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition", tab === n.id ? "btn-ink" : "hover:bg-[var(--paper-2)] ink")}>
              <Icon name={n.icon} size={17} />
              <span className="flex-1">{n.th}</span>
              <span className={cls("text-[10px] font-mono opacity-50", tab === n.id && "opacity-80")}>{n.en}</span>
            </button>
          ))}
          <div className="pt-4 pb-1 px-3 text-[10px] font-mono uppercase tracking-widest ink-soft">เร็ว ๆ นี้</div>
          {SOON.map((n) => (
            <div key={n.id} title="ยังไม่มีใน backend" className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm ink-soft opacity-60 cursor-not-allowed">
              <Icon name={n.icon} size={17} />
              <span className="flex-1">{n.th}</span>
              <span className="text-[10px] font-mono opacity-60">soon</span>
            </div>
          ))}
        </nav>
        <div className="border-t line p-3">
          <div className="rounded-xl p-3 surface-2 border line">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full flex items-center justify-center font-medium text-white" style={{ background: "var(--espresso)" }}>เจ</div>
              <div className="flex-1 min-w-0">
                <div className="text-sm ink leading-tight truncate">เจ้าของร้าน</div>
                <div className="text-[10px] font-mono ink-soft">admin · all access</div>
              </div>
              <button onClick={onLogout} title="ออกจากระบบ" className="ink-soft hover:ink p-1.5"><Icon name="logout" size={16} /></button>
            </div>
          </div>
        </div>
      </aside>
      <main className="flex flex-col overflow-hidden min-h-0">{children}</main>
    </div>
  );
}

export default function AdminApp() {
  const [authed, setAuthed] = useState(() => !!localStorage.getItem("admin_secret"));
  const [tab, setTab] = useState(() => localStorage.getItem("sh_admin_tab") || "dash");
  const [toast, setToast] = useState(null);
  const go = (t) => { setTab(t); localStorage.setItem("sh_admin_tab", t); };
  const notify = (text, error = false) => setToast({ text, error });

  if (!authed) return <AdminLogin onLogin={() => setAuthed(true)} />;

  return (
    <>
      <AdminShell tab={tab} setTab={go} onLogout={() => { localStorage.removeItem("admin_secret"); setAuthed(false); }}>
        {tab === "dash" && <Dashboard go={go} />}
        {tab === "pos" && <PosRegister notify={notify} go={go} />}
        {tab === "orders" && <Orders notify={notify} />}
        {tab === "menu" && <MenuAdmin notify={notify} />}
        {tab === "addons" && <AddonsAdmin notify={notify} />}
        {tab === "tables" && <TablesAdmin notify={notify} />}
        {tab === "reports" && <Reports notify={notify} />}
        {tab === "settings" && <Settings notify={notify} />}
      </AdminShell>
      <Toast msg={toast} onDone={() => setToast(null)} />
    </>
  );
}
