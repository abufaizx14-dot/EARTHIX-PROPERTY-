"use client";
import React, { useEffect, useRef, useState } from "react";
import { pick, useLang } from "@/components/core/lang";
import { H, tr } from "@/lib/i18n";
import { BRAND, CATEGORIES, IMG, LANG_IDX, waLink } from "@/lib/app/constants";
import { Logo, PMLogo } from "@/components/core/Logo";
import { L3 } from "@/lib/app/content";
import { Icon, WhatsAppIcon } from "@/components/core/media";
import { waText } from "@/components/layout/Misc";
import { A } from "@/components/core/A";
import { openConsent } from "@/lib/app/consent";
import { FooterMap, SocialRow } from "@/components/layout/SocialMap";


function CtaBand({ onBook }) {
  const { t } = useLang();
  return (
    <section style={{ background: "var(--grad)", padding: "56px 20px", textAlign: "center", color: "#fff" }}>
      <h2 className="h2" style={{ color: "#fff" }}>{H.cta[LANG_IDX[useLang().lang]][0]}</h2>
      <p style={{ margin: "14px auto 22px", maxWidth: 330 }}>{t("ctaSub")}</p>
      <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
        <A className="btn" style={{ background: "#fff", color: "var(--a11y-d)" }} href="#/buy">{t("navBuy")}</A>
        <A className="btn" style={{ background: "#fff", color: "var(--a11y-d)" }} href="#/sell">{t("navSell")}</A>
        <button type="button" className="btn" style={{ background: "#7a5200", color: "#fff" }} onClick={onBook}>{t("bookMeeting")}</button>
      </div>
    </section>
  );
}

// 3D coin-flip face (front + back, both upright) used by the footer logo and the splash screen.
function SpinFaces({ cls, uid }) {
  const one = (k, u) => (IMG.logo ? <img key={k} className={cls + " " + k} src={IMG.logo} alt="EARTHIX PROPERTY" width="72" height="72" decoding="async" draggable="false" /> : <span key={k} className={cls + " " + k}><PMLogo size={150} uid={u} /></span>);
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
  const company = [["Rent Property", "rent"], ["About", "about"], ["How It Works", "how-it-works"], ["Track My Request", "track"], ["Contact", "contact"], ["FAQ", "faq"]];
  return (
    <>
    <FooterMap settings={settings} />
    <footer className="pf" data-nosnippet>
      <div className="wrap pf-in">
        <div className="pf-grid">
          <div className="pf-brand"><Logo uid="f" /><p className="pf-tag">{t("footTag")}</p></div>
          <div className="pf-cols">
            <nav aria-label={tr("PROPERTIES")}><h4>{tr("PROPERTIES")}</h4>{CATEGORIES.slice(0, 6).map((c) => <A key={c.slug} href={"#/buy/" + c.slug}>{c.name[LANG_IDX[lang]]}</A>)}</nav>
            <nav aria-label={tr("COMPANY")}><h4>{tr("COMPANY")}</h4>{company.map(([n, h]) => <A key={h} href={"#/" + h}>{tr(n)}</A>)}</nav>
          </div>
          <div className="pf-contact" data-nosnippet>
            <h4>{L3(lang, "CONTACT", "संपर्क", "رابطہ")}</h4>
            <span className="pf-ph" dir="ltr">{settings.phones.map((p, k) => <React.Fragment key={p}>{k > 0 ? " · " : ""}<a href={"tel:+91" + p}>{p}</a></React.Fragment>)}</span>{" "}
            <a className="pf-em" dir="ltr" href={"mailto:" + settings.email}>{settings.email}</a>{" "}
            <span className="pf-ad">{pick(settings.address, lang)}</span>
            <A href={settings.map} target="_blank" rel="noopener noreferrer" className="pf-dir">{tr("Get Directions")} ↗</A>
          </div>
          <div className="pf-soc"><SocialRow settings={settings} /></div>
        </div>
        <div className="pf-bar">
                  <p className="pf-copy">© 2026 {BRAND[LANG_IDX[lang] ?? 0]}. {tr("All rights reserved.")}</p>
          <nav className="pf-legal" aria-label="Legal">
          <A href="#/legal?tab=terms">{tr("Terms")}</A><i>·</i><A href="#/legal?tab=privacy">{tr("Privacy")}</A><i>·</i><A href="#/legal?tab=cookies">{tr("Cookies")}</A><i>·</i><A href="#/legal?tab=rights">{L3(lang, "Your data rights", "आपके डेटा अधिकार", "آپ کے ڈیٹا کے حقوق")}</A><i>·</i><button type="button" className="pf-lnk" onClick={openConsent}>{L3(lang, "Privacy settings", "प्राइवेसी सेटिंग्स", "پرائیویسی سیٹنگز")}</button><i>·</i><A href="#/legal?tab=disclaimer">{tr("Disclaimer")}</A>
          </nav>
        </div>

      </div>
    </footer>
    </>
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
