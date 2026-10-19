"use client";
import React, { useEffect, useRef, useState } from "react";
import { CATEGORIES, LANG_IDX, UNITS, fmtINR, fmtNum, toSqft, waLink } from "@/lib/app/constants";
import { LANG_NOW } from "@/lib/i18n";
import { useLang } from "@/components/core/lang";
import { MOBILE_RE, acctEmail, cleanMobile, makeId } from "@/lib/app/helpers";
import { DetailFields, FormShell, LocationPicker, SearchSelect, StepHead, scrollToError } from "@/components/forms/FormKit";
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


const HOME_ACTIVE = { v: true };

const same = (s) => [s, s, s];

const EX = {
  name: ["e.g. Rahul Kumar", "जैसे: राहुल कुमार", "مثال: راہل کمار"], mobile: same("e.g. 9876543210"), email: same("e.g. rahul@gmail.com"),
  price: ["e.g. 2600000 (₹26 lakh)", "जैसे: 2600000 (₹26 लाख)", "مثال: 2600000 (₹26 لاکھ)"],
  budget: ["e.g. 3000000 (₹30 lakh)", "जैसे: 3000000 (₹30 लाख)", "مثال: 3000000 (₹30 لاکھ)"],
  notes: ["e.g. Corner plot, 40 ft road, papers ready", "जैसे: कोने का प्लॉट, 40 फ़ीट सड़क, कागज़ तैयार", "مثال: کونے کا پلاٹ، 40 فٹ سڑک، کاغذات تیار"],
  need: ["e.g. Road-touch plot near Kahara, clear papers", "जैसे: कहारा के पास रोड-टच प्लॉट, साफ़ कागज़", "مثال: کہارا کے قریب روڈ ٹچ پلاٹ، صاف کاغذات"],
  msg: ["e.g. I want to know the price of land near Salkhua", "जैसे: सालखुआ के पास ज़मीन का भाव जानना है", "مثال: سالتھوا کے قریب زمین کا بھاؤ جاننا ہے"],
  reqid: same("e.g. REQ-LX4K2P"), otp: same("e.g. 123456"), cap: same("e.g. 9"), area: same("e.g. 6"), minarea: same("e.g. 2"),
  maxp: same("e.g. 3000000"), amt: same("e.g. 2500000"), rate: same("e.g. 9"), yrs: same("e.g. 15"), down: same("e.g. 20"),
};

const HINT = {
  mobile: ["10-digit mobile number. We call or WhatsApp only on this number.", "10 अंकों का मोबाइल नंबर। हम इसी नंबर पर कॉल या व्हाट्सऐप करेंगे।", "10 ہندسوں کا موبائل نمبر۔ ہم اسی نمبر پر کال یا واٹس ایپ کریں گے۔"],
  area: ["Type a number, then pick the unit. Example: 6 Katha, 4 Acre or 980 Sq ft.", "संख्या लिखें, फिर इकाई चुनें। जैसे: 6 कट्ठा, 4 एकड़ या 980 वर्ग फुट।", "عدد لکھیں، پھر اکائی منتخب کریں۔ مثال: 6 کٹھا، 4 ایکڑ یا 980 مربع فٹ۔"],
  price: ["Your expected selling price in rupees, digits only.", "आपकी अपेक्षित बिक्री कीमत रुपये में, सिर्फ़ अंक।", "آپ کی متوقع فروخت کی قیمت روپے میں، صرف ہندسے۔"],
  budget: ["The most you can spend, in rupees, digits only.", "आप ज़्यादा से ज़्यादा कितना खर्च कर सकते हैं, रुपये में, सिर्फ़ अंक।", "آپ زیادہ سے زیادہ کتنا خرچ کر سکتے ہیں، روپے میں، صرف ہندسے۔"],
  notes: ["Anything that helps us: road, corner plot, papers, urgency.", "जो भी हमारी मदद करे: सड़क, कोने का प्लॉट, कागज़, जल्दी।", "جو بھی ہماری مدد کرے: سڑک، کونے کا پلاٹ، کاغذات، جلدی۔"],
  need: ["Anything special you want: road width, water, near market or school.", "कोई ख़ास ज़रूरत: सड़क की चौड़ाई, पानी, बाज़ार या स्कूल के पास।", "کوئی خاص ضرورت: سڑک کی چوڑائی، پانی، بازار یا اسکول کے قریب۔"],
  msg: ["Tell us what you want to know. We reply on your mobile number.", "बताइए आप क्या जानना चाहते हैं। हम आपके मोबाइल पर जवाब देंगे।", "بتائیے آپ کیا جاننا چاہتے ہیں۔ ہم آپ کے موبائل پر جواب دیں گے۔"],
  date: ["Pick a working day, Monday to Saturday.", "कार्य दिवस चुनें, सोमवार से शनिवार।", "کام کا دن منتخب کریں، پیر سے ہفتہ۔"],
  cap: ["A quick check that you are a person, not a robot.", "यह जाँच कि आप इंसान हैं, रोबोट नहीं।", "یہ جانچ کہ آپ انسان ہیں، روبوٹ نہیں۔"],
  reqid: ["The ID shown after you sent a request or booked a meeting.", "अनुरोध भेजने या मीटिंग बुक करने के बाद दिखा ID।", "درخواست بھیجنے یا میٹنگ بک کرنے کے بعد دکھایا گیا ID۔"],
};

const ex = (k) => (EX[k] || [""])[LANG_IDX[LANG_NOW.v] ?? 0];

const hint = (k) => (HINT[k] || [""])[LANG_IDX[LANG_NOW.v] ?? 0];

const BUY_LAST = { f: null };

// ---------- BUY REQUIREMENT FORM ----------
const PURPOSE_OPTS = ["Own use (to live or farm)", "Investment", "Business (shop, office, godown)", "Rental income"];

const TIMELINE_OPTS = ["Immediately", "Within 1 month", "In 1 to 3 months", "Just exploring"];

const FUND_OPTS = ["Own money", "Bank loan", "Part own money, part loan"];

function BuyRequestPage({ settings, toast }) {
  const { lang, t } = useLang();
  const L = (en, hi, ur) => [en, hi, ur][LANG_IDX[lang] ?? 0];
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ category: "", details: {}, purpose: "", district: "", block: "", panchayat: "", village: "", areaMin: "", areaMax: "", unit: "Katha", budgetMin: "", budgetMax: "", timeline: "", funding: "", name: "", mobile: "", notes: "", consent: false });
  const [err, setErr] = useState({}), [dup, setDup] = useState(false), [done, setDone] = useState(null), [busy, setBusy] = useState(false);
  const up = (k) => (e) => { setDup(false); setF((s) => ({ ...s, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value })); };
  const num = (k) => (e) => { setDup(false); setF((s) => ({ ...s, [k]: e.target.value.replace(/[^\d.]/g, "") })); };
  const validate = (s) => {
    const er = {};
    if (s === 0) { if (!f.category) er.category = "Choose what you want to buy."; if (!f.purpose) er.purpose = "Choose the purpose."; }
    if (s === 1) { if (!f.district) er.district = "Choose a district."; if (!f.block) er.block = "Choose a block / anchal."; }
    if (s === 2) {
      if (!(Number(f.budgetMax) > 0)) er.budgetMax = "Enter your maximum budget in rupees.";
      else if (Number(f.budgetMin) > Number(f.budgetMax)) er.budgetMin = "Minimum cannot be above the maximum.";
      if (f.areaMin && f.areaMax && Number(f.areaMin) > Number(f.areaMax)) er.areaMin = "Minimum cannot be above the maximum.";
    }
    if (s === 4 && !f.timeline) er.timeline = "Choose when you want to buy.";
    if (s === 5) { if (f.name.trim().length < 2) er.name = "Enter your name."; if (!MOBILE_RE.test(f.mobile)) er.mobile = "Enter a valid 10-digit mobile number."; if (!f.consent) er.consent = "Please accept to continue."; }
    return er;
  };
  const next = () => { const er = validate(step); setErr(er); if (!Object.keys(er).length) setStep(step + 1); else setTimeout(scrollToError, 40); };
  const submit = (e) => {
    e.preventDefault();
    const er = validate(5); setErr(er);
    if (Object.keys(er).length) { setTimeout(scrollToError, 40); return; }
    const db = getDb();
    const isDup = (db.requests || []).some((r) => r.type === "buy" && r.mobile === f.mobile && r.category === f.category && r.district === f.district && r.block === f.block);
    if (isDup && !dup) { setDup(true); return; }
    const req = { id: makeId("REQ"), type: "buy", acct: acctEmail(), category: f.category, details: f.details, purpose: f.purpose, district: f.district, block: f.block, panchayat: f.panchayat.trim(), village: f.village.trim(), locality: f.village.trim() || f.panchayat.trim(), areaMin: f.areaMin, areaMax: f.areaMax, area: Number(f.areaMax || f.areaMin || 0), unit: f.unit, budgetMin: f.budgetMin, budgetMax: f.budgetMax, price: Number(f.budgetMax), timeline: f.timeline, funding: f.funding, name: f.name.trim(), mobile: f.mobile, notes: f.notes, status: 0, at: Date.now() };
    const finish = () => { db.requests = (db.requests || []).concat(req); if (!saveDb(db).ok) { toast(t("storageFull")); return; } setDone(req); };
    setBusy(true);
    submitRemote("submit_request", reqPayload(req)).then((res) => { setBusy(false); if (!res.ok) { toast(res.error); return; } finish(); if (res.queued) toast(QUEUED_MSG); });
  };
  useEffect(() => { if (done) scrollTopNow(); }, [done]);
  const stepRef = useRef(true);
  useEffect(() => { if (stepRef.current) { stepRef.current = false; return; } const el = document.getElementById("form-top"); if (el && el.scrollIntoView) el.scrollIntoView({ block: "start" }); }, [step]);
  const sqMax = toSqft(f.areaMax, f.unit, settings.sqftPerKatha);
  const Sel = ({ id, label, k, opts, error, h }) => <SearchSelect id={id} label={label} value={f[k]} options={opts} error={error} hint={h} onChange={(v) => { setDup(false); setF((s) => ({ ...s, [k]: v })); }} />;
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
  return (
    <FormShell kind="buy" step={step}>
      <form className="card formcard" onSubmit={submit} noValidate>
        <StepHead kind="buy" step={step} />
        {step === 0 && <div>
          <SearchSelect id="b-cat" label={L("What do you want to buy or rent?", "आप क्या खरीदना या किराये पर लेना चाहते हैं?", "آپ کیا خریدنا یا کرائے پر لینا چاہتے ہیں؟")} value={f.category} options={CATEGORIES.map((c) => ({ v: c.slug, l: c.name[LANG_IDX[lang]] }))} error={err.category} onChange={(v) => { setDup(false); setF((s) => ({ ...s, category: v, details: s.category === v ? s.details : {} })); }} />
          {Sel({ id: "b-purpose", label: L("Why do you need it?", "आपको यह क्यों चाहिए?", "آپ کو یہ کیوں چاہیے؟"), k: "purpose", opts: PURPOSE_OPTS, error: err.purpose })}
        </div>}
        {step === 1 && <div>
          <p className="hint" style={{ marginTop: 8 }}>{L("Choose where you want the property. Panchayat and Village are optional: leave them empty if you are flexible.", "बताइए प्रॉपर्टी कहाँ चाहिए। पंचायत और गाँव वैकल्पिक हैं: लचीले हों तो खाली छोड़ दें।", "بتائیے پراپرٹی کہاں چاہیے۔ پنچایت اور گاؤں اختیاری ہیں: لچک ہو تو خالی چھوڑ دیں۔")}</p>
          <LocationPicker value={f} errors={err} onChange={(patch) => { setDup(false); setF((x) => ({ ...x, ...patch })); }} />
        </div>}
        {step === 2 && <div>
          <Field id="b-bmax" label={L("Maximum budget (₹)", "अधिकतम बजट (₹)", "زیادہ سے زیادہ بجٹ (₹)")} hint={hint("budget")} error={err.budgetMax}><input id="b-bmax" className="inp" dir="ltr" inputMode="numeric" placeholder={ex("budget")} value={f.budgetMax} onChange={num("budgetMax")} /></Field>
          {Number(f.budgetMax) > 0 && <p className="hint" dir="ltr">= {fmtINR(f.budgetMax)}</p>}
          <Field id="b-bmin" label={L("Minimum budget (₹, optional)", "न्यूनतम बजट (₹, वैकल्पिक)", "کم از کم بجٹ (₹، اختیاری)")} error={err.budgetMin}><input id="b-bmin" className="inp" dir="ltr" inputMode="numeric" placeholder={ex("amt")} value={f.budgetMin} onChange={num("budgetMin")} /></Field>
          <Field id="b-amin" label={L("Area you need (optional)", "आपको कितना क्षेत्रफल चाहिए (वैकल्पिक)", "آپ کو کتنا رقبہ چاہیے (اختیاری)")} hint={hint("area")} error={err.areaMin}>
            <div style={{ display: "flex", gap: 8 }}>
              <input id="b-amin" className="inp" dir="ltr" inputMode="decimal" placeholder={L("From, e.g. 3", "से, जैसे: 3", "سے، مثال: 3")} value={f.areaMin} onChange={num("areaMin")} />
              <input id="b-amax" className="inp" dir="ltr" inputMode="decimal" aria-label={L("To", "तक", "تک")} placeholder={L("To, e.g. 6", "तक, जैसे: 6", "تک، مثال: 6")} value={f.areaMax} onChange={num("areaMax")} />
            </div>
          </Field>
          <SearchSelect id="b-unit" label={L("Unit", "इकाई", "اکائی")} value={f.unit} options={UNITS} onChange={(v) => setF((s) => ({ ...s, unit: v }))} />
          {sqMax ? <p className="hint" dir="ltr">≈ {fmtNum(sqMax, 0)} Sq ft ({L("upper limit", "ऊपरी सीमा", "بالائی حد")})</p> : null}
        </div>}
        {step === 3 && <DetailFields kind="buy" category={f.category} value={f.details} errors={err} onChange={(dt) => { setDup(false); setF((x) => ({ ...x, details: dt })); }} />}
        {step === 4 && <div>
          {Sel({ id: "b-time", label: L("When do you want to buy?", "आप कब खरीदना चाहते हैं?", "آپ کب خریدنا چاہتے ہیں؟"), k: "timeline", opts: TIMELINE_OPTS, error: err.timeline })}
          {Sel({ id: "b-fund", label: L("How will you pay? (optional)", "भुगतान कैसे करेंगे? (वैकल्पिक)", "ادائیگی کیسے کریں گے؟ (اختیاری)"), k: "funding", opts: FUND_OPTS })}
          <Field id="b-notes" label={L("Anything else we should know? (optional)", "और कुछ बताना है? (वैकल्पिक)", "کچھ اور بتانا ہے؟ (اختیاری)")} hint={hint("need")}><textarea id="b-notes" className="inp" style={{ height: 90, padding: 12 }} placeholder={ex("need")} value={f.notes} onChange={up("notes")} /></Field>
        </div>}
        {step === 5 && <div>
          <Field id="b-name" label={L("Your name", "आपका नाम", "آپ کا نام")} error={err.name}><input id="b-name" className="inp" autoComplete="name" placeholder={ex("name")} value={f.name} onChange={up("name")} /></Field>
          <Field id="b-mobile" label={L("Mobile number", "मोबाइल नंबर", "موبائل نمبر")} hint={hint("mobile")} error={err.mobile}><input id="b-mobile" className="inp" dir="ltr" inputMode="numeric" autoComplete="tel-national" placeholder={ex("mobile")} value={f.mobile} onChange={(e) => { setDup(false); setF((s) => ({ ...s, mobile: cleanMobile(e.target.value) })); }} /></Field>
          <label className="chk"><input id="b-consent" type="checkbox" checked={f.consent} onChange={up("consent")} /> {L("I agree to be contacted privately.", "मैं निजी तौर पर संपर्क किए जाने से सहमत हूँ।", "میں نجی طور پر رابطے سے متفق ہوں۔")}</label>
          <Err m={err.consent} />
          {dup && <div className="err" role="alert">{L("A similar request from this number already exists. Press Submit again to send it anyway.", "इस नंबर से मिलता-जुलता अनुरोध पहले से है। फिर भी भेजना हो तो दोबारा Submit दबाएँ।", "اس نمبر سے ملتی جلتی درخواست پہلے سے موجود ہے۔ پھر بھی بھیجنی ہو تو دوبارہ Submit دبائیں۔")}</div>}
        </div>}
        <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
          {step > 0 && <button key="back" type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => { setErr({}); setStep(step - 1); }}>{L("Back", "पीछे", "واپس")}</button>}
          {step < 5 ? <button key="next" type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={next}>{L("Next", "आगे", "آگے")} ›</button> : <button key="submit" type="submit" disabled={busy} className="btn btn-primary" style={{ flex: 1 }}>{L("Submit requirement", "ज़रूरत भेजें", "ضرورت بھیجیں")}</button>}
        </div>
      </form>
    </FormShell>
  );
}

export { BUY_LAST, BuyRequestPage, EX, FUND_OPTS, HINT, HOME_ACTIVE, PURPOSE_OPTS, TIMELINE_OPTS, ex, hint, same };
