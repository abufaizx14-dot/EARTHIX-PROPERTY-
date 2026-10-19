import { getDb } from "@/lib/app/store";



// ---------- DATE HELPERS (local parts only; never toISOString) ----------
const pad2 = (n) => String(n).padStart(2, "0");

const ymdLocal = (d) => d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());

function nextWorkingDay(from) {
  const d = from ? new Date(from.getFullYear(), from.getMonth(), from.getDate()) : new Date();
  const base = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  base.setDate(base.getDate() + 1);
  while (base.getDay() === 0) base.setDate(base.getDate() + 1);
  return ymdLocal(base);
}

const isSunday = (ymd) => { const [y, m, d] = String(ymd).split("-").map(Number); return new Date(y, m - 1, d).getDay() === 0; };


// ---------- VALIDATION ----------
const MOBILE_RE = /^[6-9]\d{9}$/;

const cleanMobile = (v) => { let d = String(v).replace(/\D/g, ""); if (d.length >= 12 && d.startsWith("91")) d = d.slice(2); else if (d.length === 11 && d.startsWith("0")) d = d.slice(1); return d.slice(0, 10); };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const acctEmail = () => { const s = getDb().session; return s && s.role === "user" && s.email ? s.email : undefined; };

const makeId = (prefix) => prefix + "-" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();

export { EMAIL_RE, MOBILE_RE, acctEmail, cleanMobile, isSunday, makeId, nextWorkingDay, pad2, ymdLocal };
