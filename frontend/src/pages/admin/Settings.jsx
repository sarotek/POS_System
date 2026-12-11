import React, { useEffect, useState } from "react";
import { adminGetSettings, adminPatchSettings } from "../../api.js";
import { Icon, QrCode, Topbar, errText } from "../../ui.jsx";
import { cleanPromptPayId, formatPromptPayId, isValidPromptPayId, promptPayPayload } from "../../promptpay.js";

export default function Settings({ notify }) {
  const [ppId, setPpId] = useState("");
  const [ppName, setPpName] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    adminGetSettings().then((s) => {
      if (s && !s.detail) { setPpId(s.promptpay_id || ""); setPpName(s.promptpay_name || ""); }
      setLoaded(true);
    }).catch(() => setLoaded(true));
  }, []);

  const digits = cleanPromptPayId(ppId);
  const valid = isValidPromptPayId(digits);

  async function save() {
    if (digits && !valid) { notify("PromptPay ID ต้องเป็น 10, 13 หรือ 15 หลัก", true); return; }
    setBusy(true);
    const r = await adminPatchSettings({ promptpay_id: digits, promptpay_name: ppName });
    setBusy(false);
    if (r.ok) { setPpId(r.promptpay_id); setPpName(r.promptpay_name); notify("บันทึกการตั้งค่าแล้ว"); }
    else notify(errText(r), true);
  }

  return (
    <>
      <Topbar title="ตั้งค่า" subtitle="settings · shop" />
      <div className="flex-1 overflow-y-auto scrollbar-thin p-8" style={{ background: "var(--cream)" }}>
        <div className="max-w-3xl rounded-3xl surface border line p-6 grid grid-cols-[1fr_200px] gap-8">
          <div className="space-y-4">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-widest ink-soft">รับเงินโอน · PromptPay</div>
              <div className="font-display text-2xl ink">พร้อมเพย์ของร้าน</div>
              <div className="text-sm ink-soft mt-1">ใช้สร้าง QR พร้อมยอดเงินในหน้า POS เมื่อลูกค้าเลือกจ่ายแบบสแกน</div>
            </div>
            <label className="block">
              <div className="text-[11px] font-mono uppercase tracking-widest ink-soft mb-1">เบอร์มือถือ / เลขบัตรประชาชน / เลขผู้เสียภาษี</div>
              <input value={ppId} disabled={!loaded} onChange={(e) => setPpId(e.target.value.replace(/[^\d\- ]/g, ""))}
                placeholder="เช่น 0812345678" className="form-input font-mono" />
              <div className="text-[11px] mt-1" style={{ color: digits && !valid ? "var(--terracotta)" : undefined }}>
                {digits && !valid ? `ตอนนี้ ${digits.length} หลัก · ต้องเป็น 10 (มือถือ), 13 (บัตร/ภาษี) หรือ 15 (e-Wallet)` : <span className="ink-soft">ต้องผูกพร้อมเพย์กับบัญชีธนาคารของร้านแล้ว</span>}
              </div>
            </label>
            <label className="block">
              <div className="text-[11px] font-mono uppercase tracking-widest ink-soft mb-1">ชื่อบัญชี (แสดงใต้ QR)</div>
              <input value={ppName} disabled={!loaded} onChange={(e) => setPpName(e.target.value)} placeholder="เช่น StreamHome 888" className="form-input" />
            </label>
            <button onClick={save} disabled={busy || !loaded} className="brand-bg text-white rounded-xl px-4 py-2 text-sm flex items-center gap-2 disabled:opacity-50">
              <Icon name="check" size={14} />บันทึก
            </button>
          </div>
          <div className="text-center">
            <div className="text-[11px] font-mono uppercase tracking-widest ink-soft mb-2">ตัวอย่าง QR (ไม่ระบุยอด)</div>
            <div className="rounded-2xl p-3 inline-block" style={{ background: "#fff", border: "1px solid var(--line)" }}>
              {valid ? <QrCode value={promptPayPayload(digits)} size={170} /> : <div className="w-[170px] h-[170px] rounded-lg img-ph flex items-center justify-center text-xs ink-soft">ยังไม่ได้ตั้งค่า</div>}
            </div>
            {valid && <div className="text-xs font-mono ink-soft mt-2">{formatPromptPayId(digits)}</div>}
            {valid && <div className="text-[11px] ink-soft mt-1">ลองสแกนด้วยแอปธนาคาร ต้องขึ้นชื่อบัญชีร้าน</div>}
          </div>
        </div>
      </div>
    </>
  );
}
