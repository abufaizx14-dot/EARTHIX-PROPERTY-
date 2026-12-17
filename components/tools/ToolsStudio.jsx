"use client";
import React, { useState } from "react";
import { useLang } from "@/components/core/lang";
import { LAND_RECORDS_URL, UNITS, fmtINR, fmtNum, fromSqft, toSqft } from "@/lib/app/constants";
import { L3 } from "@/lib/app/content";
import { Icon } from "@/components/core/media";
import { A } from "@/components/core/A";

// Amount in words, the way people say it in India: "25 Lakh", "1.2 Crore".
const trimNum = (n) => String(Math.round(n * 100) / 100);
function inWords(n, lang) {
  if (!(n > 0)) return "";
  if (n >= 1e7) return "₹" + trimNum(n / 1e7) + " " + L3(lang, "Crore", "करोड़", "کروڑ");
  if (n >= 1e5) return "₹" + trimNum(n / 1e5) + " " + L3(lang, "Lakh", "लाख", "لاکھ");
  return fmtINR(n);
}
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const pct = (v, lo, hi) => Math.round(((clamp(v, lo, hi) - lo) / (hi - lo)) * 100);

function Head({ icon, title, sub }) {
  return (
    <header className="ts-hd">
      <i className="ts-med" aria-hidden="true"><Icon name={icon} size={22} /></i>
      <div><h2>{title}</h2><p>{sub}</p></div>
    </header>
  );
}

function Converter({ perKatha, on }) {
  const { t, lang } = useLang();
  const [val, setVal] = useState("1"), [unit, setUnit] = useState("Katha");
  const sq = toSqft(val, unit, perKatha);
  const others = UNITS.filter((u) => u !== unit);
  return (
    <section className={"ts-card" + (on ? " on" : "")} aria-labelledby="ts-h-cv">
      <Head icon="layers" title={t("converter")} sub={L3(lang, "Land units of Bihar, side by side.", "बिहार की ज़मीन की इकाइयाँ, एक साथ।", "بہار کی زمین کی اکائیاں، ایک ساتھ۔")} />
      <div className="ts-body">
        <label htmlFor="cv-val" className="ts-lbl">{t("value")}</label>
        <input id="cv-val" className="ts-inp" dir="ltr" inputMode="decimal" autoComplete="off" value={val} onChange={(e) => setVal(e.target.value)} />
        <span className="ts-lbl" id="ts-unit-l">{t("unit")}</span>
        <div className="ts-chips" role="radiogroup" aria-labelledby="ts-unit-l">
          {UNITS.map((u) => <button key={u} type="button" role="radio" aria-checked={u === unit} className={"ts-chip" + (u === unit ? " on" : "")} onClick={() => setUnit(u)}>{u}</button>)}
        </div>
        <div className="ts-feat" aria-live="polite">
          <span>{(val === "" ? "0" : val) + " " + unit + " ="}</span>
          <b dir="ltr">{fmtNum(sq, 2)} <small>Sq ft</small></b>
        </div>
        <div className="ts-grid">
          {others.map((u) => <div key={u} className={"ts-cell" + (u === "Sq ft" ? " hi" : "")}><span>{u}</span><b dir="ltr">{fmtNum(fromSqft(sq, u, perKatha), 3)}</b></div>)}
        </div>
        <p className="ts-note">{t("unitNote")}</p>
        <A className="ts-link" href={LAND_RECORDS_URL} target="_blank" rel="noopener noreferrer">{L3(lang, "Check land records: Bihar Bhumi ↗", "ज़मीन के रिकॉर्ड देखें: बिहार भूमि ↗", "زمین کا ریکارڈ دیکھیں: بہار بھومی ↗")}</A>
      </div>
    </section>
  );
}

function Slider({ id, label, min, max, step, value, set, ariaText }) {
  const v = clamp(Number(value) || min, min, max);
  return <input id={id} type="range" className="ts-rng" min={min} max={max} step={step} value={v} aria-label={label + (ariaText ? " " + ariaText : "")} style={{ "--p": pct(v, min, max) + "%" }} onChange={(e) => set(e.target.value)} />;
}

function EmiCalc({ on }) {
  const { lang } = useLang();
  const [amt, setAmt] = useState("2500000"), [rate, setRate] = useState("9"), [yrs, setYrs] = useState("15");
  const P = Number(amt), r = Number(rate) / 1200, n = Number(yrs) * 12;
  const ok = P > 0 && n > 0 && Number(rate) >= 0;
  const emi = ok ? (r > 0 ? (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : P / n) : null;
  const total = emi ? emi * n : 0, interest = total - P;
  const share = total ? Math.round((P / total) * 100) : 0;
  return (
    <section className={"ts-card" + (on ? " on" : "")} aria-labelledby="ts-h-emi">
      <Head icon="rupee" title={L3(lang, "EMI Calculator", "ईएमआई कैलकुलेटर", "ای ایم آئی کیلکولیٹر")} sub={L3(lang, "Plan your home loan with a clear monthly figure.", "होम लोन की मासिक किस्त साफ़ देखें।", "ہوم لون کی ماہانہ قسط صاف دیکھیں۔")} />
      <div className="ts-body">
        <div className="ts-row">
          <label htmlFor="emi-amt" className="ts-lbl">{L3(lang, "Loan amount (₹)", "लोन राशि (₹)", "قرض کی رقم (₹)")}</label>
          <em className="ts-words">{inWords(P, lang)}</em>
        </div>
        <div className="ts-in"><span aria-hidden="true">₹</span><input id="emi-amt" className="ts-inp" dir="ltr" inputMode="numeric" autoComplete="off" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^\d]/g, ""))} /></div>
        <Slider id="emi-amt-r" label={L3(lang, "Loan amount", "लोन राशि", "قرض کی رقم")} min={100000} max={50000000} step={50000} value={amt} set={setAmt} />

        <div className="ts-two">
          <div>
            <label htmlFor="emi-rate" className="ts-lbl">{L3(lang, "Interest (% per year)", "ब्याज (% सालाना)", "سود (% سالانہ)")}</label>
            <div className="ts-in sm"><input id="emi-rate" className="ts-inp" dir="ltr" inputMode="decimal" autoComplete="off" value={rate} onChange={(e) => setRate(e.target.value.replace(/[^\d.]/g, ""))} /><span aria-hidden="true">%</span></div>
            <Slider id="emi-rate-r" label={L3(lang, "Interest rate", "ब्याज दर", "سود کی شرح")} min={1} max={20} step={0.1} value={rate} set={setRate} />
          </div>
          <div>
            <label htmlFor="emi-yrs" className="ts-lbl">{L3(lang, "Tenure (years)", "अवधि (साल)", "مدت (سال)")}</label>
            <div className="ts-in sm"><input id="emi-yrs" className="ts-inp" dir="ltr" inputMode="numeric" autoComplete="off" value={yrs} onChange={(e) => setYrs(e.target.value.replace(/[^\d]/g, ""))} /><span aria-hidden="true">{L3(lang, "yrs", "साल", "سال")}</span></div>
            <Slider id="emi-yrs-r" label={L3(lang, "Tenure", "अवधि", "مدت")} min={1} max={30} step={1} value={yrs} set={setYrs} />
          </div>
        </div>

        <div className="ts-res" aria-live="polite">
          <span className="ts-rl">{L3(lang, "Your monthly EMI", "आपकी मासिक किस्त", "آپ کی ماہانہ قسط")}</span>
          <b className="ts-rv" dir="ltr">{emi ? fmtINR(Math.round(emi)) : "–"}</b>
          <span className="ts-rs">{emi ? L3(lang, "for " + Math.round(n) + " months", Math.round(n) + " महीने के लिए", Math.round(n) + " مہینوں کے لیے") : L3(lang, "Enter amount, rate and years", "राशि, दर और साल भरें", "رقم، شرح اور سال درج کریں")}</span>
          {emi ? (
            <div className="ts-split">
              <i className="ts-donut" style={{ "--s": share + "%" }} role="img" aria-label={L3(lang, "Principal " + share + " percent, interest " + (100 - share) + " percent", "मूलधन " + share + " प्रतिशत, ब्याज " + (100 - share) + " प्रतिशत", "اصل " + share + " فیصد، سود " + (100 - share) + " فیصد")}><b>{share}%</b></i>
              <ul>
                <li><i className="d1" />{L3(lang, "Principal", "मूलधन", "اصل")}<b dir="ltr">{fmtINR(Math.round(P))}</b></li>
                <li><i className="d2" />{L3(lang, "Total interest", "कुल ब्याज", "کل سود")}<b dir="ltr">{fmtINR(Math.round(interest))}</b></li>
                <li className="tt">{L3(lang, "Total payable", "कुल भुगतान", "کل ادائیگی")}<b dir="ltr">{fmtINR(Math.round(total))}</b></li>
              </ul>
            </div>
          ) : null}
        </div>
        <p className="ts-note">{L3(lang, "Estimate only. Your bank's offer will differ.", "सिर्फ़ अनुमान। आपके बैंक का ऑफ़र अलग हो सकता है।", "صرف اندازہ۔ آپ کے بینک کی پیشکش مختلف ہو سکتی ہے۔")}</p>
        <A className="ts-link" href="#/buy">{L3(lang, "Browse properties ›", "प्रॉपर्टी देखें ›", "پراپرٹیز دیکھیں ›")}</A>
      </div>
    </section>
  );
}

// Both tools in one royal "studio": tabs on a phone, two cards side by side on a wide screen.
function ToolsStudio({ settings }) {
  const { lang, t } = useLang();
  const [tab, setTab] = useState("cv");
  return (
    <div className="ts-wrap">
      <div className="ts-tabs" role="tablist" aria-label={L3(lang, "Tools", "टूल्स", "ٹولز")}>
        <button type="button" role="tab" aria-selected={tab === "cv"} className={tab === "cv" ? "on" : ""} onClick={() => setTab("cv")}><Icon name="layers" size={17} />{t("converter")}</button>
        <button type="button" role="tab" aria-selected={tab === "emi"} className={tab === "emi" ? "on" : ""} onClick={() => setTab("emi")}><Icon name="rupee" size={17} />{L3(lang, "EMI Calculator", "ईएमआई कैलकुलेटर", "ای ایم آئی کیلکولیٹر")}</button>
      </div>
      <div className="ts-cols">
        <Converter perKatha={settings.sqftPerKatha} on={tab === "cv"} />
        <EmiCalc on={tab === "emi"} />
      </div>
    </div>
  );
}

export { ToolsStudio };
