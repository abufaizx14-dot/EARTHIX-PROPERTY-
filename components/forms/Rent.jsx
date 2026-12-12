"use client";
import React, { useEffect, useRef, useState } from "react";
import { useLang } from "@/components/core/lang";
import { CATEGORIES, LANG_IDX, UNITS, fmtINR, waLink } from "@/lib/app/constants";
import { DetailFields, FormShell, LocationPicker, SearchSelect, FormProgress, missingDetails, scrollToError } from "@/components/forms/FormKit";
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
import { useConsentGate } from "@/components/forms/ConsentBox";
import { TIMELINE_OPTS, ex, hint, ContactStep, TwoStepNav, contactErrors } from "@/components/forms/BuyRequest";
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
  const step = 1;
  const cg = useConsentGate("contact");
  const [f, setF] = useState({ name: "", mobile: "", consent: false, role: "", category: "", district: "", block: "", panchayat: "", village: "", rent: "", photos: [], notes: "" });
  const [err, setErr] = useState({}), [dup, setDup] = useState(false), [done, setDone] = useState(null), [busy, setBusy] = useState(false);
  const [gate, setGate] = useState(null); // set while the owner must verify the email with an OTP
  const out = f.role === "out";
  const up = (k) => (e) => { setDup(false); setF((s) => ({ ...s, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value })); };
  const num = (k) => (e) => { setDup(false); setF((s) => ({ ...s, [k]: e.target.value.replace(/[^\d.]/g, "") })); };
  const validate = (s) => {
    if (s === 0) return contactErrors(f, L);
    const er = {};
    if (!f.role) er.role = L("Choose whether you want to give or take a property on rent.", "चुनें कि आप किराये पर देना चाहते हैं या लेना।", "منتخب کریں کہ آپ کرائے پر دینا چاہتے ہیں یا لینا۔");
    if (!f.category) er.category = L("Choose the type of property.", "प्रॉपर्टी का प्रकार चुनें।", "پراپرٹی کی قسم منتخب کریں۔");
    if (!f.district) er.district = L("Choose a district.", "ज़िला चुनें।", "ضلع منتخب کریں۔");
    if (!f.block) er.block = L("Choose a block / anchal.", "प्रखंड / अंचल चुनें।", "بلاک / آنچل منتخب کریں۔");
    if (out && !f.village.trim()) er.village = L("Choose or type the village / mauja.", "गाँव / मौज़ा चुनें या लिखें।", "گاؤں / موضع منتخب کریں یا لکھیں۔");
    if (!(Number(f.rent) > 0)) er.rent = out ? L("Enter the monthly rent you expect.", "अपेक्षित मासिक किराया लिखें।", "متوقع ماہانہ کرایہ لکھیں۔") : L("Enter the most rent you can pay per month.", "महीने में ज़्यादा से ज़्यादा कितना किराया दे सकते हैं, लिखें।", "مہینے میں زیادہ سے زیادہ کتنا کرایہ دے سکتے ہیں، لکھیں۔");
    return er;
  };
  const submit = (e) => {
    e.preventDefault();
    const er = { ...validate(0), ...validate(1) }; setErr(er);
    if (Object.keys(er).length) { setTimeout(scrollToError, 40); return; }
    const db = getDb();
    const isDup = (db.requests || []).some((r) => r.rentFlag === f.role && r.mobile === f.mobile && r.category === f.category && r.district === f.district && r.block === f.block);
    if (isDup && !dup) { setDup(true); return; }
    const place = { district: f.district, block: f.block, panchayat: f.panchayat.trim(), village: f.village.trim(), locality: f.village.trim() || f.panchayat.trim() };
    const who = { name: f.name.trim(), mobile: f.mobile, notes: f.notes, status: 0, at: Date.now() };
    // owners are stored as a "sell" request and tenants as a "buy" request, so admin, dashboard and tracking keep working; rentFlag marks them as rent
    const req = out
      ? Object.assign({ id: makeId("REQ"), type: "sell", rentFlag: "out", acct: acctEmail(), category: f.category, details: { listFor: "For rent" }, mapLink: "", mediaLink: "", photos: f.photos.slice(0, SELL_PHOTO_MAX), area: 0, unit: "Sq ft", price: Number(f.rent), rent: Number(f.rent) }, place, who)
      : Object.assign({ id: makeId("REQ"), type: "buy", rentFlag: "in", acct: acctEmail(), category: f.category, details: {}, purpose: "Rent", areaMin: "", areaMax: "", area: 0, unit: "Sq ft", budgetMin: "", budgetMax: f.rent, price: Number(f.rent) }, place, who);
    const finish = () => { db.requests = (db.requests || []).concat(req); if (!saveDb(db).ok) { toast(t("storageFull")); return; } setDone(req); };
    const send = () => { setBusy(true); submitRemote("submit_request", reqPayload(req)).then((res) => { setBusy(false); if (!res.ok) { toast(res.error); return; } finish(); if (res.queued) toast(QUEUED_MSG); }); };
    // owners must be verified by email OTP before the listing is submitted (it then waits for admin approval)
    cg.ask(() => {
      if (out && !(getDb().session && getDb().session.email)) { setGate({ send }); return; }
      send();
    });
  };
  useEffect(() => { if (done) scrollTopNow(); }, [done]);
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
  const prog = [[!!(f.name.trim().length >= 2), MOBILE_RE.test(f.mobile)], [!!f.role, !!f.category, !!f.district, !!f.block, ...(out ? [!!f.village.trim()] : []), Number(f.rent) > 0]];
  return (
    <FormShell kind="rent">
      <form className="card formcard rent" onSubmit={submit} noValidate onChange={cg.watch}>
        <FormProgress kind="rent" g={prog} />
        <ContactStep pre="r" f={f} setF={setF} err={err} up={up} setDup={setDup} />
        <div className="fsec"><h3 className="fsec-h"><b>2</b>{L("Property details", "प्रॉपर्टी की जानकारी", "پراپرٹی کی تفصیل")}</h3>
          <div className="fld">
            <div className="lbl" id="r-role-l">{L("What do you want to do?", "आप क्या करना चाहते हैं?", "آپ کیا کرنا چاہتے ہیں؟")}</div>
            <div className="rolegrid" role="group" aria-labelledby="r-role-l">
              {roles.map(([k, ic, title, sub]) => <button key={k} type="button" className={"rolecard" + (f.role === k ? " on" : "")} aria-pressed={f.role === k} onClick={() => { setDup(false); setF((s) => (s.role === k ? s : { ...s, role: k })); }}><span className="rc-ic" aria-hidden="true">{ic}</span><b>{title}</b><small>{sub}</small></button>)}
            </div>
            <Err m={err.role} />
          </div>
          <SearchSelect id="r-cat" label={out ? L("Which property will you give on rent?", "आप कौन सी प्रॉपर्टी किराये पर देंगे?", "آپ کون سی پراپرٹی کرائے پر دیں گے؟") : L("What do you want on rent?", "आपको किराये पर क्या चाहिए?", "آپ کو کرائے پر کیا چاہیے؟")} value={f.category} options={CATEGORIES.filter((c) => RENT_CATS.includes(c.slug)).map((c) => ({ v: c.slug, l: c.name[li] }))} error={err.category} onChange={(v) => { setDup(false); setF((s) => ({ ...s, category: v })); }} />
          <p className="hint" style={{ marginTop: 8 }}>{out ? L("Choose district and block, then type the village. We need the village to find the property.", "ज़िला और प्रखंड चुनें, फिर गाँव लिखें। प्रॉपर्टी ढूँढने के लिए गाँव ज़रूरी है।", "ضلع اور بلاک منتخب کریں، پھر گاؤں لکھیں۔ پراپرٹی ڈھونڈنے کے لیے گاؤں ضروری ہے۔") : L("Choose district and block. Panchayat and village are optional: leave them empty if you are flexible.", "ज़िला और प्रखंड चुनें। पंचायत और गाँव वैकल्पिक हैं: लचीले हों तो खाली छोड़ दें।", "ضلع اور بلاک منتخب کریں۔ پنچایت اور گاؤں اختیاری ہیں: لچک ہو تو خالی چھوڑ دیں۔")}</p>
          <LocationPicker value={f} errors={err} onChange={(patch) => { setDup(false); setF((x) => ({ ...x, ...patch })); }} />
          <Field id="r-rent" label={out ? L("Expected monthly rent (₹)", "अपेक्षित मासिक किराया (₹)", "متوقع ماہانہ کرایہ (₹)") : L("Maximum monthly rent (₹)", "अधिकतम मासिक किराया (₹)", "زیادہ سے زیادہ ماہانہ کرایہ (₹)")} hint={hint("price")} error={err.rent}><input id="r-rent" className="inp" dir="ltr" inputMode="numeric" placeholder={ex("price")} value={f.rent} onChange={num("rent")} /></Field>
          {Number(f.rent) > 0 && <p className="hint" dir="ltr">= {fmtINR(Number(f.rent))} {L("per month", "प्रति माह", "ماہانہ")}</p>}
          {out && <PhotoPicker photos={f.photos} onChange={(arr) => { setDup(false); setF((x) => ({ ...x, photos: arr })); }} />}
          <Field id="r-notes" label={L("Anything else? (optional)", "और कुछ? (वैकल्पिक)", "کچھ اور؟ (اختیاری)")} hint={hint(out ? "notes" : "need")}><textarea id="r-notes" className="inp" style={{ height: 72, padding: 12 }} placeholder={ex(out ? "notes" : "need")} value={f.notes} onChange={up("notes")} /></Field>
          {dup && <div className="err" role="alert">{L("A similar request from this number already exists. Press Submit again to send it anyway.", "इस नंबर से मिलता-जुलता अनुरोध पहले से है। फिर भी भेजना हो तो दोबारा Submit दबाएँ।", "اس نمبر سے ملتی جلتی درخواست پہلے سے موجود ہے۔ پھر بھی بھیجنی ہو تو دوبارہ Submit دبائیں۔")}</div>}
        </div>
        {cg.on ? cg.render(busy, f.name.trim() + " · " + f.mobile) : <TwoStepNav busy={busy} submitLabel={L("Submit rent request", "किराये का अनुरोध भेजें", "کرائے کی درخواست بھیجیں")} />}
      </form>
    </FormShell>
  );
}

export { RENT_CATS, RENT_DOCS, RENT_STAY_OPTS, RentPage };
