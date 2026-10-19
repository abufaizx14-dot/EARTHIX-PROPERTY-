"use client";
import React, { useEffect, useRef, useState } from "react";
import { pick, useLang } from "@/components/core/lang";
import { H, tr } from "@/lib/i18n";
import { BRAND, CATEGORIES, IMG, LANG_IDX, waLink } from "@/lib/app/constants";
import { Logo, PMLogo } from "@/components/core/Logo";
import { L3 } from "@/lib/app/content";
import { Icon, WhatsAppIcon } from "@/components/core/media";
import { FooterMore } from "@/components/pages/MorePages";
import { waText } from "@/components/layout/Misc";
import { A } from "@/components/core/A";


function CtaBand({ onBook }) {
  const { t } = useLang();
  return (
    <section style={{ background: "var(--grad)", padding: "56px 20px", textAlign: "center", color: "#fff" }}>
      <h2 className="h2" style={{ color: "#fff" }}>{H.cta[LANG_IDX[useLang().lang]][0]}</h2>
      <p style={{ margin: "14px auto 22px", maxWidth: 330 }}>{t("ctaSub")}</p>
      <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
        <A className="btn" style={{ background: "#fff", color: "var(--teal-dark)" }} href="#/buy">{t("navBuy")}</A>
        <A className="btn" style={{ background: "#fff", color: "var(--teal-dark)" }} href="#/sell">{t("navSell")}</A>
        <button type="button" className="btn" style={{ background: "var(--gold)", color: "#fff" }} onClick={onBook}>{t("bookMeeting")}</button>
      </div>
    </section>
  );
}

// 3D coin-flip face (front + back, both upright) used by the footer logo and the splash screen.
function SpinFaces({ cls, uid }) {
  const one = (k, u) => (IMG.logo ? <img key={k} className={cls + " " + k} src={IMG.logo} alt="EARTHIX PROPERTY" draggable="false" /> : <span key={k} className={cls + " " + k}><PMLogo size={150} uid={u} /></span>);
  return [one("sf-front", uid + "a"), one("sf-back", uid + "b")];
}

// Footer emblem (sits above the copyright line): spins (2 fast turns around the vertical axis, easing to a stop) EVERY time it scrolls into view, and again on every page visit.
function FooterSpinLogo() {
  const wrapRef = useRef(null);
  const [run, setRun] = useState(0);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    let armed = true;
    const io = new IntersectionObserver((es) => {
      const e = es[es.length - 1];
      if (e.isIntersecting && e.intersectionRatio >= 0.6 && armed) { armed = false; setRun((n) => n + 1); }
      else if (e.intersectionRatio === 0) armed = true;
    }, { threshold: [0, 0.6] });
    io.observe(el);
    const again = () => { armed = true; io.unobserve(el); requestAnimationFrame(() => io.observe(el)); };
    window.addEventListener("hashchange", again);
    window.addEventListener("pm-nav", again);
    return () => { window.removeEventListener("hashchange", again); window.removeEventListener("pm-nav", again); io.disconnect(); };
  }, []);
  return (
    <div ref={wrapRef} className="fspin-wrap" aria-hidden="true">
      <div key={run} className={"fspin" + (run > 0 ? " go" : "")}><SpinFaces cls="fspin-face" uid="fs" /></div>
    </div>
  );
}

function FooterInner({ settings }) {
  const { lang, t } = useLang();
  const rows = [["mail", settings.email], ["phone", settings.phones.join(" · ")], ["pin", pick(settings.address, lang)], ["clock", pick(settings.hours, lang)]];
  return (
    <footer style={{ background: "#fffaf3", borderTop: "1px solid var(--line)", padding: "40px 20px 96px" }}>
      <div className="wrap" style={{ padding: 0 }}>
        <Logo uid="f" /><p style={{ fontSize: 16 }}>{t("footTag")}</p>
        <p style={{ fontSize: 13.5, color: "var(--muted)", lineHeight: 1.6 }}>{L3(lang,
          BRAND[0] + " is a Saharsa property dealer helping families buy and sell farmland, plots, road-touch land, houses and shops in Simri Bakhtiyarpur, Sonbarsa, Mahishi, Kahara, Salkhua, Sour Bazar, Nauhatta, Patarghat, Banma Itahari, Sattar Kataiya and Saharsa town. Every listing is checked by our team, your details stay private, and our commission is told upfront.",
          BRAND[1] + " सहरसा का प्रॉपर्टी डीलर है, जो सिमरी बख्तियारपुर, सोनबरसा, महिषी, कहरा, सलखुआ, सौर बाज़ार, नौहट्टा, पतरघट, बनमा इटहरी, सत्तर कटैया और सहरसा शहर में कृषि भूमि, प्लॉट, रोड-टच ज़मीन, घर और दुकान की खरीद-बिक्री में परिवारों की मदद करता है। हर लिस्टिंग हमारी टीम जाँचती है, आपकी जानकारी निजी रहती है और कमीशन पहले बताया जाता है।",
          BRAND[2] + " سہرسا کا پراپرٹی ڈیلر ہے جو سمری بختیار پور، سونبرسا، مہشی، کہرا، سلکھوا، سور بازار، نوہٹا، پتر گھاٹ، بنما اٹہری، سترکٹیا اور سہرسا شہر میں زرعی زمین، پلاٹ، روڈ ٹچ زمین، گھر اور دکان کی خرید و فروخت میں خاندانوں کی مدد کرتا ہے۔ ہر لسٹنگ ہماری ٹیم جانچتی ہے، آپ کی معلومات نجی رہتی ہیں اور کمیشن پہلے بتایا جاتا ہے۔")}</p>
        {rows.map(([ic, txt]) => <div key={ic} style={{ display: "flex", gap: 12, alignItems: "center", margin: "10px 0" }}><span className="tile" style={{ width: 36, height: 36, borderRadius: 10, background: "#FFEAD2" }}><Icon name={ic} size={18} /></span><span dir={ic === "phone" || ic === "mail" || ic === "globe" ? "ltr" : undefined}>{txt}</span></div>)}
        <A href={settings.map} target="_blank" rel="noopener noreferrer" style={{ color: "var(--teal)", fontWeight: 600 }}>{tr("Get Directions")} ↗</A>
        <div className="fcols">
          <div><h4>{tr("PROPERTIES")}</h4>{CATEGORIES.slice(0, 6).map((c) => <A key={c.slug} href={"#/buy/" + c.slug}>{c.name[LANG_IDX[lang]]}</A>)}</div>
          <div><h4>{tr("COMPANY")}</h4>{[["Rent Property", "rent"], ["About", "about"], ["How It Works", "how-it-works"], ["Tools", "tools"], ["Contact", "contact"], ["FAQ", "faq"], ["Admin", "admin"]].map(([n, h]) => <A key={h} href={"#/" + h}>{tr(n)}</A>)}</div>
        </div>
        <FooterMore settings={settings} />
        <FooterSpinLogo />
        <p style={{ textAlign: "center", fontSize: 13, color: "var(--muted)", borderTop: "1px solid var(--line)", paddingTop: 16 }}>© 2026 {BRAND[LANG_IDX[lang] ?? 0]}. {tr("All rights reserved.")}<br /><A href="#/legal?tab=terms" className="flink">{tr("Terms")}</A> | <A href="#/legal?tab=privacy" className="flink">{tr("Privacy")}</A> | <A href="#/legal?tab=cookies" className="flink">{tr("Cookies")}</A><br />{tr("Photos: Unsplash / Pexels")}</p>
      </div>
    </footer>
  );
}

function FloatingInner({ settings }) {
  const { lang } = useLang();
  const [top, setTop] = useState(false);
  useEffect(() => { const f = () => setTop(window.scrollY > 600); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, []);
  return (
    <div>
      {top && <button type="button" className="totop" aria-label={tr("Back to top")} onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}><Icon name="arrow" size={18} className="arrup" /></button>}
      <A className="fab" href={waLink(settings.whatsapp, waText("general", {}, lang))} target="_blank" rel="noopener noreferrer" aria-label={tr("WhatsApp")}><WhatsAppIcon size={28} /></A>
    </div>
  );
}

export { CtaBand, FloatingInner, FooterInner, FooterSpinLogo, SpinFaces };
