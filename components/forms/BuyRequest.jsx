"use client";
import React, { useEffect, useRef, useState } from "react";
import { CATEGORIES, LANG_IDX, UNITS, fmtINR, fmtNum, toSqft, waLink } from "@/lib/app/constants";
import { LANG_NOW } from "@/lib/i18n";
import { useLang } from "@/components/core/lang";
import { MOBILE_RE, acctEmail, cleanMobile, makeId } from "@/lib/app/helpers";
import { DetailFields, FormShell, LocationPicker, SearchSelect, FormProgress, scrollToError } from "@/components/forms/FormKit";
import { getDb, saveDb } from "@/lib/app/store";
import { REMOTE, submitRemote } from "@/lib/app/backend";
import { QUEUED_MSG, reqPayload } from "@/lib/app/backend";
import { scrollTopNow } from "@/lib/app/nav";
import { PageHead } from "@/components/pages/PropertyPages";
import { DOCS, DOC_NOTE, Err, Field } from "@/components/forms/Meeting";
import { waText } from "@/components/layout/Misc";
import { WhatsAppIcon } from "@/components/core/media";
import { openMeeting } from "@/components/core/Logo";
import { A } from "@/components/core/A";
import { useConsentGate } from "@/components/forms/ConsentBox";
import { BUY_LAST, EX, HINT, HOME_ACTIVE, ex, hint, same } from "@/components/forms/hints";



// ---------- TWO-STEP FORM KIT: step 1 = your details, step 2 = only what is needed. Everything else is asked in the office. ----------
function ContactStep({ pre, f, setF, err, up, setDup }) {
  const { lang } = useLang();
  const L = (en, hi, ur) => [en, hi, ur][LANG_IDX[lang] ?? 0];
  return (
    <div className="fsec">
      <h3 className="fsec-h"><b>1</b>{L("Your details", "आपकी जानकारी", "آپ کی تفصیل")}</h3>
      <Field id={pre + "-name"} label={L("Your name", "आपका नाम", "آپ کا نام")} error={err.name}><input id={pre + "-name"} className="inp" autoComplete="name" placeholder={ex("name")} value={f.name} onChange={up("name")} /></Field>
      <Field id={pre + "-mobile"} label={L("Mobile number", "मोबाइल नंबर", "موبائل نمبر")} hint={hint("mobile")} error={err.mobile}><input id={pre + "-mobile"} className="inp" dir="ltr" inputMode="numeric" autoComplete="tel-national" placeholder={ex("mobile")} value={f.mobile} onChange={(e) => { setDup(false); setF((s) => ({ ...s, mobile: cleanMobile(e.target.value) })); }} /></Field>
    </div>
  );
}

function TwoStepNav({ busy, submitLabel }) {
  return (
    <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
      <button type="submit" disabled={busy} className="btn btn-glass" style={{ flex: 1 }}>{submitLabel}</button>
    </div>
  );
}

const contactErrors = (f, L) => {
  const er = {};
  if (f.name.trim().length < 2) er.name = L("Enter your name.", "अपना नाम लिखें।", "اپنا نام لکھیں۔");
  if (!MOBILE_RE.test(f.mobile)) er.mobile = L("Enter a valid 10-digit mobile number.", "सही 10 अंकों का मोबाइल नंबर लिखें।", "درست 10 ہندسوں کا موبائل نمبر لکھیں۔");
  return er;
};


// ---------- BUY REQUIREMENT FORM ----------
const PURPOSE_OPTS = ["Own use (to live or farm)", "Investment", "Business (shop, office, godown)", "Rental income"];

const TIMELINE_OPTS = ["Immediately", "Within 1 month", "In 1 to 3 months", "Just exploring"];

const FUND_OPTS = ["Own money", "Bank loan", "Part own money, part loan"];

function BuyRequestPage({ settings, toast }) {
  const { lang, t } = useLang();
  const L = (en, hi, ur) => [en, hi, ur][LANG_IDX[lang] ?? 0];
  const step = 1;
  const cg = useConsentGate("contact");
  const [f, setF] = useState({ name: "", mobile: "", consent: false, category: "", district: "", block: "", panchayat: "", village: "", budgetMax: "", notes: "" });
  const [err, setErr] = useState({}), [dup, setDup] = useState(false), [done, setDone] = useState(null), [busy, setBusy] = useState(false);
  const up = (k) => (e) => { setDup(false); setF((s) => ({ ...s, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value })); };
  const num = (k) => (e) => { setDup(false); setF((s) => ({ ...s, [k]: e.target.value.replace(/[^\d.]/g, "") })); };
  const validate = (s) => {
    if (s === 0) return contactErrors(f, L);
    const er = {};
    if (!f.category) er.category = L("Choose what you want to buy.", "चुनें कि आपको क्या चाहिए।", "منتخب کریں کہ آپ کو کیا چاہیے۔");
    if (!f.district) er.district = L("Choose a district.", "ज़िला चुनें।", "ضلع منتخب کریں۔");
    if (!f.block) er.block = L("Choose a block / anchal.", "प्रखंड / अंचल चुनें।", "بلاک / آنچل منتخب کریں۔");
    if (!(Number(f.budgetMax) > 0)) er.budgetMax = L("Enter your maximum budget in rupees.", "रुपये में अधिकतम बजट लिखें।", "روپے میں زیادہ سے زیادہ بجٹ لکھیں۔");
    return er;
  };
  const submit = (e) => {
    e.preventDefault();
    const er = { ...validate(0), ...validate(1) }; setErr(er);
    if (Object.keys(er).length) { setTimeout(scrollToError, 40); return; }
    const db = getDb();
    const isDup = (db.requests || []).some((r) => r.type === "buy" && r.mobile === f.mobile && r.category === f.category && r.district === f.district && r.block === f.block);
    if (isDup && !dup) { setDup(true); return; }
    const req = { id: makeId("REQ"), type: "buy", acct: acctEmail(), category: f.category, details: {}, district: f.district, block: f.block, panchayat: f.panchayat.trim(), village: f.village.trim(), locality: f.village.trim() || f.panchayat.trim(), areaMin: "", areaMax: "", area: 0, unit: "Katha", budgetMin: "", budgetMax: f.budgetMax, price: Number(f.budgetMax), name: f.name.trim(), mobile: f.mobile, notes: f.notes, status: 0, at: Date.now() };
    const finish = () => { db.requests = (db.requests || []).concat(req); if (!saveDb(db).ok) { toast(t("storageFull")); return; } setDone(req); };
    cg.ask(() => {
      setBusy(true);
      submitRemote("submit_request", reqPayload(req)).then((res) => { setBusy(false); if (!res.ok) { toast(res.error); return; } finish(); if (res.queued) toast(QUEUED_MSG); });
    });
  };
  useEffect(() => { if (done) scrollTopNow(); }, [done]);
  if (done) {
    return (
      <div className="wrap" style={{ maxWidth: 560, paddingBottom: 48 }}>
        <PageHead pill={t("navBuy")} plain={L("Requirement ", "आपकी ज़रूरत ", "آپ کی ضرورت ")} hl={L("received.", "मिल गई।", "مل گئی۔")} />
        <div className="card">
          <p className="cb"><b>{L("Request ID:", "अनुरोध ID:", "درخواست ID:")}</b> <span dir="ltr">{done.id}</span></p>
          <p className="cb">{L("We will call you on your mobile to understand your need and share matching properties privately. Nothing is published.", "हम आपके मोबाइल पर कॉल करके आपकी ज़रूरत समझेंगे और मेल खाती प्रॉपर्टी निजी तौर पर दिखाएँगे। कुछ भी सार्वजनिक नहीं होता।", "ہم آپ کے موبائل پر کال کر کے آپ کی ضرورت سمجھیں گے اور موزوں پراپرٹی نجی طور پر دکھائیں گے۔ کچھ بھی عوامی نہیں ہوتا۔")}</p>
          <b style={{ color: "var(--ink)" }}>{L("Documents to bring to your meeting", "मीटिंग में लाने वाले दस्तावेज़", "میٹنگ میں لانے والے کاغذات")}</b>
          <ul style={{ paddingInlineStart: 18, fontSize: 14 }}>{((settings.docLists && settings.docLists.buy) || DOCS.buy).map((d) => <li key={d}>{d}</li>)}</ul>
          <p style={{ fontSize: 12.5 }}>{DOC_NOTE}</p>
          <div className="stack">
            <A className="btn btn-wa" href={waLink(settings.whatsapp, waText("buy", done, lang))} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={18} />{L("Confirm on WhatsApp", "व्हाट्सऐप पर पुष्टि करें", "واٹس ایپ پر تصدیق کریں")}</A>
            <button type="button" className="btn btn-primary" onClick={() => openMeeting("buy")}>{t("bookMeeting")}</button>
            <A className="btn btn-outline" href="#/track">{L("Track my request", "मेरा अनुरोध ट्रैक करें", "میری درخواست ٹریک کریں")}</A>
            <A className="btn btn-outline" href="#/">{L("Back to home", "होम पर वापस जाएँ", "ہوم پر واپس جائیں")}</A>
          </div>
        </div>
      </div>
    );
  }
  const prog = [[!!(f.name.trim().length >= 2), MOBILE_RE.test(f.mobile)], [!!f.category, !!f.district, !!f.block, Number(f.budgetMax) > 0]];
  return (
    <FormShell kind="buy">
      <form className="card formcard" onSubmit={submit} noValidate onChange={cg.watch}>
        <FormProgress kind="buy" g={prog} />
        <ContactStep pre="b" f={f} setF={setF} err={err} up={up} setDup={setDup} />
        <div className="fsec"><h3 className="fsec-h"><b>2</b>{L("Property details", "प्रॉपर्टी की जानकारी", "پراپرٹی کی تفصیل")}</h3>
          <SearchSelect id="b-cat" label={L("What do you want to buy or rent?", "आप क्या खरीदना या किराये पर लेना चाहते हैं?", "آپ کیا خریدنا یا کرائے پر لینا چاہتے ہیں؟")} value={f.category} options={CATEGORIES.map((c) => ({ v: c.slug, l: c.name[LANG_IDX[lang]] }))} error={err.category} onChange={(v) => { setDup(false); setF((s) => ({ ...s, category: v })); }} />
          <p className="hint" style={{ marginTop: 8 }}>{L("Choose district and block. Panchayat and village are optional: leave them empty if you are flexible.", "ज़िला और प्रखंड चुनें। पंचायत और गाँव वैकल्पिक हैं: लचीले हों तो खाली छोड़ दें।", "ضلع اور بلاک منتخب کریں۔ پنچایت اور گاؤں اختیاری ہیں: لچک ہو تو خالی چھوڑ دیں۔")}</p>
          <LocationPicker value={f} errors={err} onChange={(patch) => { setDup(false); setF((x) => ({ ...x, ...patch })); }} />
          <Field id="b-bmax" label={L("Maximum budget (₹)", "अधिकतम बजट (₹)", "زیادہ سے زیادہ بجٹ (₹)")} hint={hint("budget")} error={err.budgetMax}><input id="b-bmax" className="inp" dir="ltr" inputMode="numeric" placeholder={ex("budget")} value={f.budgetMax} onChange={num("budgetMax")} /></Field>
          {Number(f.budgetMax) > 0 && <p className="hint" dir="ltr">= {fmtINR(f.budgetMax)}</p>}
          <Field id="b-notes" label={L("Anything else? (optional)", "और कुछ? (वैकल्पिक)", "کچھ اور؟ (اختیاری)")} hint={hint("need")}><textarea id="b-notes" className="inp" style={{ height: 72, padding: 12 }} placeholder={ex("need")} value={f.notes} onChange={up("notes")} /></Field>
          {dup && <div className="err" role="alert">{L("A similar request from this number already exists. Press Submit again to send it anyway.", "इस नंबर से मिलता-जुलता अनुरोध पहले से है। फिर भी भेजना हो तो दोबारा Submit दबाएँ।", "اس نمبر سے ملتی جلتی درخواست پہلے سے موجود ہے۔ پھر بھی بھیجنی ہو تو دوبارہ Submit دبائیں۔")}</div>}
        </div>
        {cg.on ? cg.render(busy, f.name.trim() + " · " + f.mobile) : <TwoStepNav busy={busy} submitLabel={L("Submit requirement", "ज़रूरत भेजें", "ضرورت بھیجیں")} />}
      </form>
    </FormShell>
  );
}

export { BUY_LAST, BuyRequestPage, ContactStep, TwoStepNav, contactErrors, EX, FUND_OPTS, HINT, HOME_ACTIVE, PURPOSE_OPTS, TIMELINE_OPTS, ex, hint, same };
