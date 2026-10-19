"use client";
import React, { useEffect, useRef, useState } from "react";
import { useLang } from "@/components/core/lang";
import { CATEGORIES, LANG_IDX, UNITS, fmtINR, waLink } from "@/lib/app/constants";
import { DetailFields, FormShell, LocationPicker, SearchSelect, StepHead, missingDetails, scrollToError } from "@/components/forms/FormKit";
import { safeUrl } from "@/components/property/PropertyMedia";
import { MOBILE_RE, acctEmail, cleanMobile, makeId } from "@/lib/app/helpers";
import { getDb, saveDb } from "@/lib/app/store";
import { PhotoPicker, SELL_PHOTO_MAX } from "@/components/forms/Sell";
import { REMOTE, submitRemote } from "@/lib/app/backend";
import { QUEUED_MSG, reqPayload } from "@/lib/app/backend";
import { scrollTopNow } from "@/lib/app/nav";
import { PageHead } from "@/components/pages/PropertyPages";
import { DOC_NOTE, Err, Field } from "@/components/forms/Meeting";
import { waText } from "@/components/layout/Misc";
import { WhatsAppIcon } from "@/components/core/media";
import { openMeeting } from "@/components/core/Logo";
import { TIMELINE_OPTS, ex, hint } from "@/components/forms/BuyRequest";
import { OtpGate } from "@/components/forms/OtpGate";
import { A } from "@/components/core/A";


// ---------- RENT PAGE: one form, two roles. Owners give a property on rent, tenants ask for a rental. ----------
const RENT_CATS = ["rental", "house", "flat", "hostel", "shop", "office", "warehouse"];

const RENT_STAY_OPTS = ["Up to 6 months", "About 1 year", "2 years or more", "Not sure yet"];

const RENT_DOCS = {
  out: [
    ["Aadhaar card of the owner", "मालिक का आधार कार्ड", "مالک کا آدھار کارڈ"],
    ["Ownership paper (registry, jamabandi or holding-tax receipt)", "मालिकाना काग़ज़ (रजिस्ट्री, जमाबंदी या होल्डिंग टैक्स रसीद)", "ملکیت کا کاغذ (رجسٹری، جمع بندی یا ہولڈنگ ٹیکس رسید)"],
    ["Latest electricity bill of the property", "प्रॉपर्टी का ताज़ा बिजली बिल", "پراپرٹی کا تازہ بجلی بل"],
    ["Rent agreement format you prefer (if any)", "आप जो किराया एग्रीमेंट चाहते हों (यदि हो)", "کرایہ نامے کا جو فارمیٹ آپ چاہیں (اگر ہو)"],
  ],
  in: [
    ["Aadhaar of every adult who will stay", "रहने वाले हर वयस्क का आधार", "رہنے والے ہر بالغ کا آدھار"],
    ["1 passport photo", "1 पासपोर्ट फ़ोटो", "1 پاسپورٹ فوٹو"],
    ["Work ID, college ID or a job letter", "काम / कॉलेज का पहचान पत्र या नौकरी का पत्र", "کام / کالج کا شناختی کارڈ یا ملازمت کا خط"],
    ["Earlier landlord's reference (if any)", "पिछले मकान मालिक का संदर्भ (यदि हो)", "پچھلے مالک مکان کا حوالہ (اگر ہو)"],
  ],
};

function RentPage({ settings, toast }) {
  const { lang, t } = useLang();
  const li = LANG_IDX[lang] ?? 0;
  const L = (en, hi, ur) => [en, hi, ur][li];
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ role: "", category: "", details: {}, district: "", block: "", panchayat: "", village: "", rent: "", rentMin: "", area: "", unit: "Sq ft", mapLink: "", mediaLink: "", photos: [], timeline: "", stay: "", name: "", mobile: "", notes: "", consent: false });
  const [err, setErr] = useState({}), [dup, setDup] = useState(false), [done, setDone] = useState(null), [busy, setBusy] = useState(false);
  const [gate, setGate] = useState(null); // set while the owner must verify the email with an OTP
  const out = f.role === "out";
  const up = (k) => (e) => { setDup(false); setF((s) => ({ ...s, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value })); };
  const num = (k) => (e) => { setDup(false); setF((s) => ({ ...s, [k]: e.target.value.replace(/[^\d.]/g, "") })); };
  const validate = (s) => {
    const er = {};
    if (s === 0) {
      if (!f.role) er.role = L("Choose whether you want to give or take a property on rent.", "चुनें कि आप किराये पर देना चाहते हैं या लेना।", "منتخب کریں کہ آپ کرائے پر دینا چاہتے ہیں یا لینا۔");
      if (!f.category) er.category = L("Choose the type of property.", "प्रॉपर्टी का प्रकार चुनें।", "پراپرٹی کی قسم منتخب کریں۔");
    }
    if (s === 1) {
      if (!f.district) er.district = L("Choose a district.", "ज़िला चुनें।", "ضلع منتخب کریں۔");
      if (!f.block) er.block = L("Choose a block / anchal.", "ब्लॉक / अंचल चुनें।", "بلاک / انچل منتخب کریں۔");
      if (out && !f.panchayat.trim()) er.panchayat = L("Choose or type the panchayat / halka.", "पंचायत / हल्का चुनें या लिखें।", "پنچایت / حلقہ منتخب کریں یا لکھیں۔");
      if (out && !f.village.trim()) er.village = L("Choose or type the village / mauja.", "गाँव / मौजा चुनें या लिखें।", "گاؤں / موضع منتخب کریں یا لکھیں۔");
    }
    if (s === 2) {
      if (!(Number(f.rent) > 0)) er.rent = out ? L("Enter the monthly rent you expect.", "अपेक्षित मासिक किराया लिखें।", "متوقع ماہانہ کرایہ لکھیں۔") : L("Enter the most rent you can pay per month.", "आप महीने में ज़्यादा से ज़्यादा कितना किराया दे सकते हैं, लिखें।", "آپ ماہانہ زیادہ سے زیادہ کتنا کرایہ دے سکتے ہیں، لکھیں۔");
      else if (!out && Number(f.rentMin) > Number(f.rent)) er.rentMin = L("Minimum cannot be above the maximum.", "न्यूनतम, अधिकतम से ज़्यादा नहीं हो सकता।", "کم از کم، زیادہ سے زیادہ سے بڑا نہیں ہو سکتا۔");
    }
    if (s === 3 && out) Object.assign(er, missingDetails("rentout", f.category, f.details));
    if (s === 4) {
      if (!out && !f.timeline) er.timeline = L("Choose when you want to move in.", "चुनें कि आप कब रहने आना चाहते हैं।", "منتخب کریں کہ آپ کب منتقل ہونا چاہتے ہیں۔");
      if (out && f.mapLink.trim() && !safeUrl(f.mapLink)) er.mapLink = L("Paste the full link starting with https://", "https:// से शुरू होने वाला पूरा लिंक डालें", "https:// سے شروع ہونے والا پورا لنک ڈالیں");
      if (out && f.mediaLink.trim() && !safeUrl(f.mediaLink)) er.mediaLink = L("Paste the full link starting with https://", "https:// से शुरू होने वाला पूरा लिंक डालें", "https:// سے شروع ہونے والا پورا لنک ڈالیں");
    }
    if (s === 5) {
      if (f.name.trim().length < 2) er.name = L("Enter your name.", "अपना नाम लिखें।", "اپنا نام لکھیں۔");
      if (!MOBILE_RE.test(f.mobile)) er.mobile = L("Enter a valid 10-digit mobile number.", "सही 10 अंकों का मोबाइल नंबर लिखें।", "درست 10 ہندسوں کا موبائل نمبر لکھیں۔");
      if (!f.consent) er.consent = L("Please accept to continue.", "आगे बढ़ने के लिए सहमति दें।", "آگے بڑھنے کے لیے اتفاق کریں۔");
    }
    return er;
  };
  const next = () => { const er = validate(step); setErr(er); if (!Object.keys(er).length) setStep(step + 1); else setTimeout(scrollToError, 40); };
  const submit = (e) => {
    e.preventDefault();
    const er = validate(5); setErr(er);
    if (Object.keys(er).length) { setTimeout(scrollToError, 40); return; }
    const db = getDb();
    const isDup = (db.requests || []).some((r) => r.rentFlag === f.role && r.mobile === f.mobile && r.category === f.category && r.district === f.district && r.block === f.block);
    if (isDup && !dup) { setDup(true); return; }
    const place = { district: f.district, block: f.block, panchayat: f.panchayat.trim(), village: f.village.trim(), locality: f.village.trim() || f.panchayat.trim() };
    const who = { name: f.name.trim(), mobile: f.mobile, notes: f.notes, status: 0, at: Date.now() };
    // owners are stored as a "sell" request and tenants as a "buy" request, so admin, dashboard and tracking keep working; rentFlag marks them as rent
    const req = out
      ? Object.assign({ id: makeId("REQ"), type: "sell", rentFlag: "out", acct: acctEmail(), category: f.category, details: Object.assign({}, f.details, { listFor: "For rent" }), mapLink: f.mapLink.trim(), mediaLink: f.mediaLink.trim(), photos: f.photos.slice(0, SELL_PHOTO_MAX), area: Number(f.area) || 0, unit: f.unit, price: Number(f.rent) }, place, who)
      : Object.assign({ id: makeId("REQ"), type: "buy", rentFlag: "in", acct: acctEmail(), category: f.category, details: f.details, purpose: "Rent", areaMin: "", areaMax: "", area: 0, unit: f.unit, budgetMin: f.rentMin, budgetMax: f.rent, price: Number(f.rent), timeline: f.timeline, funding: "", stay: f.stay }, place, who);
    const finish = () => { db.requests = (db.requests || []).concat(req); if (!saveDb(db).ok) { toast(t("storageFull")); return; } setDone(req); };
    const send = () => { setBusy(true); submitRemote("submit_request", reqPayload(req)).then((res) => { setBusy(false); if (!res.ok) { toast(res.error); return; } finish(); if (res.queued) toast(QUEUED_MSG); }); };
    // owners must be verified by email OTP before the listing is submitted (it then waits for admin approval)
    if (out && !(getDb().session && getDb().session.email)) { setGate({ send }); return; }
    send();
  };
  useEffect(() => { if (done) scrollTopNow(); }, [done]);
  const stepRef = useRef(true);
  useEffect(() => { if (stepRef.current) { stepRef.current = false; return; } const el = document.getElementById("form-top"); if (el && el.scrollIntoView) el.scrollIntoView({ block: "start" }); }, [step]);
  const Sel = ({ id, label, k, opts, error }) => <SearchSelect id={id} label={label} value={f[k]} options={opts} error={error} onChange={(v) => { setDup(false); setF((s) => ({ ...s, [k]: v })); }} />;
  if (gate) return <OtpGate onVerified={() => { const s = gate.send; setGate(null); s(); }} onCancel={() => setGate(null)} />;
  if (done) {
    const o = done.rentFlag === "out";
    return (
      <div className="wrap" style={{ maxWidth: 560, paddingBottom: 48 }}>
        <PageHead pill={L("Rent", "किराया", "کرایہ")} plain={L("Request ", "आपका अनुरोध ", "آپ کی درخواست ")} hl={L("received.", "मिल गया।", "مل گئی۔")} />
        <div className="card">
          <p className="cb"><b>{L("Request ID:", "अनुरोध ID:", "درخواست ID:")}</b> <span dir="ltr">{done.id}</span></p>
          <p className="cb">{o
            ? L("We will call you, check the property and find a verified tenant privately. Nothing is published.", "हम आपको कॉल करेंगे, प्रॉपर्टी देखेंगे और निजी तौर पर जाँचा हुआ किरायेदार ढूँढेंगे। कुछ भी सार्वजनिक नहीं होता।", "ہم آپ کو کال کریں گے، پراپرٹی دیکھیں گے اور نجی طور پر جانچا ہوا کرایہ دار ڈھونڈیں گے۔ کچھ بھی عوامی نہیں ہوتا۔")
            : L("We will call you to understand your need and show matching rentals privately. Nothing is published.", "हम आपको कॉल करके आपकी ज़रूरत समझेंगे और मेल खाते किराये के मकान निजी तौर पर दिखाएँगे। कुछ भी सार्वजनिक नहीं होता।", "ہم آپ کو کال کر کے آپ کی ضرورت سمجھیں گے اور موزوں کرائے کی پراپرٹی نجی طور پر دکھائیں گے۔ کچھ بھی عوامی نہیں ہوتا۔")}</p>
          <b style={{ color: "var(--ink)" }}>{L("Documents to bring to your meeting", "मीटिंग में लाने वाले दस्तावेज़", "میٹنگ میں لانے والے کاغذات")}</b>
          <ul style={{ paddingInlineStart: 18, fontSize: 14 }}>{RENT_DOCS[o ? "out" : "in"].map((d) => <li key={d[0]}>{d[li]}</li>)}</ul>
          <p style={{ fontSize: 12.5 }}>{DOC_NOTE}</p>
          <div className="stack">
            <A className="btn btn-wa" href={waLink(settings.whatsapp, waText("rent", done, lang))} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={18} />{L("Confirm on WhatsApp", "व्हाट्सऐप पर पुष्टि करें", "واٹس ایپ پر تصدیق کریں")}</A>
            <button type="button" className="btn btn-primary" onClick={() => openMeeting(o ? "sell" : "buy")}>{t("bookMeeting")}</button>
            <A className="btn btn-outline" href="#/track">{L("Track my request", "मेरा अनुरोध ट्रैक करें", "میری درخواست ٹریک کریں")}</A>
            <A className="btn btn-outline" href="#/">{L("Back to home", "होम पर वापस जाएँ", "ہوم پر واپس جائیں")}</A>
          </div>
        </div>
      </div>
    );
  }
  const roles = [
    ["out", "🏠", L("I want to give my property on rent", "मैं अपनी प्रॉपर्टी किराये पर देना चाहता/चाहती हूँ", "میں اپنی پراپرٹی کرائے پر دینا چاہتا/چاہتی ہوں"), L("Owner: house, flat, room, shop, hostel, office or godown", "मालिक: मकान, फ्लैट, कमरा, दुकान, हॉस्टल, ऑफ़िस या गोदाम", "مالک: مکان، فلیٹ، کمرہ، دکان، ہاسٹل، دفتر یا گودام")],
    ["in", "🔑", L("I need a property on rent", "मुझे किराये पर प्रॉपर्टी चाहिए", "مجھے کرائے پر پراپرٹی چاہیے"), L("Tenant: tell us your need and budget, we find a match", "किरायेदार: अपनी ज़रूरत और बजट बताइए, हम मेल ढूँढेंगे", "کرایہ دار: اپنی ضرورت اور بجٹ بتائیے، ہم موزوں پراپرٹی ڈھونڈیں گے")],
  ];
  return (
    <FormShell kind="rent" step={step}>
      <form className="card formcard rent" onSubmit={submit} noValidate>
        <StepHead kind="rent" step={step} />
        {step === 0 && <div>
          <div className="fld">
            <div className="lbl" id="r-role-l">{L("What do you want to do?", "आप क्या करना चाहते हैं?", "آپ کیا کرنا چاہتے ہیں؟")}</div>
            <div className="rolegrid" role="group" aria-labelledby="r-role-l">
              {roles.map(([k, ic, title, sub]) => <button key={k} type="button" className={"rolecard" + (f.role === k ? " on" : "")} aria-pressed={f.role === k} onClick={() => { setDup(false); setF((s) => (s.role === k ? s : { ...s, role: k, details: {} })); }}><span className="rc-ic" aria-hidden="true">{ic}</span><b>{title}</b><small>{sub}</small></button>)}
            </div>
            <Err m={err.role} />
          </div>
          <SearchSelect id="r-cat" label={out ? L("Which property will you give on rent?", "आप कौन सी प्रॉपर्टी किराये पर देंगे?", "آپ کون سی پراپرٹی کرائے پر دیں گے؟") : L("What do you want on rent?", "आपको किराये पर क्या चाहिए?", "آپ کو کرائے پر کیا چاہیے؟")} value={f.category} options={CATEGORIES.filter((c) => RENT_CATS.includes(c.slug)).map((c) => ({ v: c.slug, l: c.name[li] }))} error={err.category} onChange={(v) => { setDup(false); setF((s) => ({ ...s, category: v, details: s.category === v ? s.details : {} })); }} />
        </div>}
        {step === 1 && <div>
          <p className="hint" style={{ marginTop: 8 }}>{out ? L("Choose where the property is. Panchayat and village are needed so we can find it.", "बताइए प्रॉपर्टी कहाँ है। पंचायत और गाँव ज़रूरी हैं ताकि हम उसे ढूँढ सकें।", "بتائیے پراپرٹی کہاں ہے۔ پنچایت اور گاؤں ضروری ہیں تاکہ ہم اسے ڈھونڈ سکیں۔") : L("Choose where you want to stay. Panchayat and village are optional: leave them empty if you are flexible.", "बताइए आप कहाँ रहना चाहते हैं। पंचायत और गाँव वैकल्पिक हैं: लचीले हों तो खाली छोड़ दें।", "بتائیے آپ کہاں رہنا چاہتے ہیں۔ پنچایت اور گاؤں اختیاری ہیں: لچک ہو تو خالی چھوڑ دیں۔")}</p>
          <LocationPicker value={f} errors={err} onChange={(patch) => { setDup(false); setF((x) => ({ ...x, ...patch })); }} />
        </div>}
        {step === 2 && <div>
          <Field id="r-rent" label={out ? L("Expected monthly rent (₹)", "अपेक्षित मासिक किराया (₹)", "متوقع ماہانہ کرایہ (₹)") : L("Maximum monthly rent (₹)", "अधिकतम मासिक किराया (₹)", "زیادہ سے زیادہ ماہانہ کرایہ (₹)")} hint={hint("price")} error={err.rent}><input id="r-rent" className="inp" dir="ltr" inputMode="numeric" placeholder={ex("price")} value={f.rent} onChange={num("rent")} /></Field>
          {Number(f.rent) > 0 && <p className="hint" dir="ltr">= {fmtINR(Number(f.rent))} {L("per month", "प्रति माह", "ماہانہ")}</p>}
          {!out && <Field id="r-rmin" label={L("Minimum monthly rent (₹, optional)", "न्यूनतम मासिक किराया (₹, वैकल्पिक)", "کم از کم ماہانہ کرایہ (₹، اختیاری)")} error={err.rentMin}><input id="r-rmin" className="inp" dir="ltr" inputMode="numeric" placeholder={ex("amt")} value={f.rentMin} onChange={num("rentMin")} /></Field>}
          {out && <div>
            <Field id="r-area" label={L("Total area (optional)", "कुल क्षेत्रफल (वैकल्पिक)", "کل رقبہ (اختیاری)")} hint={hint("area")}><input id="r-area" className="inp" dir="ltr" inputMode="decimal" placeholder={ex("area")} value={f.area} onChange={num("area")} /></Field>
            <SearchSelect id="r-unit" label={L("Unit", "इकाई", "اکائی")} value={f.unit} options={UNITS} onChange={(v) => { setDup(false); setF((s) => ({ ...s, unit: v })); }} />
            <p className="hint">{L("Security deposit and other rent terms come in the next step.", "सिक्योरिटी डिपॉज़िट और किराये की बाकी शर्तें अगले चरण में पूछी जाएँगी।", "سیکیورٹی ڈپازٹ اور کرائے کی باقی شرائط اگلے مرحلے میں پوچھی جائیں گی۔")}</p>
          </div>}
        </div>}
        {step === 3 && <DetailFields kind={out ? "rentout" : "rentin"} category={f.category} value={f.details} errors={err} onChange={(dt) => { setDup(false); setF((x) => ({ ...x, details: dt })); }} />}
        {step === 4 && (out ? <div>
          <Field id="r-map" label={L("Google Maps link of the exact place (optional)", "सही जगह का Google Maps लिंक (वैकल्पिक)", "صحیح جگہ کا گوگل میپس لنک (اختیاری)")} hint={L("Open the place in Google Maps, tap Share and paste the link.", "जगह को Google Maps में खोलें, Share दबाएँ और लिंक यहाँ डालें।", "جگہ کو گوگل میپس میں کھولیں، شیئر دبائیں اور لنک یہاں ڈالیں۔")} error={err.mapLink}><input id="r-map" className="inp" dir="ltr" inputMode="url" placeholder="https://maps.app.goo.gl/..." value={f.mapLink} onChange={up("mapLink")} /></Field>
          <PhotoPicker photos={f.photos} onChange={(arr) => { setDup(false); setF((x) => ({ ...x, photos: arr })); }} />
          <Field id="r-media" label={L("Video link (optional)", "वीडियो लिंक (वैकल्पिक)", "ویڈیو لنک (اختیاری)")} hint={L("YouTube, Google Drive or any public link.", "YouTube, Google Drive या कोई भी सार्वजनिक लिंक।", "یوٹیوب، گوگل ڈرائیو یا کوئی بھی عوامی لنک۔")} error={err.mediaLink}><input id="r-media" className="inp" dir="ltr" inputMode="url" placeholder="https://..." value={f.mediaLink} onChange={up("mediaLink")} /></Field>
          <Field id="r-notes" label={L("Anything else tenants should know? (optional)", "किरायेदार को और कुछ जानना चाहिए? (वैकल्पिक)", "کرایہ دار کو اور کچھ جاننا چاہیے؟ (اختیاری)")} hint={hint("notes")}><textarea id="r-notes" className="inp" style={{ height: 90, padding: 12 }} placeholder={ex("notes")} value={f.notes} onChange={up("notes")} /></Field>
        </div> : <div>
          {Sel({ id: "r-time", label: L("When do you want to move in?", "आप कब रहने आना चाहते हैं?", "آپ کب منتقل ہونا چاہتے ہیں؟"), k: "timeline", opts: TIMELINE_OPTS, error: err.timeline })}
          {Sel({ id: "r-stay", label: L("How long will you stay? (optional)", "कितने समय रहेंगे? (वैकल्पिक)", "کتنی مدت رہیں گے؟ (اختیاری)"), k: "stay", opts: RENT_STAY_OPTS })}
          <Field id="r-notes" label={L("Anything else we should know? (optional)", "और कुछ बताना है? (वैकल्पिक)", "کچھ اور بتانا ہے؟ (اختیاری)")} hint={hint("need")}><textarea id="r-notes" className="inp" style={{ height: 90, padding: 12 }} placeholder={ex("need")} value={f.notes} onChange={up("notes")} /></Field>
        </div>)}
        {step === 5 && <div>
          <Field id="r-name" label={L("Your name", "आपका नाम", "آپ کا نام")} error={err.name}><input id="r-name" className="inp" autoComplete="name" placeholder={ex("name")} value={f.name} onChange={up("name")} /></Field>
          <Field id="r-mobile" label={L("Mobile number", "मोबाइल नंबर", "موبائل نمبر")} hint={hint("mobile")} error={err.mobile}><input id="r-mobile" className="inp" dir="ltr" inputMode="numeric" autoComplete="tel-national" placeholder={ex("mobile")} value={f.mobile} onChange={(e) => { setDup(false); setF((s) => ({ ...s, mobile: cleanMobile(e.target.value) })); }} /></Field>
          <label className="chk"><input id="r-consent" type="checkbox" checked={f.consent} onChange={up("consent")} /> {L("I agree to be contacted privately.", "मैं निजी तौर पर संपर्क किए जाने से सहमत हूँ।", "میں نجی طور پر رابطے سے متفق ہوں۔")}</label>
          <Err m={err.consent} />
          {dup && <div className="err" role="alert">{L("A similar request from this number already exists. Press Submit again to send it anyway.", "इस नंबर से मिलता-जुलता अनुरोध पहले से है। फिर भी भेजना हो तो दोबारा Submit दबाएँ।", "اس نمبر سے ملتی جلتی درخواست پہلے سے موجود ہے۔ پھر بھی بھیجنی ہو تو دوبارہ Submit دبائیں۔")}</div>}
        </div>}
        <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
          {step > 0 && <button key="back" type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => { setErr({}); setStep(step - 1); }}>{L("Back", "पीछे", "واپس")}</button>}
          {step < 5 ? <button key="next" type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={next}>{L("Next", "आगे", "آگے")} ›</button> : <button key="submit" type="submit" disabled={busy} className="btn btn-primary" style={{ flex: 1 }}>{L("Submit rent request", "किराया अनुरोध भेजें", "کرایہ درخواست بھیجیں")}</button>}
        </div>
      </form>
    </FormShell>
  );
}

export { RENT_CATS, RENT_DOCS, RENT_STAY_OPTS, RentPage };
