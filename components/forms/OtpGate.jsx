"use client";
import React, { useEffect, useRef, useState } from "react";
import { useLang } from "@/components/core/lang";
import { LANG_IDX } from "@/lib/app/constants";
import { getSupabase } from "@/lib/supabase/client";
import { getOtpProvider, OTP_LENGTH, RESEND_SECONDS } from "@/lib/otp";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const blank = () => Array(OTP_LENGTH).fill("");

// Email OTP step shown before an owner's rent listing is submitted: 6 boxes, 60 s resend cooldown, clear error states.
export function OtpGate({ onVerified, onCancel }) {
  const { lang } = useLang();
  const li = LANG_IDX[lang] ?? 0;
  const L = (en, hi, ur) => [en, hi, ur][li];
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [digits, setDigits] = useState(blank);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(0);
  const boxes = useRef([]);
  const provider = useRef(null);
  if (!provider.current && typeof window !== "undefined") provider.current = getOtpProvider(getSupabase(), "email");
  const em = () => email.trim().toLowerCase();

  useEffect(() => {
    if (left <= 0) return undefined;
    const id = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);

  const tooMany = () => L("Too many attempts. Please wait a few minutes.", "बहुत ज़्यादा कोशिशें। कुछ मिनट रुकें।", "بہت زیادہ کوششیں۔ چند منٹ انتظار کریں۔");
  const sendErr = (er) => {
    const m = String((er && er.message) || "");
    if ((er && er.status === 429) || /rate|too many|security purposes/i.test(m)) return tooMany();
    if (/invalid_email/.test(m)) return L("Enter a valid email.", "सही ईमेल लिखें।", "درست ای میل لکھیں۔");
    return L("Could not send the code. Please try again.", "कोड भेजा नहीं जा सका। फिर कोशिश करें।", "کوڈ بھیجا نہ جا سکا۔ دوبارہ کوشش کریں۔");
  };
  const issue = async (first) => {
    if (first && !EMAIL_RE.test(em())) { setErr(L("Enter a valid email.", "सही ईमेल लिखें।", "درست ای میل لکھیں۔")); return; }
    if (busy || (!first && left > 0)) return;
    setBusy(true); setErr("");
    const r = await provider.current.send(em());
    setBusy(false);
    if (r.error) { setErr(sendErr(r.error)); return; }
    setStep("code"); setLeft(RESEND_SECONDS); setDigits(blank());
    setTimeout(() => boxes.current[0] && boxes.current[0].focus(), 50);
  };
  const verify = async (code) => {
    if (busy) return;
    setBusy(true); setErr("");
    const r = await provider.current.verify(em(), code);
    setBusy(false);
    if (r.error) {
      const m = String(r.error.message || "");
      if (r.error.status === 429 || /rate|too many/i.test(m)) setErr(tooMany());
      else if (/expired/i.test(m) && !/invalid/i.test(m)) setErr(L("This code has expired. Request a new one.", "इस कोड की समय-सीमा खत्म हो गई है। नया कोड मँगवाएँ।", "اس کوڈ کی میعاد ختم ہو گئی ہے۔ نیا کوڈ منگوائیں۔"));
      else setErr(L("That code is not correct, or it has expired. Check the email or request a new code.", "यह कोड सही नहीं है या उसकी समय-सीमा खत्म हो गई है। ईमेल देखें या नया कोड मँगवाएँ।", "یہ کوڈ درست نہیں ہے یا اس کی میعاد ختم ہو گئی ہے۔ ای میل دیکھیں یا نیا کوڈ منگوائیں۔"));
      setDigits(blank()); boxes.current[0] && boxes.current[0].focus();
      return;
    }
    onVerified(r.user);
  };
  const setAt = (i, v) => {
    const d = digits.slice(); d[i] = v; setDigits(d); setErr("");
    if (v && i < OTP_LENGTH - 1) boxes.current[i + 1] && boxes.current[i + 1].focus();
    if (d.every(Boolean)) verify(d.join(""));
  };
  const onKey = (i, e) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) boxes.current[i - 1].focus();
    if (e.key === "ArrowLeft" && i > 0) boxes.current[i - 1].focus();
    if (e.key === "ArrowRight" && i < OTP_LENGTH - 1) boxes.current[i + 1].focus();
  };
  const onPaste = (e) => {
    const t = (e.clipboardData.getData("text") || "").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!t) return;
    e.preventDefault();
    setDigits(blank().map((_, i) => t[i] || "")); setErr("");
    if (t.length === OTP_LENGTH) verify(t); else boxes.current[t.length] && boxes.current[t.length].focus();
  };

  return (
    <div className="wrap" style={{ maxWidth: 460, paddingBottom: 48 }}>
      <div className="card" style={{ padding: 22 }}>
        <h2 style={{ margin: "0 0 6px" }}>{L("Verify your email", "अपना ईमेल सत्यापित करें", "اپنی ای میل کی تصدیق کریں")}</h2>
        {step === "email" ? (
          <>
            <p className="cb" style={{ marginTop: 0 }}>{L("We will email you a 6-digit code. Only verified owners can list a property on rent.", "हम आपको 6 अंकों का कोड ईमेल करेंगे। केवल सत्यापित मालिक ही किराये पर प्रॉपर्टी लिस्ट कर सकते हैं।", "ہم آپ کو 6 ہندسوں کا کوڈ ای میل کریں گے۔ صرف تصدیق شدہ مالک ہی کرائے پر پراپرٹی لسٹ کر سکتے ہیں۔")}</p>
            <label htmlFor="otp-email" style={{ fontWeight: 700, fontSize: 14 }}>{L("Your email", "आपका ईमेल", "آپ کی ای میل")}</label>
            <input id="otp-email" className="inp" dir="ltr" type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setErr(""); }} onKeyDown={(e) => { if (e.key === "Enter") issue(true); }} style={{ marginTop: 6 }} />
            {err && <p role="alert" style={{ color: "#b3261e", fontSize: 13, margin: "8px 0 0" }}>{err}</p>}
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => issue(true)} style={{ width: "100%", marginTop: 14 }}>{busy ? "…" : L("Send code", "कोड भेजें", "کوڈ بھیجیں")}</button>
          </>
        ) : (
          <>
            <p className="cb" style={{ marginTop: 0 }}>{L("We sent a 6-digit code to", "हमने 6 अंकों का कोड भेजा है:", "ہم نے 6 ہندسوں کا کوڈ بھیجا ہے:")} <b dir="ltr">{email.trim()}</b>. {L("Check your Inbox and Spam folder.", "अपना इनबॉक्स और स्पैम फ़ोल्डर देखें।", "اپنا ان باکس اور اسپیم فولڈر دیکھیں۔")}</p>
            <div dir="ltr" style={{ display: "flex", gap: 8, justifyContent: "center", margin: "14px 0" }} onPaste={onPaste}>
              {digits.map((d, i) => (
                <input key={i} ref={(el) => { boxes.current[i] = el; }} className="inp" inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"} maxLength={1} value={d}
                  aria-label={L("Digit", "अंक", "ہندسہ") + " " + (i + 1)} aria-invalid={!!err}
                  onChange={(e) => setAt(i, e.target.value.replace(/\D/g, "").slice(-1))} onKeyDown={(e) => onKey(i, e)}
                  style={{ width: 46, height: 54, textAlign: "center", fontSize: 22, fontWeight: 700, padding: 0, borderColor: err ? "#b3261e" : undefined }} />
              ))}
            </div>
            {err && <p role="alert" style={{ color: "#b3261e", fontSize: 13, margin: "0 0 8px", textAlign: "center" }}>{err}</p>}
            <button type="button" className="btn btn-primary" disabled={busy || !digits.every(Boolean)} onClick={() => verify(digits.join(""))} style={{ width: "100%" }}>{busy ? "…" : L("Verify and submit", "सत्यापित करें और जमा करें", "تصدیق کریں اور جمع کریں")}</button>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginTop: 12 }}>
              <button type="button" className="btn btn-outline" disabled={left > 0 || busy} onClick={() => issue(false)}>{left > 0 ? L("Resend in " + left + "s", left + " सेकंड में दोबारा भेजें", left + " سیکنڈ میں دوبارہ بھیجیں") : L("Resend code", "कोड दोबारा भेजें", "کوڈ دوبارہ بھیجیں")}</button>
              <button type="button" className="btn btn-outline" onClick={() => { setStep("email"); setErr(""); }}>{L("Use a different email", "दूसरा ईमेल इस्तेमाल करें", "دوسری ای میل استعمال کریں")}</button>
            </div>
          </>
        )}
        <button type="button" className="btn btn-outline" onClick={onCancel} style={{ width: "100%", marginTop: 14 }}>{L("Back to the form", "फ़ॉर्म पर वापस", "فارم پر واپس")}</button>
      </div>
    </div>
  );
}
