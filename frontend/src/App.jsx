import React, { useState } from "react";
import CustomerApp from "./pages/Customer.jsx";
import AdminApp from "./pages/AdminApp.jsx";
import { cls } from "./ui.jsx";

const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : new URLSearchParams();
// A table QR code opens the app with ?table=<token>: go straight to the customer menu.
const qrToken = params.get("table") || "";

function ViewSwitcher({ view, onChange }) {
  return (
    <div className="inline-flex p-1 rounded-full" style={{ background: "var(--paper)", border: "1px solid var(--line)" }}>
      {[
        { id: "customer", th: "ลูกค้า · QR Order", en: "Customer" },
        { id: "admin", th: "หน้าร้าน · แอดมิน", en: "POS / Admin" },
      ].map((v) => (
        <button key={v.id} onClick={() => onChange(v.id)}
          className={cls("px-4 py-1.5 rounded-full text-sm transition flex items-center gap-1.5", view === v.id ? "btn-ink" : "ink-soft hover:ink")}>
          <span>{v.th}</span> <span className="opacity-50 text-xs font-mono hidden sm:inline">{v.en}</span>
        </button>
      ))}
    </div>
  );
}

function TopBanner({ view, setView }) {
  return (
    <div className="px-6 py-3 flex items-center gap-4 border-b line shrink-0" style={{ background: "var(--paper)" }}>
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-display text-lg" style={{ background: "var(--caramel)" }}>S</div>
        <div className="leading-tight">
          <div className="font-display text-[17px] ink">StreamHome 888</div>
          <div className="text-[10px] font-mono ink-soft uppercase tracking-widest">point of sale</div>
        </div>
      </div>
      <div className="hidden lg:flex items-center gap-2 ml-4 text-[11px] ink-soft">
        <span className="w-2 h-2 rounded-full pulse-soft" style={{ background: "var(--sage)" }} />
        live · เชื่อมต่อกับครัวและร้านแล้ว
      </div>
      <div className="ml-auto"><ViewSwitcher view={view} onChange={setView} /></div>
    </div>
  );
}

export default function App() {
  const [view, setView] = useState(() => (qrToken ? "customer" : localStorage.getItem("sh_view") || "customer"));
  const changeView = (v) => { setView(v); localStorage.setItem("sh_view", v); };

  // Guests who scanned a table QR get the bare mobile ordering app.
  if (qrToken) {
    return <div className="fixed inset-0"><CustomerApp initialToken={qrToken} /></div>;
  }

  return (
    <div className="fixed inset-0 flex flex-col" style={{ background: "var(--cream)" }}>
      <TopBanner view={view} setView={changeView} />
      {view === "customer" ? (
        <div className="flex-1 flex items-center justify-center overflow-auto p-6">
          <div className="relative shrink-0 rounded-[44px] p-2.5"
            style={{ background: "linear-gradient(160deg, #1a140e, #2A1F17)", boxShadow: "0 30px 60px -20px rgba(26,20,14,.45), 0 8px 20px -8px rgba(26,20,14,.25)" }}>
            <div className="relative overflow-hidden rounded-[36px]" style={{ width: 390, height: "min(800px, calc(100vh - 140px))", background: "var(--paper)" }}>
              <CustomerApp />
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 relative"><AdminApp /></div>
      )}
    </div>
  );
}
