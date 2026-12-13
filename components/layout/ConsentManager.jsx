"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useLang } from "@/components/core/lang";
import { useFocusTrap } from "@/components/core/hooks";
import { L3 } from "@/lib/app/content";
import { CONSENT_VERSION, getConsent, setConsent } from "@/lib/app/consent";
import { A } from "@/components/core/A";

// ---------- DPDP consent banner + privacy settings ----------
// Rules it follows: nothing optional is stored before a clear choice; "Only necessary" is as easy and as visible as "Accept";
// with no answer for 30 seconds it closes and counts as "reject all" (silence is never a yes); the choice can be changed or withdrawn at any time from the footer ("Privacy settings").
function ConsentManager() {
  const { lang } = useLang();
  const [ready, setReady] = useState(false);
  const [rec, setRec] = useState(null);       // saved choice (null = not asked yet)
  const [panel, setPanel] = useState(false);  // detailed settings
  const [prefs, setPrefs] = useState(false);  // toggle inside the settings
  const ref = useRef(null);
  useEffect(() => { setRec(getConsent()); setReady(true); }, []);
  useEffect(() => {
    const open = () => { setRec(getConsent()); setPrefs(!!(getConsent() && getConsent().prefs)); setPanel(true); };
    window.addEventListener("pm-consent-open", open);
    return () => window.removeEventListener("pm-consent-open", open);
  }, []);
  const save = useCallback((p, choice) => { setRec(setConsent(p, choice)); setPanel(false); }, []);
  const closePanel = useCallback(() => { if (getConsent()) setPanel(false); }, []);
  useFocusTrap(panel, ref, closePanel);
  if (!ready) return null;
  const T = (en, hi, ur) => L3(lang, en, hi, ur);
  const when = rec ? new Date(rec.at).toLocaleString(lang === "en" ? "en-IN" : lang === "hi" ? "hi-IN" : "ur-IN", { dateStyle: "medium", timeStyle: "short" }) : "";
  if (panel) {
    return (
      <div>
        <div className="scrim fade shown" onPointerDown={closePanel} aria-hidden="true" style={{ zIndex: 120 }} />
        <div className="cm-panel" role="dialog" aria-modal="true" aria-labelledby="cm-title" ref={ref}>
          <h2 id="cm-title">{T("Your privacy choices", "आपकी प्राइवेसी की पसंद", "آپ کی پرائیویسی کے انتخابات")}</h2>
          <p className="cm-lead">{T("You decide what this website may store on your device. You can change this at any time. We do not use advertising or tracking cookies and we never sell your data.", "आप तय करते हैं कि यह वेबसाइट आपके डिवाइस पर क्या रखे। आप इसे कभी भी बदल सकते हैं। हम विज्ञापन या ट्रैकिंग कुकीज़ इस्तेमाल नहीं करते और आपका डेटा कभी नहीं बेचते।", "آپ طے کرتے ہیں کہ یہ ویب سائٹ آپ کے ڈیوائس پر کیا رکھے۔ آپ اسے کبھی بھی بدل سکتے ہیں۔ ہم اشتہاری یا ٹریکنگ کوکیز استعمال نہیں کرتے اور آپ کا ڈیٹا کبھی نہیں بیچتے۔")}</p>
          <div className="cm-row">
            <div><b>{T("Strictly necessary", "ज़रूरी (हमेशा चालू)", "ضروری (ہمیشہ چالو)")}</b><span>{T("Remembers this choice, keeps your login safe, and runs the security check on forms. The site cannot work without it.", "यह पसंद याद रखता है, आपका लॉगिन सुरक्षित रखता है और फ़ॉर्म पर सुरक्षा जाँच चलाता है। इसके बिना साइट नहीं चल सकती।", "یہ انتخاب یاد رکھتا ہے، آپ کا لاگ اِن محفوظ رکھتا ہے اور فارم پر سیکیورٹی چیک چلاتا ہے۔ اس کے بغیر سائٹ نہیں چل سکتی۔")}</span></div>
            <i className="cm-on" aria-label={T("Always on", "हमेशा चालू", "ہمیشہ چالو")}>{T("Always on", "चालू", "چالو")}</i>
          </div>
          <label className="cm-row" htmlFor="cm-prefs">
            <div><b>{T("Preferences on this device", "इस डिवाइस पर पसंद", "اس ڈیوائس پر ترجیحات")}</b><span>{T("Remembers your language, the properties you saved and the reviews you marked helpful, so you do not have to set them again.", "आपकी भाषा, सेव की हुई प्रॉपर्टी और 'मददगार' चिह्नित समीक्षाएँ याद रखता है, ताकि बार-बार न करना पड़े।", "آپ کی زبان، محفوظ کی ہوئی پراپرٹیاں اور 'مفید' نشان زد جائزے یاد رکھتا ہے تاکہ بار بار نہ کرنا پڑے۔")}</span></div>
            <input id="cm-prefs" type="checkbox" role="switch" className="cm-sw" checked={prefs} onChange={(e) => setPrefs(e.target.checked)} />
          </label>
          <p className="cm-note">{T("Forms ask for your consent separately, each time, before you send any detail.", "फ़ॉर्म में कोई भी जानकारी भेजने से पहले हर बार अलग से सहमति ली जाती है।", "فارم میں کوئی بھی معلومات بھیجنے سے پہلے ہر بار الگ سے رضامندی لی جاتی ہے۔")}</p>
          <div className="cm-act">
            <button type="button" className="btn cm-btn" onClick={() => save(prefs, "custom")}>{T("Save my choice", "मेरी पसंद सेव करें", "میرا انتخاب محفوظ کریں")}</button>
            {rec && <button type="button" className="btn cm-btn ghost" onClick={() => closePanel()}>{T("Close", "बंद करें", "بند کریں")}</button>}
          </div>
          {rec && <p className="cm-meta">{T("Your last choice: ", "आपकी पिछली पसंद: ", "آپ کا پچھلا انتخاب: ")}<b>{rec.prefs ? T("Preferences allowed", "पसंद की अनुमति", "ترجیحات کی اجازت") : T("Only necessary", "सिर्फ़ ज़रूरी", "صرف ضروری")}</b> · {when} · v{CONSENT_VERSION}</p>}
          <p className="cm-meta"><A href="#/legal?tab=privacy">{T("Privacy Notice", "प्राइवेसी नोटिस", "پرائیویسی نوٹس")}</A> · <A href="#/legal?tab=cookies">{T("Cookies and storage", "कुकीज़ और स्टोरेज", "کوکیز اور اسٹوریج")}</A></p>
        </div>
      </div>
    );
  }
  if (rec) return null;
  return <CookieBar T={T} save={save} />;
}

function CookieBar({ T, save }) {
  // No answer for 30 seconds: the card closes by itself and counts as "reject all" (only what the site needs). Silence is never a yes.
  useEffect(() => {
    const end = Date.now() + 30000; // a real deadline, so a phone that pauses timers in the background still closes it on time
    const check = () => { if (Date.now() >= end) save(false, "timeout"); };
    const id = setInterval(check, 500);
    document.addEventListener("visibilitychange", check);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", check); };
  }, [save]);
  return (
    <div className="cm-bar cm-bar30" role="region" aria-label={T("Privacy choices", "प्राइवेसी की पसंद", "پرائیویسی کے انتخابات")}>
      <p><b>{T("Your data, your choice.", "आपका डेटा, आपकी मर्ज़ी।", "آپ کا ڈیٹا، آپ کی مرضی۔")}</b> {T("We keep only what the site needs to work. With your OK we also remember your language and saved properties on this device. No ads, no tracking, no selling of data.", "हम सिर्फ़ वही रखते हैं जो साइट चलाने के लिए ज़रूरी है। आपकी अनुमति से हम इस डिवाइस पर आपकी भाषा और सेव की हुई प्रॉपर्टी भी याद रखते हैं। कोई विज्ञापन, ट्रैकिंग या डेटा बिक्री नहीं।", "ہم صرف وہی رکھتے ہیں جو سائٹ چلانے کے لیے ضروری ہے۔ آپ کی اجازت سے ہم اس ڈیوائس پر آپ کی زبان اور محفوظ کی ہوئی پراپرٹیاں بھی یاد رکھتے ہیں۔ کوئی اشتہار، ٹریکنگ یا ڈیٹا کی فروخت نہیں۔")} <a href="#/legal?tab=privacy">{T("Privacy Notice", "प्राइवेसी नोटिस", "پرائیویسی نوٹس")}</a></p>
      <div className="cm-act">
        <button type="button" className="btn cm-btn" onClick={() => save(false, "necessary")}>{T("Reject all", "सब अस्वीकार करें", "سب مسترد کریں")}</button>
        <button type="button" className="btn cm-btn" onClick={() => save(true, "all")}>{T("Accept all", "सब स्वीकार करें", "سب قبول کریں")}</button>
      </div>
      <i className="cm-t" aria-hidden="true" />
    </div>
  );
}

export { ConsentManager };
