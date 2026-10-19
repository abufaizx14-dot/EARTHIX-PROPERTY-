"use client";
import React, { useEffect, useRef, useState } from "react";
import { pick, useLang } from "@/components/core/lang";
import { openMeeting } from "@/components/core/Logo";
import { LANG_IDX, catName, fmtINR, waLink } from "@/lib/app/constants";
import { waText } from "@/components/layout/Misc";
import { navigate } from "@/lib/app/nav";
import { allProps } from "@/components/admin/Admin";
import { DOCS, DOC_NOTE } from "@/components/forms/Meeting";
import { Icon } from "@/components/core/media";
import { LANG_NOW, tr } from "@/lib/i18n";
import { priceSuffix } from "@/lib/app/seed";
import { getDb } from "@/lib/app/store";
import { A } from "@/components/core/A";


// ---------- TAP-TO-OPEN DETAIL SHEETS FOR THE HOME CARDS ----------
// Each card on Home (Why / How it works / Safety) and the hero chips open a sheet with the full story.
// Copy is English + Hindi; Urdu falls back to English through pick().
const INFO = {
  "Nothing is published": { ic: "lock", t: ["Nothing is published", "कुछ भी सार्वजनिक नहीं होता"],
    lead: ["Earthix Property is not a public listing board. Your name, phone number and papers never appear on the website.", "अर्थिक्स प्रॉपर्टी कोई पब्लिक लिस्टिंग बोर्ड नहीं है। आपका नाम, फ़ोन नंबर और कागज़ात वेबसाइट पर कभी नहीं दिखते।"],
    pts: [["Your sell or buy request is seen only by our admin team.", "आपकी बेचने या खरीदने की रिक्वेस्ट सिर्फ़ हमारी एडमिन टीम देखती है।"], ["Showcase listings are samples; owner and document details are shared only after a meeting.", "शोकेस लिस्टिंग सिर्फ़ नमूना हैं; मालिक और कागज़ात की जानकारी मीटिंग के बाद ही दी जाती है।"], ["We introduce a buyer and a seller only when both sides are identified and matched.", "हम खरीदार और विक्रेता का परिचय तभी कराते हैं जब दोनों की पहचान हो चुकी हो और मेल बैठता हो।"], ["No document is uploaded or saved on this website.", "इस वेबसाइट पर कोई दस्तावेज़ अपलोड या सेव नहीं होता।"]],
    cta: [["Sell privately", "निजी तौर पर बेचें", "#/sell"], ["Read the Privacy page", "प्राइवेसी पेज पढ़ें", "#/legal?tab=privacy"]] },
  "Admin-verified listings": { ic: "shield", t: ["Admin-verified listings", "एडमिन-सत्यापित लिस्टिंग"],
    lead: ["A listing gets the Verified badge only after our admin has checked it. Here is what that check covers, and the verified listings live right now.", "किसी लिस्टिंग पर Verified बैज तभी लगता है जब हमारे एडमिन उसे जाँच लेते हैं। नीचे देखिए जाँच में क्या शामिल है और अभी कौन-सी लिस्टिंग verified हैं।"],
    pts: [["Owner identity is matched with Aadhaar and PAN.", "मालिक की पहचान आधार और पैन से मिलाई जाती है।"], ["Khatiyan, mutation and the latest land rent receipt are reviewed.", "खतियान, दाख़िल-ख़ारिज और ताज़ा लगान रसीद देखी जाती है।"], ["Area, location and price are checked against what the owner told us.", "क्षेत्रफल, लोकेशन और कीमत की जाँच मालिक की बताई बात से की जाती है।"], ["Unverified listings are never marked Verified.", "बिना जाँच वाली लिस्टिंग पर कभी Verified नहीं लगता।"]],
    verified: true,
    cta: [["Browse verified listings", "Verified लिस्टिंग देखें", "#/buy?verified=1"], ["Book a free meeting", "मुफ़्त मीटिंग बुक करें", "book"]] },
  "Commission told upfront": { ic: "rupee", t: ["Commission told upfront", "कमीशन पहले ही बताया जाता है"],
    lead: ["You hear our commission in writing before any negotiation starts. There are no surprise charges at the registry table.", "किसी भी मोलभाव से पहले हम कमीशन लिखकर बताते हैं। रजिस्ट्री के समय कोई अचानक चार्ज नहीं।"],
    pts: [["The commission is shared at the first meeting, not after the deal.", "कमीशन पहली मीटिंग में बताया जाता है, डील के बाद नहीं।"], ["Meeting, document check and guidance are free.", "मीटिंग, कागज़ात की जाँच और मार्गदर्शन मुफ़्त हैं।"], ["Never pay anyone advance money just to see a property. Call us if someone asks.", "प्रॉपर्टी देखने के लिए किसी को एडवांस न दें। कोई माँगे तो हमें कॉल करें।"]],
    cta: [["Book a free meeting", "मुफ़्त मीटिंग बुक करें", "book"], ["Ask on WhatsApp", "व्हाट्सऐप पर पूछें", "wa"]] },
  "Document guidance": { ic: "layers", t: ["Document guidance", "कागज़ात का मार्गदर्शन"],
    lead: ["We tell you exactly which papers to bring and what each one is for, so nothing stops your deal at the last step.", "हम बताते हैं कि कौन-से कागज़ लाने हैं और हर कागज़ किसलिए है, ताकि आख़िरी समय पर डील न रुके।"],
    pts: [], docs: "sell", docsBuy: true,
    cta: [["Book a free document check", "मुफ़्त कागज़ात जाँच बुक करें", "book"], ["Open the Land-Records tools", "टूल्स खोलें", "#/tools"]] },
  "Local and on the ground": { ic: "pin", t: ["Local and on the ground", "स्थानीय और ज़मीन से जुड़े"],
    lead: ["Our office is in Simri Bakhtiyarpur, Saharsa. We know the blocks, the villages and the local land units, and we visit the site with you.", "हमारा ऑफ़िस सिमरी बख्तियारपुर, सहरसा में है। हम ब्लॉक, गाँव और स्थानीय ज़मीन की इकाइयाँ जानते हैं और आपके साथ साइट पर जाते हैं।"],
    pts: [["Site visits can be booked for any block in Saharsa district.", "सहरसा ज़िले के किसी भी ब्लॉक के लिए साइट विज़िट बुक हो सकती है।"], ["Katha, dhur, bigha and decimal are all supported in our unit converter.", "हमारे यूनिट कन्वर्टर में कट्ठा, धुर, बीघा और डिसमिल सब मिलते हैं।"]],
    contact: true,
    cta: [["Browse by area", "इलाके से देखें", "#areas"], ["Contact us", "संपर्क करें", "#/contact"]] },
  "One free meeting": { ic: "calendar", t: ["One free meeting", "एक मुफ़्त मीटिंग"],
    lead: ["The first meeting at our office costs nothing and carries no obligation. Bring photocopies and we will go through everything together.", "हमारे ऑफ़िस में पहली मीटिंग बिल्कुल मुफ़्त है और कोई बाध्यता नहीं। फ़ोटोकॉपी लाइए, हम साथ बैठकर सब देखेंगे।"],
    pts: [["Pick a day and time that suits you.", "अपनी सुविधा का दिन और समय चुनिए।"], ["Show originals only; never hand originals to anyone.", "सिर्फ़ मूल कागज़ दिखाइए; किसी को सौंपिए नहीं।"], ["Book even if some papers are missing; we will tell you what to arrange.", "कुछ कागज़ कम हों तब भी बुक करें; क्या बनवाना है हम बताएँगे।"]],
    contact: true,
    cta: [["Book the free meeting", "मुफ़्त मीटिंग बुक करें", "book"]] },
  "Share requirement privately": { ic: "users", t: ["Share requirement privately", "अपनी ज़रूरत निजी तौर पर बताएँ"],
    lead: ["Step 1. Tell us what you want to buy or sell. It takes about three minutes and nothing is published.", "चरण 1. बताइए आप क्या खरीदना या बेचना चाहते हैं। लगभग तीन मिनट लगते हैं और कुछ भी सार्वजनिक नहीं होता।"],
    pts: [["Choose a category: land, house, flat, shop, office, hostel and more.", "श्रेणी चुनिए: ज़मीन, मकान, फ़्लैट, दुकान, ऑफ़िस, हॉस्टल आदि।"], ["Add location, size and the category details.", "लोकेशन, आकार और श्रेणी के विवरण भरिए।"], ["You get a request ID to track the status any time.", "आपको एक रिक्वेस्ट आईडी मिलती है, जिससे कभी भी स्टेटस देख सकते हैं।"]],
    cta: [["I want to buy", "मुझे खरीदना है", "#/buy-request"], ["I want to sell", "मुझे बेचना है", "#/sell"], ["Track my request", "मेरा अनुरोध ट्रैक करें", "#/track"]] },
  "Free meeting & document check": { ic: "calendar", t: ["Free meeting & document check", "मुफ़्त मीटिंग और कागज़ात जाँच"],
    lead: ["Step 2. Meet us with photocopies of your papers. We check them with you and tell you what is missing.", "चरण 2. कागज़ों की फ़ोटोकॉपी लेकर हमसे मिलिए। हम साथ में जाँचते हैं और बताते हैं क्या कम है।"],
    pts: [], docs: "sell", docsBuy: true, contact: true,
    cta: [["Book a free meeting", "मुफ़्त मीटिंग बुक करें", "book"]] },
  "Private matching & introduction": { ic: "sparkle", t: ["Private matching & introduction", "निजी मैचिंग और परिचय"],
    lead: ["Step 3. We match your requirement with verified parties and introduce you only when both sides agree.", "चरण 3. हम आपकी ज़रूरत को verified पक्षों से मिलाते हैं और दोनों की सहमति पर ही परिचय कराते हैं।"],
    pts: [["Matching is by category, block, size and budget.", "मैचिंग श्रेणी, ब्लॉक, आकार और बजट के आधार पर होती है।"], ["Your phone number is never given out before you say yes.", "आपकी हाँ से पहले आपका फ़ोन नंबर किसी को नहीं दिया जाता।"], ["Meetings happen at our office or on site with us present.", "मीटिंग हमारे ऑफ़िस में या हमारी मौजूदगी में साइट पर होती है।"]],
    cta: [["See verified listings", "Verified लिस्टिंग देखें", "#/buy?verified=1"], ["Track my request", "मेरा अनुरोध ट्रैक करें", "#/track"]] },
  "Deal, registry support & commission": { ic: "rupee", t: ["Deal, registry support & commission", "डील, रजिस्ट्री सहयोग और कमीशन"],
    lead: ["Step 4. Once both sides agree we support you through the deal and the registry. The commission was told upfront, so there are no surprises.", "चरण 4. दोनों पक्ष राज़ी हों तो हम डील और रजिस्ट्री में साथ रहते हैं। कमीशन पहले ही बताया जा चुका होता है, इसलिए कोई अचानक बात नहीं।"],
    pts: [["Sale deed, naksha and chauhaddi details are checked before signing.", "बिक्री-पत्र, नक्शा और चौहद्दी की जाँच हस्ताक्षर से पहले होती है।"], ["Mutation (dakhil-kharij) is explained so the buyer is not left stuck.", "दाख़िल-ख़ारिज समझाया जाता है ताकि खरीदार अटके नहीं।"], ["Never pay advance money to anyone outside the agreed process.", "तय प्रक्रिया के बाहर किसी को एडवांस न दें।"]],
    cta: [["Book a free meeting", "मुफ़्त मीटिंग बुक करें", "book"], ["Use the EMI calculator", "EMI कैलकुलेटर खोलें", "#/tools"]] },
  "Identity check": { ic: "users", t: ["Identity check", "पहचान की जाँच"],
    lead: ["Check 1 of 4. Both sides are identified before any introduction, so you only ever meet real, matched people.", "चार जाँचों में से पहली। परिचय से पहले दोनों पक्षों की पहचान होती है, इसलिए आप सिर्फ़ असली और मेल खाते लोगों से मिलते हैं।"],
    pts: [["Aadhaar and PAN are seen in original at our office.", "आधार और पैन हमारे ऑफ़िस में मूल रूप में देखे जाते हैं।"], ["For joint owners, every co-owner is present or gives written consent.", "संयुक्त मालिक हों तो हर सह-मालिक मौजूद हो या लिखित सहमति दे।"], ["If a power of attorney is used, it is read with a lawyer.", "मुख़्तारनामा हो तो उसे वकील के साथ पढ़ा जाता है।"]],
    cta: [["Book a free meeting", "मुफ़्त मीटिंग बुक करें", "book"]] },
  "Documents checked with a lawyer": { ic: "layers", t: ["Documents checked with a lawyer", "वकील के साथ कागज़ात की जाँच"],
    lead: ["Check 2 of 4. Khatiyan, mutation, rent receipt and the sale deed are reviewed with a lawyer before a buyer is introduced.", "चार जाँचों में से दूसरी। खरीदार से परिचय से पहले खतियान, दाख़िल-ख़ारिज, रसीद और बिक्री-पत्र वकील के साथ देखे जाते हैं।"],
    pts: [], docs: "sell",
    cta: [["Book a free document check", "मुफ़्त कागज़ात जाँच बुक करें", "book"]] },
  "Private introductions only": { ic: "lock", t: ["Private introductions only", "सिर्फ़ निजी परिचय"],
    lead: ["Check 3 of 4. No one can get your number from a public listing, because there is none. We connect people one to one.", "चार जाँचों में से तीसरी। पब्लिक लिस्टिंग से आपका नंबर कोई नहीं पा सकता, क्योंकि वह होती ही नहीं। हम लोगों को आमने-सामने जोड़ते हैं।"],
    pts: [["Introductions happen only after both sides say yes.", "परिचय तभी होता है जब दोनों पक्ष हाँ कहते हैं।"], ["Showcase listings never show owner contact details.", "शोकेस लिस्टिंग में मालिक का संपर्क कभी नहीं दिखता।"]],
    cta: [["Read how privacy works", "प्राइवेसी पढ़ें", "#/legal?tab=privacy"], ["Sell privately", "निजी तौर पर बेचें", "#/sell"]] },
  "Never pay advance money": { ic: "rupee", t: ["Never pay advance money", "कभी एडवांस पैसा न दें"],
    lead: ["Check 4 of 4. Never pay anyone to see a property. If someone asks, stop and call us.", "चार जाँचों में से चौथी। प्रॉपर्टी देखने के लिए किसी को पैसे न दें। कोई माँगे तो रुकिए और हमें कॉल कीजिए।"],
    pts: [["Never pay advance money to see a property.", "प्रॉपर्टी देखने के लिए कभी एडवांस न दें।"], ["Meet only at our office with papers in front of you.", "सिर्फ़ हमारे ऑफ़िस में, कागज़ सामने रखकर मिलें।"], ["Check land records on the Bihar Bhumi portal.", "बिहार भूमि पोर्टल पर ज़मीन का रिकॉर्ड जाँचें।"], ["Never hand original documents to anyone.", "मूल कागज़ात किसी को न सौंपें।"]],
    contact: true,
    cta: [["Read the Disclaimer", "डिस्क्लेमर पढ़ें", "#/legal?tab=disclaimer"], ["Ask us on WhatsApp", "व्हाट्सऐप पर पूछें", "wa"]] },
};

INFO["Commission told upfront"].chip = true;

function openInfo(key) { if (INFO[key]) window.dispatchEvent(new CustomEvent("pm-info", { detail: key })); }

function InfoHost({ settings }) {
  const { lang } = useLang();
  const li = lang === "hi" ? 1 : 0;
  const [key, setKey] = useState(null);
  useEffect(() => { const on = (e) => setKey(e.detail); window.addEventListener("pm-info", on); return () => window.removeEventListener("pm-info", on); }, []);
  useEffect(() => {
    if (!key) return undefined;
    const esc = (e) => { if (e.key === "Escape") setKey(null); };
    document.addEventListener("keydown", esc);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = prev; };
  }, [key]);
  const info = key ? INFO[key] : null;
  if (!info) return null;
  const close = () => setKey(null);
  const go = (href) => {
    close();
    if (href === "book") { openMeeting("consult"); return; }
    if (href === "wa") { window.open(waLink(settings.whatsapp, waText("general", {}, lang)), "_blank", "noopener"); return; }
    if (href === "#areas") { const el = document.getElementById("sec-areas"); if (el) el.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    navigate(href);
  };
  const verified = info.verified ? allProps().filter((p) => p.verified).slice(0, 5) : [];
  const docs = info.docs ? (DOCS[info.docs] || []) : [];
  return (
    <div>
      <div className="sheet-bg" onClick={close} />
      <div className="sheet infosheet" role="dialog" aria-modal="true" aria-label={info.t[li]}>
        <div className="sheet-head"><span className="infohead"><span className="tile"><Icon name={info.ic} size={22} /></span><b>{info.t[li]}</b></span><button type="button" className="burger" style={{ width: 40, height: 40 }} aria-label={tr("Close")} onClick={close}><Icon name="close" size={18} /></button></div>
        <div className="sheet-list infobody">
          <p className="infolead">{info.lead[li]}</p>
          {info.pts.length > 0 && <ul className="infopts">{info.pts.map((p) => <li key={p[0]}><span><Icon name="check" size={16} /></span>{p[li]}</li>)}</ul>}
          {docs.length > 0 && <div className="infobox"><h4>{info.docsBuy ? (li ? "बेचने के लिए कागज़ात" : "Papers to bring when selling") : (li ? "कागज़ात जो जाँचे जाते हैं" : "Papers we check")}</h4><ul className="infopts">{docs.map((d) => <li key={d}><span><Icon name="check" size={16} /></span>{d}</li>)}</ul>{info.docsBuy && <h4 style={{ marginTop: 14 }}>{li ? "खरीदने के लिए कागज़ात" : "Papers to bring when buying"}</h4>}{info.docsBuy && <ul className="infopts">{DOCS.buy.map((d) => <li key={d}><span><Icon name="check" size={16} /></span>{d}</li>)}</ul>}<p className="hint">{DOC_NOTE}</p></div>}
          {info.verified && <div className="infobox"><h4>{li ? "अभी की Verified लिस्टिंग" : "Verified listings right now"}</h4>{verified.length === 0 ? <p className="hint">{li ? "अभी कोई verified लिस्टिंग नहीं है। जल्द ही जुड़ेंगी।" : "No verified listing is live at the moment. New ones are added after admin checks."}</p> : verified.map((p) => <A key={p.id} className="infolist" href={"#/property/" + p.id} onClick={close}><b>{pick(p.title, lang)}</b><span>{catName(p.category, lang)} · {p.block} · {fmtINR(p.price)}{priceSuffix(p) ? (li ? " / माह" : " / month") : ""}</span></A>)}</div>}
          {info.contact && <div className="infobox"><h4>{li ? "हमारा ऑफ़िस" : "Our office"}</h4><p className="hint" style={{ color: "var(--body)" }}>{pick(settings.address, lang)}<br />{pick(settings.hours, lang)}</p><div className="stack"><A className="btn btn-outline" href={"tel:" + String((settings.phones || [""])[0]).replace(/[^\d+]/g, "")}>{li ? "कॉल करें" : "Call us"}</A><A className="btn btn-outline" href={settings.map} target="_blank" rel="noopener noreferrer">{li ? "रास्ता देखें" : "Get directions"}</A></div></div>}
        </div>
        <div className="infocta">{info.cta.map(([en, hi, href], k) => <button key={en} type="button" className={"btn " + (k === 0 ? "btn-primary" : "btn-outline")} onClick={() => go(href)}>{li ? hi : en}</button>)}</div>
      </div>
    </div>
  );
}


// ---------- SERVICE AREA MESSAGE (editable by admin) ----------
const SERVICE_DEFAULT = {
  badge: ["Hub: Saharsa District", "हब: सहरसा ज़िला", "ہب: ضلع سہرسا"],
  note: ["For now our hub serves Saharsa district. In the coming time we will expand across Bihar and then all of India.", "अभी हमारा हब सहरसा ज़िले में सेवा देता है। आने वाले समय में हम पूरे बिहार और फिर पूरे भारत में सेवा शुरू करेंगे।", "فی الحال ہمارا ہب ضلع سہرسا میں خدمات دیتا ہے۔ آنے والے وقت میں ہم پورے بہار اور پھر پورے بھارت میں خدمات شروع کریں گے۔"],
};

function svc(key, lang) {
  const i = LANG_IDX[lang || LANG_NOW.v] ?? 0;
  const a = ((getDb().settings || {}).service || {})[key] || [];
  return a[i] || a[0] || SERVICE_DEFAULT[key][i] || SERVICE_DEFAULT[key][0];
}

function CountUp({ to }) {
  const ref = useRef(null);
  const [v, setV] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (!("IntersectionObserver" in window) || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) { setV(to); return undefined; }
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t) => { const k = Math.min(1, (t - t0) / 1400); setV(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [to]);
  return <span ref={ref}>{v}</span>;
}

export { CountUp, INFO, InfoHost, SERVICE_DEFAULT, openInfo, svc };
