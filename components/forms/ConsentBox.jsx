"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useLang } from "@/components/core/lang";
import { L3 } from "@/lib/app/content";
import { RETENTION_MONTHS } from "@/lib/app/consent";
import { A } from "@/components/core/A";

// ---------- DPDP consent box: specific, itemised, unticked by default, with the notice one tap away ----------
const KINDS = {
  contact: {
    data: ["your name, mobile number and the property details you enter", "आपका नाम, मोबाइल नंबर और आपकी भरी हुई प्रॉपर्टी की जानकारी", "آپ کا نام، موبائل نمبر اور آپ کی درج کی ہوئی پراپرٹی کی معلومات"],
    why: ["call or WhatsApp you about this request, understand your need and arrange a private meeting", "इस अनुरोध के बारे में आपको कॉल या व्हाट्सऐप करने, आपकी ज़रूरत समझने और निजी मीटिंग तय करने", "اس درخواست کے بارے میں آپ کو کال یا واٹس ایپ کرنے، آپ کی ضرورت سمجھنے اور نجی میٹنگ طے کرنے"],
  },
  enquiry: {
    data: ["your name, mobile number, email (if given) and message", "आपका नाम, मोबाइल नंबर, ईमेल (अगर दिया) और संदेश", "آپ کا نام، موبائل نمبر، ای میل (اگر دی) اور پیغام"],
    why: ["call you back about this property", "इस प्रॉपर्टी के बारे में आपको वापस कॉल करने", "اس پراپرٹی کے بارے میں آپ کو واپس کال کرنے"],
  },
  meeting: {
    data: ["your name, mobile number, email (if given) and the meeting date and time", "आपका नाम, मोबाइल नंबर, ईमेल (अगर दिया) और मीटिंग की तारीख़ व समय", "آپ کا نام، موبائل نمبر، ای میل (اگر دی) اور میٹنگ کی تاریخ اور وقت"],
    why: ["book and confirm this meeting and contact you about it", "यह मीटिंग बुक व कन्फ़र्म करने और इस बारे में आपसे संपर्क करने", "یہ میٹنگ بُک اور کنفرم کرنے اور اس بارے میں آپ سے رابطہ کرنے"],
  },
  message: {
    data: ["your name, mobile number and message", "आपका नाम, मोबाइल नंबर और संदेश", "آپ کا نام، موبائل نمبر اور پیغام"],
    why: ["reply to your message", "आपके संदेश का जवाब देने", "آپ کے پیغام کا جواب دینے"],
  },
  news: {
    data: ["your email address", "आपका ईमेल पता", "آپ کا ای میل ایڈریس"],
    why: ["send you property updates by email. You can unsubscribe any time", "ईमेल पर प्रॉपर्टी अपडेट भेजने। आप कभी भी सदस्यता छोड़ सकते हैं", "ای میل پر پراپرٹی اپ ڈیٹس بھیجنے۔ آپ کبھی بھی سبسکرپشن ختم کر سکتے ہیں"],
  },
};

function ConsentBox({ id, kind = "contact", checked, onChange, error, open = false }) {
  const { lang } = useLang();
  const T = (a) => L3(lang, a[0], a[1], a[2]);
  const k = KINDS[kind] || KINDS.contact;
  const adult = kind === "news" ? ["", "", ""] : ["I am 18 years or older. ", "मेरी उम्र 18 साल या उससे ज़्यादा है। ", "میری عمر 18 سال یا اس سے زیادہ ہے۔ "];
  return (
    <div className="cbx">
      <label className="chk cbx-l">
        <input id={id} type="checkbox" checked={checked} onChange={onChange} aria-describedby={id + "-n"} />
        <span>
          {T(adult)}
          {L3(lang, "I agree that Earthix Property may use ", "मैं सहमत हूँ कि Earthix Property ", "میں متفق ہوں کہ Earthix Property ")}
          {T(k.data)}
          {L3(lang, " to ", " का इस्तेमाल ", " کا استعمال ")}
          {T(k.why)}
          {L3(lang, ". I have read the ", " करे। मैंने ", " کرے۔ میں نے ")}
          <A href="#/legal?tab=privacy" target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>{L3(lang, "Privacy Notice", "प्राइवेसी नोटिस", "پرائیویسی نوٹس")}</A>
          {L3(lang, ". I can withdraw this consent at any time.", " पढ़ लिया है। मैं यह सहमति कभी भी वापस ले सकता/सकती हूँ।", " پڑھ لیا ہے۔ میں یہ رضامندی کبھی بھی واپس لے سکتا/سکتی ہوں۔")}
        </span>
      </label>
      <details className="cbx-n" id={id + "-n"} open={open}>
        <summary>{L3(lang, "What happens to my data?", "मेरे डेटा का क्या होगा?", "میرے ڈیٹا کا کیا ہوگا؟")}</summary>
        <ul>
          <li><b>{L3(lang, "Kept for: ", "कितने समय: ", "کتنی مدت: ")}</b>{kind === "news" ? L3(lang, "until you unsubscribe.", "जब तक आप सदस्यता नहीं छोड़ते।", "جب تک آپ سبسکرپشن ختم نہیں کرتے۔") : L3(lang, "until your request is closed, then up to " + RETENTION_MONTHS + " months. After that it is deleted.", "जब तक आपका अनुरोध बंद नहीं होता, फिर अधिकतम " + RETENTION_MONTHS + " महीने। उसके बाद मिटा दिया जाता है।", "جب تک آپ کی درخواست بند نہیں ہوتی، پھر زیادہ سے زیادہ " + RETENTION_MONTHS + " مہینے۔ اس کے بعد مٹا دیا جاتا ہے۔")}</li>
          <li><b>{L3(lang, "Shared with: ", "किसे दिखता है: ", "کسے نظر آتا ہے: ")}</b>{L3(lang, "only our team and the services that run this site. Never sold. Nothing is published.", "सिर्फ़ हमारी टीम और इस साइट को चलाने वाली सेवाओं को। कभी बेचा नहीं जाता। कुछ भी सार्वजनिक नहीं होता।", "صرف ہماری ٹیم اور اس سائٹ کو چلانے والی سروسز کو۔ کبھی بیچا نہیں جاتا۔ کچھ بھی عوامی نہیں ہوتا۔")}</li>
          <li><b>{L3(lang, "Your rights: ", "आपके अधिकार: ", "آپ کے حقوق: ")}</b>{L3(lang, "see, correct or delete your data, withdraw consent, or complain, from ", "अपना डेटा देखें, सुधारें या मिटवाएँ, सहमति वापस लें, या शिकायत करें: ", "اپنا ڈیٹا دیکھیں، درست کروائیں یا مٹوائیں، رضامندی واپس لیں یا شکایت کریں: ")}<A href="#/legal?tab=rights" target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>{L3(lang, "Your data rights", "आपके डेटा अधिकार", "آپ کے ڈیٹا کے حقوق")}</A>.</li>
        </ul>
      </details>
      {error ? <div className="err" role="alert">{error}</div> : null}
    </div>
  );
}

// ---------- Consent at the very end: it appears in place of the Submit button, only after every field is valid ----------
// Usage in a form:  const cg = useConsentGate("contact");  ...  cg.ask(() => send());  ...  {cg.on ? cg.render(busy, who) : <SubmitButtons />}  and <form onChange={cg.watch}>
function ConsentPanel({ kind, who, busy, onBack, onAgree }) {
  const { lang } = useLang();
  const [ok, setOk] = useState(false), [err, setErr] = useState("");
  const ref = useRef(null);
  useEffect(() => { const el = ref.current; if (el && el.scrollIntoView) el.scrollIntoView({ block: "center", behavior: "smooth" }); }, []);
  const agree = () => {
    if (!ok) { setErr(L3(lang, "Please tick the box to continue.", "आगे बढ़ने के लिए बॉक्स पर टिक करें।", "آگے بڑھنے کے لیے باکس پر ٹک کریں۔")); const el = ref.current && ref.current.querySelector("input[type=checkbox]"); if (el) el.focus(); return; }
    onAgree();
  };
  return (
    <div className="cpn" ref={ref} role="group" aria-labelledby="cpn-t">
      <h3 id="cpn-t">{L3(lang, "Last step: your consent", "आख़िरी कदम: आपकी सहमति", "آخری قدم: آپ کی رضامندی")}</h3>
      {who ? <p className="cpn-who">{who}</p> : null}
      <ConsentBox id="cpn-consent" kind={kind} checked={ok} onChange={(e) => { setOk(e.target.checked); setErr(""); }} error={err} open />
      <div className="cpn-act">
        <button type="button" className="btn btn-outline" onClick={onBack} disabled={busy}>{L3(lang, "Back", "पीछे", "واپس")}</button>
        <button type="button" className="btn btn-glass" onClick={agree} disabled={busy}>{busy ? "…" : L3(lang, "Agree and send", "सहमत हूँ, भेजें", "متفق ہوں، بھیجیں")}</button>
      </div>
    </div>
  );
}
function useConsentGate(kind) {
  const [pend, setPend] = useState(null);
  const ask = useCallback((run) => setPend({ run }), []);
  const cancel = useCallback(() => setPend(null), []);
  const agree = () => { const r = pend && pend.run; setPend(null); if (r) r(); };
  // if the person edits a field after the panel opened, the panel closes so what is sent is always what is on the screen
  const watch = useCallback((e) => { if (pend && !(e.target && e.target.closest && e.target.closest(".cpn"))) setPend(null); }, [pend]);
  return { on: !!pend, ask, cancel, watch, render: (busy, who) => <ConsentPanel kind={kind} who={who} busy={busy} onBack={cancel} onAgree={agree} /> };
}

export { ConsentBox, ConsentPanel, useConsentGate };
