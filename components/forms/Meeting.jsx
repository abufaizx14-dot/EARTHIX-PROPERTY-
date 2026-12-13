"use client";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { tr } from "@/lib/i18n";
import { EMAIL_RE, MOBILE_RE, acctEmail, cleanMobile, isSunday, makeId, nextWorkingDay, pad2, ymdLocal } from "@/lib/app/helpers";
import { pick, useLang } from "@/components/core/lang";
import { BRAND, HOURS, IMG, LANG_IDX, waLink } from "@/lib/app/constants";
import { useFocusTrap } from "@/components/core/hooks";
import { getDb, saveDb } from "@/lib/app/store";
import { REMOTE, submitRemote } from "@/lib/app/backend";
import { QUEUED_MSG } from "@/lib/app/backend";
import { Icon, WhatsAppIcon } from "@/components/core/media";
import { waText } from "@/components/layout/Misc";
import { ex, hint } from "@/components/forms/hints";
import { Turnstile } from "@/components/core/Turnstile";
import { A } from "@/components/core/A";
import { useConsentGate } from "@/components/forms/ConsentBox";
import { consentProof } from "@/lib/app/consent";



// ---------- FORMS: MEETING MODAL, SELL, TRACK ----------
const PURPOSES = [["buy", "Buy a property"], ["sell", "Sell a property"], ["visit", "Site visit"], ["consult", "Consultation"]];

const DOCS = {
  buy: ["Aadhaar", "PAN", "1 passport photo", "Budget & funding details (income proof if bank loan)", "Details of the property you like"],
  sell: ["Aadhaar", "PAN", "Jamabandi/khatiyan copy", "Dakhil-kharij (mutation) paper", "Latest land rent receipt (lagan rasid)", "Registry/sale deed", "Naksha & chauhaddi details", "Bank passbook", "If inherited: varasat/legal-heir proof", "If joint owners: all co-owners present or written consent"],
  visit: ["Aadhaar", "Property address or village + plot details"],
  consult: ["Any property papers", "List of questions"],
};

const DOC_NOTE = "Bring photocopies. Show originals only — never hand originals to anyone. Book even if something is missing. No document is uploaded or saved on this website.";

const STAGES = ["New", "Contacted", "Meeting Scheduled", "Verified", "Listed/Matched", "Closed"];

const Err = ({ m }) => (m ? <div className="err" role="alert">{tr(m)}</div> : null);

const Field = ({ id, label, error, hint: h, children }) => <div className="fld"><label htmlFor={id} className="lbl">{tr(label)}</label>{h ? <div className="hint">{tr(h)}</div> : null}{children}<Err m={error} /></div>;


// ---------- MEETING BOOKING: step-by-step form with live calendar + time-slot picker ----------
const MT_CAP = 2;
 // max bookings per time slot (same limit as before)
const MT_SLOTS = (() => {
  const a = [];
  for (let m = 10 * 60; m < 18 * 60; m += 30) {
    const h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? "PM" : "AM", h12 = h % 12 === 0 ? 12 : h % 12;
    a.push({ v: pad2(h12) + ":" + pad2(mm) + " " + ap, h12, mm: pad2(mm), ap, min: m, part: m < 720 ? 0 : m < 960 ? 1 : 2 });
  }
  return a;
})();

const MT_PARTS = [["Morning", "सुबह", "صبح"], ["Afternoon", "दोपहर", "دوپہر"], ["Evening", "शाम", "شام"]];

const MT_PURPOSE_ICON = { buy: "🏡", sell: "💰", visit: "📍", consult: "💬" };

const parseYmd = (s) => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); };

const mtLoc = (lang) => (lang === "hi" ? "hi-IN" : lang === "ur" ? "ur-IN" : "en-IN");

const mtFmt = (ymd, lang, opt) => { try { return parseYmd(ymd).toLocaleDateString(mtLoc(lang), opt); } catch (e) { return ymd; } };

function mtBooked(meetings) {
  const m = {};
  (meetings || []).forEach((x) => { const k = x.date + "|" + x.slot; m[k] = (m[k] || 0) + 1; });
  return m;
}

function mtSlotState(ymd, s, booked, now) {
  if (ymd === ymdLocal(now) && s.min <= now.getHours() * 60 + now.getMinutes() + 30) return { st: "past", left: 0 };
  const used = booked[ymd + "|" + s.v] || 0;
  return used >= MT_CAP ? { st: "booked", left: 0 } : { st: "free", left: MT_CAP - used };
}

function mtDay(ymd, booked, now) {
  if (ymd < ymdLocal(now) || isSunday(ymd)) return { free: 0, total: 0, state: "off" };
  let free = 0, total = 0;
  MT_SLOTS.forEach((s) => { const x = mtSlotState(ymd, s, booked, now); if (x.st === "past") return; total++; if (x.st === "free") free++; });
  const r = total ? free / total : 0;
  return { free, total, state: !free ? "full" : r > 0.5 ? "open" : r > 0.25 ? "fill" : "few" };
}


function MeetingModalInner({ settings, toast }) {
  const { lang, t } = useLang();
  const li = LANG_IDX[lang] ?? 0;
  const L = (en, hi, ur) => [en, hi, ur || en][li];
  const rtl = false; // layout never mirrors; Urdu text direction comes from CSS
  const sgn = rtl ? -1 : 1;
  const numInp = rtl ? { textAlign: "right" } : undefined;
  const ref = useRef(null);
  const timeRef = useRef(null);
  const [open, setOpen] = useState(false);
  const blank = (purpose) => ({ purpose, name: "", mobile: "", email: "", date: nextWorkingDay(), slot: "", later: false, ans: "", consent: false });
  const [f, setF] = useState(() => blank("buy"));
  const [err, setErr] = useState({});
  const [done, setDone] = useState(null);
  const cg = useConsentGate("meeting");
  const [busy, setBusy] = useState(false);
  const [cap, setCap] = useState(""); // Cloudflare Turnstile token
  const [view, setView] = useState(() => { const d = parseYmd(nextWorkingDay()); return { y: d.getFullYear(), m: d.getMonth() }; });
  const [part, setPart] = useState(0);
  const [drag, setDrag] = useState(0);
  const [slide, setSlide] = useState(0);
  const sw = useRef({ x: 0, y: 0, on: false, moved: false, lock: "" });
  const close = useCallback(() => { ["pm-mscrim", "pm-meeting"].forEach((id) => { const el = document.getElementById(id); if (el) el.classList.remove("shown"); }); setOpen(false); }, []);
  useFocusTrap(open, ref, close);
  const booked = useMemo(() => mtBooked(getDb().meetings), [open, done]);
  const now = new Date();
  const today = ymdLocal(now);
  const firstFreePart = (ymd) => { for (let p = 0; p < 3; p++) if (MT_SLOTS.some((s) => s.part === p && mtSlotState(ymd, s, booked, new Date()).st === "free")) return p; return 0; };
  useEffect(() => {
    const on = (e) => {
      const d0 = nextWorkingDay(); const d = parseYmd(d0);
      cg.cancel(); setF(blank(e.detail || "buy")); setErr({}); setDone(null); setCap("");
      setView({ y: d.getFullYear(), m: d.getMonth() });
      setPart(0); setOpen(true);
    };
    window.addEventListener("pm-meeting", on);
    return () => window.removeEventListener("pm-meeting", on);
  }, []);
  useEffect(() => { if (open && !done) setPart(firstFreePart(f.date)); }, [open, f.date]);
  const up = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const pickDate = (ymd, scroll) => {
    const d = parseYmd(ymd);
    setSlide(0);
    setView({ y: d.getFullYear(), m: d.getMonth() });
    setF((s) => ({ ...s, date: ymd, slot: "" }));
    setErr((x) => ({ ...x, date: undefined, slot: undefined }));
    if (scroll) setTimeout(() => { if (timeRef.current && timeRef.current.scrollIntoView) timeRef.current.scrollIntoView({ behavior: "smooth", block: "start" }); }, 90);
  };
  const nextAvailable = () => {
    for (let i = 0; i < 120; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      const y = ymdLocal(d);
      if (mtDay(y, booked, now).free > 0) { pickDate(y, true); return; }
    }
  };
  const scrollErr = () => setTimeout(() => { const el = document.querySelector("#pm-meeting .err"); if (el && el.scrollIntoView) el.scrollIntoView({ block: "center", behavior: "smooth" }); }, 40);
  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (f.name.trim().length < 2) er.name = L("Enter your name.", "अपना नाम लिखें।", "اپنا نام لکھیں۔");
    if (!MOBILE_RE.test(f.mobile)) er.mobile = "Enter a valid 10-digit mobile number.";
    if (f.email && !EMAIL_RE.test(f.email)) er.email = "Enter a valid email.";
    if (!f.date || isSunday(f.date) || f.date < ymdLocal(new Date())) er.date = "Pick a working day (Mon–Sat), today or later.";
    else if (!f.slot) er.slot = L("Please pick a time slot.", "कृपया समय चुनें।", "براہ کرم وقت منتخب کریں۔");
    else {
      const si = MT_SLOTS.find((s) => s.v === f.slot);
      const st = si ? mtSlotState(f.date, si, mtBooked(getDb().meetings), new Date()).st : "booked";
      if (st === "past") er.slot = L("This time has already passed. Choose a later slot.", "यह समय निकल चुका है। बाद का स्लॉट चुनें।", "یہ وقت گزر چکا ہے۔ بعد کا سلاٹ چنیں۔");
      else if (st === "booked") er.slot = "This slot is full. Choose another.";
    }
    if (!cap) er.ans = "Please complete the security check.";
    const db = getDb(); const nowMs = Date.now();
    const recent = (db.rate || []).filter((x) => nowMs - x < 600000);
    if (!Object.keys(er).length && recent.length >= 5) er.form = "Too many bookings. Try again in 10 minutes.";
    if (!Object.keys(er).length && (db.meetings || []).filter((m) => m.date === f.date && m.slot === f.slot).length >= MT_CAP) er.slot = "This slot is full. Choose another.";
    setErr(er);
    if (Object.keys(er).length) { setCap(""); scrollErr(); return; }
    const m = { id: makeId("MTG"), acct: acctEmail(), purpose: f.purpose, name: f.name.trim(), mobile: f.mobile, email: f.email, date: f.date, slot: f.slot, bringLater: f.later, status: 2, at: nowMs };
    const finish = () => { db.meetings = (db.meetings || []).concat(m); db.rate = recent.concat(nowMs); if (!saveDb(db).ok) { toast(t("storageFull")); return; } setDone(m); };
    cg.ask(() => {
      setBusy(true);
      submitRemote("book_meeting", { id: m.id, purpose: m.purpose, name: m.name, mobile: m.mobile, email: m.email, date: m.date, slot: m.slot, bringLater: m.bringLater, consent: consentProof(lang), turnstileToken: cap }).then((res) => {
        setBusy(false);
        if (!res.ok) { setErr({ form: res.error }); setCap(""); scrollErr(); return; }
        finish(); if (res.queued) toast(QUEUED_MSG);
      });
    });
  };

  // ----- derived view data -----
  const monthDiff = (view.y - now.getFullYear()) * 12 + view.m - now.getMonth();
  const goMonth = (d) => {
    if ((d < 0 && monthDiff <= 0) || (d > 0 && monthDiff >= 3)) return false;
    setSlide(d);
    setView((v) => { const n = new Date(v.y, v.m + d, 1); return { y: n.getFullYear(), m: n.getMonth() }; });
    return true;
  };
  const swDown = (e) => { if (e.pointerType === "mouse" && e.button !== 0) return; sw.current = { x: e.clientX, y: e.clientY, on: true, moved: false, lock: "" }; };
  const swMove = (e) => {
    const c = sw.current; if (!c.on) return;
    let dx = e.clientX - c.x; const dy = e.clientY - c.y;
    if (!c.lock && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) c.lock = Math.abs(dx) > Math.abs(dy) ? "h" : "v";
    if (c.lock !== "h") return;
    c.moved = true;
    const want = (dx < 0 ? 1 : -1) * sgn;
    if ((want < 0 && monthDiff <= 0) || (want > 0 && monthDiff >= 3)) dx *= 0.25;
    setDrag(dx);
  };
  const swEnd = (e) => {
    const c = sw.current; if (!c.on) return;
    c.on = false;
    const dx = e.clientX - c.x;
    if (c.lock === "h" && Math.abs(dx) > 50) goMonth((dx < 0 ? 1 : -1) * sgn);
    setDrag(0);
  };
  const swCancel = () => { sw.current.on = false; setDrag(0); };
  const swClick = (e) => { if (sw.current.moved) { e.stopPropagation(); e.preventDefault(); sw.current.moved = false; } };
  const lead = new Date(view.y, view.m, 1).getDay();
  const dim = new Date(view.y, view.m + 1, 0).getDate();
  const wdNames = [0, 1, 2, 3, 4, 5, 6].map((i) => mtFmt(ymdLocal(new Date(2023, 0, 1 + i)), lang, { weekday: "short" }));
  const stText = { open: L("Open", "खुला", "کھلا"), fill: L("Filling fast", "जल्दी भर रहा", "جلد بھر رہا ہے"), few: L("Few left", "कम बचे", "کم باقی"), full: L("Full", "भरा हुआ", "بھرا ہوا"), off: L("Closed", "बंद", "بند") };
  const dayInfo = mtDay(f.date, booked, now);
  const slotsInfo = MT_SLOTS.map((s) => ({ ...s, ...mtSlotState(f.date, s, booked, now) }));
  const counts = [0, 1, 2].map((p) => slotsInfo.filter((s) => s.part === p && s.st === "free").length);
  const earliest = slotsInfo.find((s) => s.st === "free");
  const shown = slotsInfo.filter((s) => s.part === part);
  const slotObj = MT_SLOTS.find((s) => s.v === f.slot);
  const fmtSlot = (s) => s.h12 + ":" + s.mm + " " + s.ap;
  const dateLong = f.date ? mtFmt(f.date, lang, { weekday: "long", day: "numeric", month: "long" }) : "–";
  const stepsDone = [!!f.purpose, !!f.date && dayInfo.free > 0, !!f.slot, f.name.trim().length >= 2 && MOBILE_RE.test(f.mobile)].filter(Boolean).length;
  const purposeLabel = (() => { const p = PURPOSES.find((x) => x[0] === f.purpose); return p ? tr(p[1]) : "–"; })();
  const initials = BRAND[0].split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const qBtn = (label, ymd, key) => {
    const di = mtDay(ymd, booked, now);
    return <button key={key} type="button" className={"mt-q" + (f.date === ymd ? " on" : "")} disabled={di.state === "off" || di.state === "full"} onClick={() => pickDate(ymd, true)}>{label}</button>;
  };
  const tomorrow = ymdLocal(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));

  return (
    <div>
      <div id="pm-mscrim" className={"scrim fade" + (open ? " shown" : "")} onPointerDown={close} aria-hidden="true" />
      <div id="pm-meeting" className={"modal mtm" + (open ? " shown" : "")} aria-hidden={!open} ref={ref} role="dialog" aria-modal="true" aria-label={t("bookMeeting")}>
        <button type="button" className="xbtn" style={{ position: "absolute", top: 8, insetInlineEnd: 8, zIndex: 3 }} aria-label={t("close")} onClick={close}><Icon name="close" size={22} /></button>
        {done ? (
          <div>
            <div className="mt-ok" aria-hidden="true">✓</div>
            <h2 className="mt-title" style={{ textAlign: "center", paddingInlineEnd: 0 }}>{tr("Meeting booked")}</h2>
            <div className="mt-bk" style={{ marginTop: 14 }}>
              <div className="mt-bkh">
                <span className="mt-lg">{IMG.logo ? <img src={IMG.logo} alt="EARTHIX PROPERTY" /> : initials}</span>
                <div><b>{BRAND[li]}</b><span>{L("Your booking", "आपकी बुकिंग", "آپ کی بکنگ")}</span></div>
              </div>
              <div className="mt-bkg">
                <div><small>{tr("ID:").replace(":", "")}</small><b dir="ltr">{done.id}</b></div>
                <div><small>{L("Purpose", "उद्देश्य", "مقصد")}</small><b>{(() => { const p = PURPOSES.find((x) => x[0] === done.purpose); return p ? tr(p[1]) : "–"; })()}</b></div>
                <div><small>{tr("Date:").replace(":", "")}</small><b>{mtFmt(done.date, lang, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</b></div>
                <div><small>{tr("Time:").replace(":", "")}</small><b dir="ltr">{done.slot}</b></div>
                <div style={{ gridColumn: "1 / -1" }}><small>{tr("Office:").replace(":", "")}</small><b style={{ fontSize: 13.5, fontWeight: 600 }}>{pick(settings.address, lang)}</b></div>
              </div>
            </div>
            <div className="stack" style={{ marginTop: 14 }}>
              <A className="btn btn-wa" href={waLink(settings.whatsapp, waText("meeting", done, lang))} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={18} />{tr("Confirm on WhatsApp")}</A>
              <A className="btn btn-outline" href={settings.map} target="_blank" rel="noopener noreferrer">{tr("Get Directions")} ↗</A>
              <A className="btn btn-outline" href="#/track" onClick={close}>{tr("Track my request")}</A>
              <A className="btn btn-outline" href="#/" onClick={close}>{tr("Back to home")}</A>
              <button type="button" className="btn btn-primary" onClick={close}>{t("close")}</button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} noValidate onChange={cg.watch} dir={rtl ? "rtl" : "ltr"}>
            <h2 className="mt-title">{t("bookMeeting")}</h2>
            <p className="mt-sub">{L("Pick a day and time that suits you. It takes less than a minute.", "अपनी सुविधा का दिन और समय चुनें। एक मिनट से कम लगेगा।", "اپنی سہولت کا دن اور وقت چنیں۔ ایک منٹ سے کم لگے گا۔")}</p>
            <Err m={err.form} />

            <h3 className="mt-h"><span className="mt-n">1</span>{L("What is it about?", "किस बारे में?", "کس بارے میں؟")}</h3>
            <div className="mt-purp" role="radiogroup" aria-label={L("Purpose", "उद्देश्य", "مقصد")}>
              {PURPOSES.map(([v, l]) => (
                <button key={v} type="button" role="radio" aria-checked={f.purpose === v} className={"mt-pb" + (f.purpose === v ? " on" : "")} onClick={() => setF((s) => ({ ...s, purpose: v }))}>
                  <span aria-hidden="true" style={{ fontSize: 20 }}>{MT_PURPOSE_ICON[v]}</span><span>{tr(l)}</span>
                </button>
              ))}
            </div>

            <h3 className="mt-h"><span className="mt-n">2</span>{L("Pick a date", "तारीख़ चुनें", "تاریخ منتخب کریں")}</h3>
            <div className="mt-quick">
              {qBtn(L("Today", "आज", "آج"), today, "t")}
              {qBtn(L("Tomorrow", "कल", "کل"), tomorrow, "tm")}
              <button type="button" className="mt-q next" onClick={nextAvailable}>⚡ {L("Next available", "अगला उपलब्ध", "اگلا دستیاب")}</button>
            </div>
            <div className="mt-cal" dir={rtl ? "rtl" : "ltr"} onPointerDown={swDown} onPointerMove={swMove} onPointerUp={swEnd} onPointerCancel={swCancel} onClickCapture={swClick}>
              <div className="mt-mh">
                <button type="button" className="mt-nav" aria-label="Previous month" disabled={monthDiff <= 0} onClick={() => goMonth(-1)}>{rtl ? "›" : "‹"}</button>
                <b>{mtFmt(ymdLocal(new Date(view.y, view.m, 1)), lang, { month: "long", year: "numeric" })}</b>
                <button type="button" className="mt-nav" aria-label="Next month" disabled={monthDiff >= 3} onClick={() => goMonth(1)}>{rtl ? "‹" : "›"}</button>
              </div>
              <div key={view.y + "-" + view.m} className={"mt-slide" + (slide * sgn > 0 ? " sr" : slide * sgn < 0 ? " sl" : "")} style={{ transform: drag ? "translateX(" + drag + "px)" : undefined, transition: drag ? "none" : undefined }}>
              <div className="mt-wd">{wdNames.map((w, i) => <span key={i}>{w}</span>)}</div>
              <div className="mt-grid">
                {Array.from({ length: lead }).map((_, i) => <span key={"b" + i} />)}
                {Array.from({ length: dim }).map((_, i) => {
                  const ymd = view.y + "-" + pad2(view.m + 1) + "-" + pad2(i + 1);
                  const di = mtDay(ymd, booked, now);
                  const off = di.state === "off" || di.state === "full";
                  return (
                    <button key={ymd} type="button" disabled={off} aria-pressed={f.date === ymd}
                      aria-label={mtFmt(ymd, lang, { weekday: "long", day: "numeric", month: "long" }) + ", " + stText[di.state]}
                      className={"mt-day" + (f.date === ymd ? " sel" : "") + (ymd === today ? " today" : "") + (off ? " off" : "")}
                      onClick={() => pickDate(ymd, true)}>
                      <span>{i + 1}</span>{di.state !== "off" ? <i className={"mt-dot " + di.state} /> : null}
                    </button>
                  );
                })}
              </div>
              </div>
              <div className="mt-leg">
                <span><i className="mt-dot open" /> {stText.open}</span>
                <span><i className="mt-dot fill" /> {stText.fill}</span>
                <span><i className="mt-dot few" /> {stText.few}</span>
                <span><i className="mt-dot full" /> {stText.full}</span>
              </div>
            </div>
            <p className="mt-note">🕘 {HOURS[li]} · {L("Sunday closed", "रविवार बंद", "اتوار بند")}</p>
            <Err m={err.date} />

            <h3 className="mt-h" ref={timeRef}><span className="mt-n">3</span>{L("Pick a time", "समय चुनें", "وقت منتخب کریں")}</h3>
            <div className="mt-dc">
              <div className="mt-dch"><b>{dateLong}</b><span className={"mt-pill " + dayInfo.state}>{stText[dayInfo.state]}</span></div>
              <div className="mt-bar"><i style={{ width: (dayInfo.total ? Math.round((dayInfo.free / dayInfo.total) * 100) : 0) + "%" }} /></div>
              <small>{L(dayInfo.free + " free slots", dayInfo.free + " स्लॉट खाली", dayInfo.free + " سلاٹ خالی")}</small>
            </div>
            <div className="mt-tabs" role="tablist">
              {MT_PARTS.map((p, i) => (
                <button key={i} type="button" role="tab" aria-selected={part === i} className={"mt-tab" + (part === i ? " on" : "")} onClick={() => setPart(i)}>{p[li]} <b>{counts[i]}</b></button>
              ))}
            </div>
            {earliest ? <button type="button" className="mt-early" onClick={() => { setPart(earliest.part); setF((s) => ({ ...s, slot: earliest.v })); setErr((x) => ({ ...x, slot: undefined })); }}>⚡ {L("Earliest free slot:", "सबसे जल्दी खाली स्लॉट:", "سب سے پہلا خالی سلاٹ:")} <b dir="ltr">{fmtSlot(earliest)}</b></button> : null}
            <div className="mt-slots" dir={rtl ? "rtl" : "ltr"} role="listbox" aria-label={L("Time slots", "समय स्लॉट", "وقت کے سلاٹ")}>
              {shown.map((s) => {
                const dis = s.st !== "free";
                return (
                  <button key={s.v} type="button" role="option" aria-selected={f.slot === s.v} disabled={dis}
                    className={"mt-s" + (s.st === "booked" ? " booked" : s.st === "past" ? " booked past" : "") + (f.slot === s.v ? " sel" : "")}
                    onClick={() => { setF((x) => ({ ...x, slot: s.v })); setErr((x) => ({ ...x, slot: undefined })); }}>
                    <span className="tm" dir="ltr">{s.h12}:{s.mm}<small>{s.ap}</small></span>
                    {s.st === "booked" ? <span className="sb bk">{L("Booked", "बुक", "بک")}</span>
                      : s.st === "past" ? <span className="sb bk">{L("Passed", "बीत गया", "گزر گیا")}</span>
                      : s.left < MT_CAP ? <span className="sb">{L(s.left + " left", s.left + " बचा", s.left + " باقی")}</span>
                      : <i className="mt-dot open" />}
                  </button>
                );
              })}
            </div>
            <div className="mt-leg" style={{ justifyContent: "flex-start" }}>
              <span><i className="mt-sq" /> {L("Free", "खाली", "خالی")}</span>
              <span><i className="mt-sq bk" /> {L("Booked", "बुक", "بک")}</span>
              <span><i className="mt-sq sel" /> {L("Selected", "चुना हुआ", "منتخب")}</span>
            </div>
            <Err m={err.slot} />

            <div className="mt-bk">
              <div className="mt-bkh">
                <span className="mt-lg">{IMG.logo ? <img src={IMG.logo} alt="EARTHIX PROPERTY" /> : initials}</span>
                <div><b>{BRAND[li]}</b><span>{L("Your booking", "आपकी बुकिंग", "آپ کی بکنگ")}</span></div>
                <span className="mt-cnt">{stepsDone}/4</span>
              </div>
              <div className="mt-bkp"><i style={{ width: stepsDone * 25 + "%" }} /></div>
              <div className="mt-bkg">
                <div><small>{L("Purpose", "उद्देश्य", "مقصد")}</small><b>{purposeLabel}</b></div>
                <div><small>{tr("Date:").replace(":", "")}</small><b>{f.date ? mtFmt(f.date, lang, { weekday: "short", day: "numeric", month: "short" }) : "–"}</b></div>
                <div><small>{tr("Time:").replace(":", "")}</small><b dir="ltr">{slotObj ? fmtSlot(slotObj) : L("Not selected", "चुना नहीं", "منتخب نہیں")}</b></div>
                <div><small>{L("Name", "नाम", "نام")}</small><b>{f.name.trim() || "–"}</b></div>
              </div>
            </div>

            <h3 className="mt-h"><span className="mt-n">4</span>{L("Your details", "आपकी जानकारी", "آپ کی معلومات")}</h3>
            <Field id="mt-name" label={tr("Your name")} error={err.name}><input id="mt-name" placeholder={ex("name")} className="inp" autoComplete="name" dir={rtl ? "rtl" : undefined} style={rtl ? { textAlign: "right" } : undefined} value={f.name} onChange={up("name")} /></Field>
            <Field id="mt-mobile" hint={hint("mobile")} label={tr("Mobile number")} error={err.mobile}><input id="mt-mobile" placeholder={ex("mobile")} className="inp" dir="ltr" style={numInp} inputMode="numeric" autoComplete="tel" value={f.mobile} onChange={(e) => setF((s) => ({ ...s, mobile: cleanMobile(e.target.value) }))} /></Field>
            <Field id="mt-email" label={tr("Email (optional)")} error={err.email}><input id="mt-email" placeholder={ex("email")} className="inp" dir="ltr" style={numInp} type="email" value={f.email} onChange={up("email")} /></Field>
            <div className="card" style={{ padding: 16, marginTop: 14, boxShadow: "none", borderRadius: 18 }}>
              <b style={{ color: "var(--ink)" }}>{tr("Documents to bring")}</b>
              <ul style={{ margin: "8px 0", paddingInlineStart: 18, fontSize: 14 }}>{((settings.docLists && settings.docLists[f.purpose]) || DOCS[f.purpose]).map((d) => <li key={d}>{d}</li>)}</ul>
              <p style={{ fontSize: 12.5, margin: 0 }}>{DOC_NOTE}</p>
            </div>
            <label className="chk"><input id="mt-later" type="checkbox" checked={f.later} onChange={up("later")} /> {tr("I will bring some documents later")}</label>
            <Field id="mt-cap" hint={hint("cap")} label="Security check" error={err.ans}><Turnstile token={cap} onToken={setCap} /></Field>
            {cg.on ? cg.render(busy, f.name.trim() + " · " + f.mobile) : <button type="submit" disabled={busy} className="btn btn-primary mt-submit">{busy ? "…" : t("bookMeeting") + " ›"}</button>}
          </form>
        )}
      </div>
    </div>
  );
}

export { DOCS, DOC_NOTE, Err, Field, MT_CAP, MT_PARTS, MT_PURPOSE_ICON, MT_SLOTS, MeetingModalInner, PURPOSES, STAGES, mtBooked, mtDay, mtFmt, mtLoc, mtSlotState, parseYmd };
