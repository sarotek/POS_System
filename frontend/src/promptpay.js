// Thai PromptPay QR payload (EMVCo merchant-presented QR), built locally.
// Any Thai banking app can scan the result and pay `amount` baht to `id`.

const f = (tag, value) => tag + String(value.length).padStart(2, "0") + value;

// CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF), as required by EMVCo tag 63.
function crc16(str) {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export const cleanPromptPayId = (id) => String(id || "").replace(/\D/g, "");

// 10 = mobile number, 13 = national ID / tax ID, 15 = e-wallet ID
export function isValidPromptPayId(id) {
  return [10, 13, 15].includes(cleanPromptPayId(id).length);
}

export function promptPayPayload(id, amount) {
  const digits = cleanPromptPayId(id);
  let account;
  if (digits.length === 15) account = f("03", digits);
  else if (digits.length === 13) account = f("02", digits);
  else account = f("01", ("66" + digits.replace(/^0/, "")).padStart(13, "0")); // 0812345678 -> 0066812345678

  const amt = Number(amount);
  const hasAmount = Number.isFinite(amt) && amt > 0;
  const body =
    f("00", "01") +
    f("01", hasAmount ? "12" : "11") +
    f("29", f("00", "A000000677010111") + account) +
    f("58", "TH") +
    f("53", "764") +
    (hasAmount ? f("54", amt.toFixed(2)) : "") +
    "6304";
  return body + crc16(body);
}

// Show 0812345678 as 081-234-5678, mask IDs except the last 4 digits.
export function formatPromptPayId(id) {
  const d = cleanPromptPayId(id);
  if (d.length === 10) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  if (d.length > 4) return "x".repeat(d.length - 4) + d.slice(-4);
  return d;
}
