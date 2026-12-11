// Shared UI kit for the StreamHome 888 design
import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { API } from "./api.js";

// ===== helpers =====
export const THB = (n) => "฿" + Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 });
export const cls = (...xs) => xs.filter(Boolean).join(" ");

export const CATEGORIES = [
  { id: "FOOD", th: "อาหาร", en: "Food", icon: "food", glyph: "🍚" },
  { id: "DRINK", th: "เครื่องดื่ม", en: "Drink", icon: "coffee", glyph: "☕" },
  { id: "SNACK", th: "ของว่าง", en: "Snack", icon: "snack", glyph: "🥐" },
];
export const catOf = (m) => m?.category || (m?.station === "KITCHEN" ? "FOOD" : "DRINK");
export const catInfo = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[0];

export const mediaSrc = (u) => {
  if (!u) return null;
  return u.startsWith("http") ? u : `${API}${u}`;
};

// ===== Inline SVG icon set =====
export function Icon({ name, size = 18, stroke = 1.7, className = "" }) {
  const common = {
    width: size, height: size, viewBox: "0 0 24 24", fill: "none",
    stroke: "currentColor", strokeWidth: stroke, strokeLinecap: "round", strokeLinejoin: "round", className,
  };
  switch (name) {
    case "cart": return <svg {...common}><path d="M3 4h2l2.4 11.3a2 2 0 0 0 2 1.7h7.6a2 2 0 0 0 2-1.5L21 8H6" /><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /></svg>;
    case "plus": return <svg {...common}><path d="M12 5v14M5 12h14" /></svg>;
    case "minus": return <svg {...common}><path d="M5 12h14" /></svg>;
    case "x": return <svg {...common}><path d="M6 6l12 12M18 6L6 18" /></svg>;
    case "check": return <svg {...common}><path d="M5 12l5 5L20 7" /></svg>;
    case "chev-l": return <svg {...common}><path d="M15 6l-6 6 6 6" /></svg>;
    case "chev-r": return <svg {...common}><path d="M9 6l6 6-6 6" /></svg>;
    case "search": return <svg {...common}><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></svg>;
    case "home": return <svg {...common}><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" /></svg>;
    case "menu": return <svg {...common}><path d="M4 6h16M4 12h16M4 18h16" /></svg>;
    case "qr": return <svg {...common}><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM21 14v3M14 21h7M17 17h4v4" /></svg>;
    case "user": return <svg {...common}><circle cx="12" cy="8" r="4" /><path d="M3 21a9 9 0 0 1 18 0" /></svg>;
    case "users": return <svg {...common}><circle cx="9" cy="8" r="4" /><path d="M2 21a7 7 0 0 1 14 0" /><circle cx="17" cy="9" r="3" /><path d="M16 21a5 5 0 0 1 6-5" /></svg>;
    case "bell": return <svg {...common}><path d="M18 16V11a6 6 0 1 0-12 0v5l-2 3h16z" /><path d="M10 21a2 2 0 0 0 4 0" /></svg>;
    case "cog": return <svg {...common}><circle cx="12" cy="12" r="3" /><path d="M19 12a7 7 0 0 0-.2-1.6l2-1.5-2-3.4-2.3 1a7 7 0 0 0-2.8-1.6L13 2.5h-2l-.7 2.4a7 7 0 0 0-2.8 1.6l-2.3-1-2 3.4 2 1.5A7 7 0 0 0 5 12c0 .55.06 1.08.2 1.6l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 2.8 1.6l.7 2.4h2l.7-2.4a7 7 0 0 0 2.8-1.6l2.3 1 2-3.4-2-1.5c.14-.52.2-1.05.2-1.6z" /></svg>;
    case "chart": return <svg {...common}><path d="M4 20V8M10 20V4M16 20v-7M22 20H2" /></svg>;
    case "table": return <svg {...common}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18M12 5v14" /></svg>;
    case "tag": return <svg {...common}><path d="M3 12V4h8l10 10-8 8z" /><circle cx="7.5" cy="7.5" r="1.5" /></svg>;
    case "coffee": return <svg {...common}><path d="M3 8h14v6a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z" /><path d="M17 10h2a2 2 0 0 1 0 4h-2M7 4c0 1-1 1-1 2s1 1 1 2M11 4c0 1-1 1-1 2s1 1 1 2" /></svg>;
    case "food": return <svg {...common}><path d="M3 11h18M5 11v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7M8 11V8a4 4 0 0 1 8 0v3" /></svg>;
    case "snack": return <svg {...common}><path d="M4 9c2-4 14-4 16 0M5 9l1.5 11h11L19 9" /></svg>;
    case "pencil": return <svg {...common}><path d="M4 20h4l11-11-4-4L4 16zM14 6l4 4" /></svg>;
    case "trash": return <svg {...common}><path d="M4 7h16M9 7V4h6v3M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13M10 11v7M14 11v7" /></svg>;
    case "img": return <svg {...common}><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="M21 16l-5-5-9 9" /></svg>;
    case "print": return <svg {...common}><path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5h20v5a2 2 0 0 1-2 2h-2M6 14h12v7H6z" /></svg>;
    case "cash": return <svg {...common}><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="3" /><path d="M5 9v.01M19 15v.01" /></svg>;
    case "qr-pay": return <svg {...common}><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h7v7h-7z" /></svg>;
    case "clock": return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
    case "download": return <svg {...common}><path d="M12 4v12M6 12l6 6 6-6M4 20h16" /></svg>;
    case "logout": return <svg {...common}><path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M9 12h12M15 8l4 4-4 4" /></svg>;
    case "dot": return <svg {...common}><circle cx="12" cy="12" r="4" /></svg>;
    case "sparkle": return <svg {...common}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l3 3M15 15l3 3M6 18l3-3M15 9l3-3" /></svg>;
    case "stamp": return <svg {...common}><path d="M5 21h14M9 17h6M12 3a4 4 0 0 0-4 4c0 2 2 3 2 5v2h4v-2c0-2 2-3 2-5a4 4 0 0 0-4-4z" /></svg>;
    case "arrow-r": return <svg {...common}><path d="M5 12h14M13 5l7 7-7 7" /></svg>;
    case "lock": return <svg {...common}><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>;
    case "eye": return <svg {...common}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>;
    case "refresh": return <svg {...common}><path d="M20 11a8 8 0 0 0-14.8-4M4 4v4h4M4 13a8 8 0 0 0 14.8 4M20 20v-4h-4" /></svg>;
    case "star": return <svg {...common}><path d="M12 3l2.7 6 6.3.6-4.8 4.4 1.5 6.5L12 17l-5.7 3.5L7.8 14 3 9.6 9.3 9z" /></svg>;
    default: return <svg {...common}><circle cx="12" cy="12" r="9" /></svg>;
  }
}

// ===== Food photo (real image if uploaded, warm placeholder otherwise) =====
const PALETTES = [["#E7C28A", "#B07A3E"], ["#D6A879", "#8A5C2A"], ["#C9B79A", "#7A5A3A"], ["#E0BE96", "#9A6E3A"]];
export function FoodImage({ item, className = "", label }) {
  const src = mediaSrc(item?.image_url);
  if (src) {
    return (
      <div className={cls("relative overflow-hidden", className)} style={{ background: "var(--paper-2)" }}>
        <img src={src} alt="" className="absolute inset-0 w-full h-full object-cover" />
      </div>
    );
  }
  const [a, b] = PALETTES[(Number(item?.id) || 0) % PALETTES.length];
  const glyph = catInfo(catOf(item)).glyph;
  return (
    <div className={cls("relative flex items-center justify-center overflow-hidden", className)}
      style={{ background: `radial-gradient(120% 80% at 30% 20%, ${a}, ${b})` }}>
      <div className="absolute inset-0 opacity-20"
        style={{ background: "repeating-linear-gradient(45deg, rgba(255,255,255,.5) 0 2px, transparent 2px 14px)" }} />
      {label && (
        <div className="absolute bottom-1.5 left-2 right-2 text-[10px] font-mono uppercase tracking-wider text-white/75 truncate">{label}</div>
      )}
      <div className="text-4xl drop-shadow-sm select-none">{glyph}</div>
    </div>
  );
}

// ===== Real QR code =====
export function QrCode({ value, size = 160, className = "" }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!value) return;
    QRCode.toDataURL(value, { margin: 1, width: size * 2, color: { dark: "#1a120a", light: "#ffffff" } })
      .then(setUrl).catch(() => setUrl(""));
  }, [value, size]);
  return url
    ? <img src={url} width={size} height={size} alt="QR" className={cls("rounded-lg", className)} />
    : <div style={{ width: size, height: size }} className="rounded-lg img-ph" />;
}

// ===== Status =====
export const KITCHEN = [
  { id: "PENDING", th: "รอยืนยัน", en: "Pending", cls: "text-[#8A5C2A] bg-[#FBE9CC]", tone: "#FBE9CC" },
  { id: "COOKING", th: "กำลังทำ", en: "Cooking", cls: "text-[#9A4E1F] bg-[#FAD9C7]", tone: "#FAD9C7" },
  { id: "READY", th: "พร้อมเสิร์ฟ", en: "Ready", cls: "text-[#3C6131] bg-[#D7E6CB]", tone: "#D7E6CB" },
  { id: "SERVED", th: "เสิร์ฟแล้ว", en: "Served", cls: "text-[#3A2A1F] bg-[#E7D3B3]", tone: "#E7D3B3" },
];
export const kitchenIdx = (s) => Math.max(0, KITCHEN.findIndex((k) => k.id === (s || "PENDING")));
// The order's stage is its least advanced item.
export const orderStage = (items = []) =>
  items.length ? KITCHEN[Math.min(...items.map((i) => kitchenIdx(i.kitchen_status)))].id : "SERVED";
export function StatusPill({ status }) {
  const k = KITCHEN[kitchenIdx(status)];
  return (
    <span className={cls("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap", k.cls)}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" />{k.th}
    </span>
  );
}
export function TableStatusDot({ busy }) {
  return <span className="inline-block w-2 h-2 rounded-full" style={{ background: busy ? "#C9603A" : "#6B8E5A" }} />;
}
export function OpenPill({ busy }) {
  return busy
    ? <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium text-[#9A4E1F] bg-[#FAD9C7]"><span className="w-1.5 h-1.5 rounded-full bg-current" />มีออเดอร์เปิด</span>
    : <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium text-[#3C6131] bg-[#D7E6CB]"><span className="w-1.5 h-1.5 rounded-full bg-current" />ว่าง</span>;
}

// ===== Charts =====
export function BarChart({ data, accessor = (d) => d.total, label = (d) => d.label, w = 720, h = 220 }) {
  if (!data?.length) return null;
  const max = Math.max(1, ...data.map(accessor));
  const slot = (w - 24) / data.length;
  const bw = Math.max(4, slot - 8);
  return (
    <svg viewBox={`0 0 ${w} ${h + 30}`} width="100%" height={h + 30} preserveAspectRatio="none">
      {[0.25, 0.5, 0.75, 1].map((t, i) => (
        <line key={i} x1="0" x2={w} y1={h - h * t} y2={h - h * t} stroke="var(--line)" strokeDasharray="3 4" strokeWidth="1" />
      ))}
      {data.map((d, i) => {
        const x = 12 + i * slot;
        const v = accessor(d);
        const bh = (v / max) * (h - 20);
        const isMax = v === max && v > 0;
        return (
          <g key={i}>
            <title>{`${label(d)}: ${THB(v)}`}</title>
            <rect x={x} y={h - bh} width={bw} height={Math.max(bh, 0)} rx="3" fill={isMax ? "var(--caramel)" : "var(--latte)"} />
            <text x={x + bw / 2} y={h + 18} textAnchor="middle" fontSize="11" fill="var(--mocha)" fontFamily="JetBrains Mono">{label(d)}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function Donut({ parts }) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  let acc = 0;
  const R = 60, C = 2 * Math.PI * R;
  return (
    <div className="flex items-center gap-5">
      <svg width="150" height="150" viewBox="0 0 160 160" className="-rotate-90 shrink-0">
        <circle cx="80" cy="80" r={R} fill="none" stroke="var(--paper-2)" strokeWidth="18" />
        {total > 0 && parts.map((p, i) => {
          const len = (p.value / total) * C;
          const off = -((acc / total) * C);
          acc += p.value;
          return <circle key={i} cx="80" cy="80" r={R} fill="none" stroke={p.color} strokeWidth="18" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={off} />;
        })}
      </svg>
      <div className="space-y-2 flex-1 min-w-0">
        {parts.map((p) => (
          <div key={p.id} className="flex items-center gap-2 text-sm">
            <span className="w-3 h-3 rounded shrink-0" style={{ background: p.color }} />
            <span className="ink">{p.label}</span>
            <span className="ml-auto font-mono ink">{total > 0 ? Math.round((p.value / total) * 100) : 0}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ===== Admin layout pieces =====
export function Topbar({ title, subtitle, children }) {
  return (
    <div className="px-8 py-5 flex flex-wrap items-center gap-4 border-b line" style={{ background: "var(--paper)" }}>
      <div>
        <div className="text-[11px] font-mono uppercase tracking-widest ink-soft">{subtitle}</div>
        <div className="font-display text-[28px] ink leading-tight">{title}</div>
      </div>
      <div className="ml-auto flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}

export function StatCard({ label, value, sub, icon, accent }) {
  return (
    <div className="rounded-2xl p-5 surface border line">
      <div className="flex items-start justify-between">
        <div className="text-[11px] font-mono uppercase tracking-widest ink-soft">{label}</div>
        {icon && (
          <div className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: accent || "var(--paper-2)", color: accent ? "#fff" : "var(--mocha)" }}>
            <Icon name={icon} size={16} />
          </div>
        )}
      </div>
      <div className="mt-2 font-display text-[32px] ink leading-none">{value}</div>
      {sub && <div className="mt-2 text-[12px] ink-soft">{sub}</div>}
    </div>
  );
}

export function FormRow({ label, children }) {
  return (
    <label className="block">
      <div className="text-[11px] font-mono uppercase tracking-widest ink-soft mb-1">{label}</div>
      {children}
    </label>
  );
}

export function Modal({ subtitle, title, onClose, children, footer, maxWidth = "max-w-2xl" }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-8 fade-in" style={{ background: "rgba(26,20,14,.45)" }} onMouseDown={onClose}>
      <div className={cls("w-full rounded-3xl surface border line overflow-hidden slide-up flex flex-col", maxWidth)}
        style={{ maxHeight: "90vh" }} onMouseDown={(e) => e.stopPropagation()}>
        <div className="px-6 py-4 border-b line flex items-center justify-between">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-widest ink-soft">{subtitle}</div>
            <div className="font-display text-xl ink">{title}</div>
          </div>
          <button onClick={onClose} className="w-9 h-9 rounded-full flex items-center justify-center btn-soft"><Icon name="x" size={16} /></button>
        </div>
        <div className="flex-1 overflow-y-auto scrollbar-thin p-6">{children}</div>
        {footer && <div className="px-6 py-4 border-t line flex items-center justify-between gap-2" style={{ background: "var(--paper-2)" }}>{footer}</div>}
      </div>
    </div>
  );
}

export function Toast({ msg, onDone }) {
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(onDone, 3200);
    return () => clearTimeout(t);
  }, [msg]);
  if (!msg) return null;
  const isErr = typeof msg === "object" && msg.error;
  const text = typeof msg === "object" ? msg.text : msg;
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] rounded-2xl px-4 py-3 text-sm shadow-xl slide-up flex items-center gap-2"
      style={{ background: isErr ? "var(--terracotta)" : "var(--espresso)", color: "var(--paper)" }}>
      <Icon name={isErr ? "x" : "check"} size={16} />{text}
    </div>
  );
}

export const errText = (r) => {
  if (!r) return "เกิดข้อผิดพลาด";
  if (typeof r.detail === "string") return r.detail;
  if (r.detail) return JSON.stringify(r.detail);
  return JSON.stringify(r);
};

export function Segmented({ value, onChange, options }) {
  return (
    <div className="flex items-center gap-1.5">
      {options.map((o) => (
        <button key={o.id} onClick={() => onChange(o.id)}
          className={cls("px-3 py-1.5 rounded-full text-sm flex items-center gap-1.5", value === o.id ? "chip-active" : "chip")}>
          {o.icon && <Icon name={o.icon} size={13} />}{o.label}
        </button>
      ))}
    </div>
  );
}
