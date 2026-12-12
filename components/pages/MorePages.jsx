"use client";
import React, { useEffect, useRef, useState } from "react";
import { ensureTag } from "@/lib/app/head";
import { FAQS } from "@/lib/app/content";
import { PageHead } from "@/components/pages/PropertyPages";
import { LANG_NOW, tr, trEn } from "@/lib/i18n";
import { svc } from "@/components/home/Info";
import { GROUPS, IMG, LAND_RECORDS_URL, LANG_IDX, brandSwap, catName, waLink } from "@/lib/app/constants";
import { prefersReducedMotion } from "@/components/core/hooks";
import { pick, useLang } from "@/components/core/lang";
import { getFounder, rvInitial } from "@/lib/app/seed";
import { useRevealOnce } from "@/components/home/DealStrip";
import { Icon, SafeImg, WhatsAppIcon } from "@/components/core/media";
import { waText } from "@/components/layout/Misc";
import { DOCS, DOC_NOTE, Field } from "@/components/forms/Meeting";
import { CARDS } from "@/components/home/Ecosystem";
import { getDb, saveDb } from "@/lib/app/store";
import { allProps } from "@/lib/app/live";
import { PropertyCard } from "@/components/property/PropertyCard";
import { MOBILE_RE, cleanMobile } from "@/lib/app/helpers";
import { REMOTE, submitRemote } from "@/lib/app/backend";
import { QUEUED_MSG } from "@/lib/app/backend";
import { ex, hint } from "@/components/forms/hints";
import { A } from "@/components/core/A";
import { useConsentGate } from "@/components/forms/ConsentBox";
import { CookieNotice, PrivacyNotice, RightsForm } from "@/components/pages/PrivacyPages";
import { consentProof } from "@/lib/app/consent";
import { CatCard } from "@/components/home/CatCard";


const LEGAL = {
  privacy: ["Privacy", "We collect only the details you type into our forms (name, mobile, requirement). They are never published and are shared only with matched, verified parties after a meeting. No document is uploaded to this website."],
  terms: ["Terms", "Earthix Property is a broker-facilitated matchmaking service for Saharsa district. Listings shown are showcase examples. Our commission is told in writing before negotiation. Never pay advance money to see a property."],
  cookies: ["Cookies", "Your language and saved properties are kept on this device only after you agree in Privacy settings. No advertising or tracking cookies are used."],
  rights: ["Your data rights", ""],
  disclaimer: ["Disclaimer", "Local land units vary; confirm with the amin or registry office. Images are illustrative and not photos of the actual listing. Check land records at the Bihar Bhumi portal before any deal."],
};

function FaqPage() {
  useEffect(() => {
    const el = ensureTag("script", "pm-faq", { type: "application/ld+json" });
    el.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQS.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
    return () => { const x = document.getElementById("pm-faq"); if (x) x.remove(); };
  }, []);
  return (
    <div className="wrap" style={{ maxWidth: 680, paddingBottom: 48 }}>
      <PageHead pill="FAQ" plain="Questions, " hl="answered." />
      {FAQS.map(([q, a], k) => <details className="card acc" key={k}><summary>{tr(q)}</summary><p className="cb">{q === "Which areas do you serve?" ? svc("note") + " " + [" Right now: the 10 blocks of Saharsa plus Saharsa Town.", " अभी: सहरसा के 10 ब्लॉक और सहरसा टाउन।", " اس وقت: سہرسا کے 10 بلاک اور سہرسا ٹاؤن۔"][LANG_IDX[LANG_NOW.v] ?? 0] : tr(a)}</p></details>)}
    </div>
  );
}

function LegalPage({ route }) {
  const tab = LEGAL[route.params.tab] ? route.params.tab : "privacy";
  return (
    <div className="wrap" style={{ maxWidth: 680, paddingBottom: 48 }}>
      <PageHead pill="Legal" plain={LEGAL[tab][0] + " "} hl={tab === "rights" ? "form." : "notice."} />
      <div className="chiprow" style={{ marginBottom: 16 }}>{Object.keys(LEGAL).map((k) => <A key={k} className="areachip" aria-current={k === tab} style={k === tab ? { background: "var(--teal-soft)" } : null} href={"#/legal?tab=" + k}>{tr(LEGAL[k][0])}</A>)}</div>
      {tab === "privacy" ? <PrivacyNotice /> : tab === "cookies" ? <CookieNotice /> : tab === "rights" ? <RightsForm /> : <div className="card"><p className="cb">{tr(LEGAL[tab][1])}</p>{tab === "disclaimer" && <A href={LAND_RECORDS_URL} target="_blank" rel="noopener noreferrer" style={{ color: "var(--teal)", fontWeight: 600 }}>{tr("Bihar Bhumi ↗")}</A>}</div>}
    </div>
  );
}

// Types the message letter by letter (like handwriting). The invisible full text keeps the height fixed, so nothing jumps.
function TypeText({ text, active, start, ms }) {
  const liveRef = useRef(null);
  useEffect(() => {
    const el = liveRef.current;
    if (!el) return undefined;
    if (!active) { el.textContent = ""; el.classList.remove("typing"); return undefined; }
    if (prefersReducedMotion()) { el.textContent = text; return undefined; }
    const chars = typeof Intl !== "undefined" && Intl.Segmenter ? Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), (x) => x.segment) : Array.from(text);
    let raf = 0, t0 = 0, last = -1;
    const tick = (now) => {
      if (!t0) t0 = now;
      const k = Math.max(0, Math.min(chars.length, Math.floor((now - t0 - start * 1000) / ms)));
      if (k !== last) { last = k; el.textContent = chars.slice(0, k).join(""); }
      el.classList.toggle("typing", k < chars.length);
      if (k < chars.length) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, active, start, ms]);
  return <span className="tq"><span className="tq-ghost" aria-hidden="true">{text}</span><span className="tq-live" ref={liveRef} aria-hidden="true" /></span>;
}

function FounderCard({ settings }) {
  const { lang } = useLang();
  const i = LANG_IDX[lang] ?? 0;
  const F = getFounder(settings);
  const L = (en, hi, ur) => [en, hi, ur][i];
  const [ref, on] = useRevealOnce(0.3);
  const text = String(brandSwap(F.note[i], i) || "").trim();
  const n = Array.from(text).length;
  const START = 0.5;
  const ms = Math.max(3, Math.min(14, 2200 / Math.max(1, n))); // the message types out in about 2 seconds
  const sd = (START + (n * ms) / 1000 + 0.3).toFixed(2) + "s";
  return (
    <section ref={ref} className={"fnd" + (on ? " in" : "") + (F.photo ? "" : " nophoto")} aria-label={L("Message from the Founder", "संस्थापक का संदेश", "بانی کا پیغام")}>
      <div className="fnd-ph">
        {F.photo ? <img src={F.photo} alt={F.name[i]} loading="lazy" /> : <div className="fnd-ini" aria-hidden="true">{rvInitial(F.name[0])}</div>}
        
      </div>
      <div className="fnd-tx">
        <span className="pill">{L("Message from the Founder", "संस्थापक का संदेश", "بانی کا پیغام")}</span>
        <blockquote aria-label={text}><TypeText text={text} active={on} start={START} ms={ms} /></blockquote>
        <div className="fnd-sig" style={{ "--sd": sd }}><b>{F.name[i]}</b><span>{brandSwap(F.role[i], i)}</span></div>
      </div>
    </section>
  );
}

function AboutPage({ settings }) {
  const { lang } = useLang();
  return (
    <div className="wrap" style={{ maxWidth: 680, paddingBottom: 48 }}>
      <PageHead pill="About" plain="Private, local, " hl="honest." sub="Earthix Property connects verified buyers and sellers in Saharsa district without ever publishing their details." />
      <FounderCard settings={settings} />
    </div>
  );
}

function FraudTips() {
  const tips = ["Never pay advance money to see a property.", "Meet only at our office with papers in front of you.", "Check land records on the Bihar Bhumi portal.", "Never hand original documents to anyone."];
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <h3 className="ct" style={{ marginTop: 0 }}>{tr("Fraud-safety tips")}</h3>
      {tips.map((x) => <div key={x} className="bul"><span style={{ color: "var(--green)" }}><Icon name="check" size={18} /></span>{tr(x)}</div>)}
      <A href="#/legal?tab=disclaimer" style={{ color: "var(--teal)", fontWeight: 600, display: "inline-block", marginTop: 12 }}>{tr("Read the Disclaimer ›")}</A>
    </div>
  );
}

function FooterMore({ settings }) {
  const { lang } = useLang();
  const soc = settings.socials || {};
  const circles = [["WhatsApp", waLink(settings.whatsapp, waText("general", {}, lang)), "#25d366", <WhatsAppIcon size={20} key="w" />], ["YouTube", soc.youtube, "#e02020", "▶"], ["Facebook", soc.facebook, "#1877f2", "f"], ["Instagram", soc.instagram, "linear-gradient(45deg,#f58529,#dd2a7b,#8134af)", "IG"]].filter((c) => c[1]);
  return (
    <div>
      <div style={{ display: "flex", gap: 10, margin: "20px 0" }}>{circles.map(([n, u, bg, ic]) => <A key={n} href={u} target="_blank" rel="noopener noreferrer" aria-label={n} className="soc" style={{ background: bg }}>{ic}</A>)}</div>
      <div className="fcols">
        <div><h4>{tr("RESOURCES")}</h4>{[["Track My Request", "#/track"], ["Book a Meeting", "#/book-meeting"], ["Privacy", "#/legal?tab=privacy"], ["Terms", "#/legal?tab=terms"], ["Cookies", "#/legal?tab=cookies"], ["Disclaimer", "#/legal?tab=disclaimer"]].map(([n, h]) => <A key={h} href={h}>{tr(n)}</A>)}</div>
        <div><h4>{tr("STAY UPDATED")}</h4><p style={{ fontSize: 15, margin: "0 0 10px" }}>{tr("Get new listings and tips in your inbox.")}</p>{["Private & secure", svc("badge"), "Free meeting booking"].map((x) => <div key={x} className="bul" style={{ fontSize: 13 }}><span className="tick"><Icon name="check" size={14} /></span>{tr(x)}</div>)}</div>
      </div>
    </div>
  );
}

const STEPS = [
  ["You tell us what you want to buy or sell, privately, by form, call or WhatsApp.", "Your name, mobile number and a short description."],
  ["You visit our office. We check your papers and explain our commission in writing. The first meeting is free.", "Photocopies of your documents. See the checklist below."],
  ["We match you with verified parties and introduce you privately, never publicly.", "Your decision to go ahead, and any questions you have."],
  ["The price is agreed, papers go to registry with our support, and the commission is told upfront.", "Original documents for registry and funds as agreed."],
];

function HowPage({ route }) {
  const { lang } = useLang();
  const startAt = Math.min(Math.max(Number(route && route.params.step) || 0, 0), 4);
  const docsFor = (k) => (k === 1 ? Array.from(new Set(DOCS.buy.concat(DOCS.sell))) : k === 0 ? ["Nothing to upload. Bring papers to the meeting."] : k === 2 ? ["Identity proof of both sides, checked by us."] : ["Sale deed, khatiyan, mutation paper, rent receipt and ID proofs."]);
  return (
    <div className="wrap" style={{ paddingBottom: 48, maxWidth: 720 }}>
      <PageHead pill="How it works" plain="Four simple " hl="steps." sub="No public listings. No pressure." />
      {CARDS.how.map(([ic, title, body], k) => (
        <details className="card acc" key={title} open={startAt === k + 1}>
          <summary><span className="tile" style={{ marginInlineEnd: 12 }}><Icon name={ic} size={22} /></span>{k + 1}. {trEn(title, lang)}</summary>
          <p className="cb"><b>{tr("What happens:")}</b> {tr(STEPS[k][0])}</p>
          <p className="cb"><b>{tr("What you need:")}</b> {tr(STEPS[k][1])}</p>
          <details><summary style={{ fontWeight: 600, cursor: "pointer", minHeight: 44, display: "flex", alignItems: "center" }}>{tr("Documents")}</summary><ul style={{ paddingInlineStart: 18, fontSize: 14 }}>{docsFor(k).map((d) => <li key={d}>{tr(d)}</li>)}</ul><p style={{ fontSize: 12.5 }}>{tr(DOC_NOTE)}</p></details>
        </details>
      ))}
      <p style={{ textAlign: "center", marginTop: 24 }}><A className="btn btn-primary" href="#/sell">{tr("Start with a Sell request ›")}</A></p>
    </div>
  );
}

function SafetyPage() {
  const { lang, t } = useLang();
  return (
    <div className="wrap" style={{ paddingBottom: 48, maxWidth: 720 }}>
      <PageHead pill="Safety" plain={t("pillSafe")} hl="" sub={t("subSafe")} />
      <div className="grid">
        {CARDS.safe.map(([ic, title, body]) => (
          <div className="card" key={title}>
            <span className="tile"><Icon name={ic} size={22} /></span>
            <h3 className="ct">{trEn(title, lang)}</h3><p className="cb">{trEn(body, lang)}</p>
          </div>
        ))}
      </div>
      <FraudTips />
      <p style={{ textAlign: "center", marginTop: 24 }}><A className="btn btn-primary" href="#/contact">{t("navContact")} ›</A></p>
    </div>
  );
}

function CategoriesPage() {
  const { lang } = useLang();
  const i = LANG_IDX[lang] ?? 0;
  const GN = { land: ["Land", "ज़मीन", "زمین"], residential: ["Residential", "आवासीय", "رہائشی"], commercial: ["Commercial", "व्यावसायिक", "تجارتی"] };
  return (
    <div className="wrap" style={{ paddingBottom: 48 }}>
      <PageHead pill="Categories" plain="Our " hl="categories." />
      {Object.keys(GROUPS).map((g) => <div key={g}><h3 className="ct cc-gh">{GN[g][i]}</h3><div className="cgrid">{GROUPS[g].map((s) => <CatCard key={s} slug={s} />)}</div></div>)}
    </div>
  );
}

function SavedPage({ saved, toggle }) {
  const { t } = useLang();
  const list = allProps().filter((p) => saved.includes(p.id));
  return (
    <div className="wrap" style={{ paddingBottom: 48 }}>
      <PageHead pill={t("saved")} plain="Saved " hl="properties." />
      {list.length ? <div className="grid pgrid">{list.map((p) => <PropertyCard key={p.id} p={p} saved onToggleSave={toggle} />)}</div> : <div className="card" style={{ textAlign: "center" }}><p>{tr("Nothing saved yet.")}</p><A className="btn btn-primary" href="#/buy">{t("browse")}</A></div>}
    </div>
  );
}

function ContactPage({ settings, toast }) {
  const { t, lang } = useLang();
  const [f, setF] = useState({ name: "", mobile: "", message: "", consent: false }), [err, setErr] = useState({});
  const cg = useConsentGate("message");
  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (f.name.trim().length < 2) er.name = "Enter your name.";
    if (!MOBILE_RE.test(f.mobile)) er.mobile = "Enter a valid 10-digit mobile number.";
    if (f.message.trim().length < 5) er.message = "Write a short message.";
    setErr(er); if (Object.keys(er).length) return;
    const finish = () => {
      toast("Message sent"); setF({ name: "", mobile: "", message: "", consent: false });
    };
    cg.ask(() => {
      submitRemote("send_message", { name: f.name.trim(), mobile: f.mobile, message: f.message.trim(), consent: consentProof(lang) }).then((res) => { if (!res.ok) { toast(res.error); return; } finish(); if (res.queued) toast(QUEUED_MSG); });
    });
  };
  const copy = (n) => { try { navigator.clipboard.writeText(n).then(() => toast("Number copied"), () => toast(n)); } catch (e) { toast(n); } };
  return (
    <div className="wrap" style={{ maxWidth: 640, paddingBottom: 48 }}>
      <PageHead pill={t("navContact")} plain="Talk to " hl="us." />
      <div className="card" style={{ marginBottom: 16 }}>
        {settings.phones.map((n) => <div key={n} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", minHeight: 44 }}><A href={"tel:+91" + n} dir="ltr">{n}</A><button type="button" className="btn btn-outline" style={{ height: 36 }} onClick={() => copy(n)}>{tr("Copy")}</button></div>)}
        <p className="cb">{pick(settings.address, useLang().lang)}</p>
        <A href={settings.map} target="_blank" rel="noopener noreferrer" style={{ color: "var(--teal)", fontWeight: 600 }}>{tr("Get Directions")} ↗</A>
      </div>
      <form className="card" onSubmit={submit} noValidate onChange={cg.watch}>
        <Field id="c-name" label={tr("Your name")} error={err.name}><input id="c-name" placeholder={ex("name")} className="inp" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field id="c-mobile" hint={hint("mobile")} label={tr("Mobile number")} error={err.mobile}><input id="c-mobile" placeholder={ex("mobile")} className="inp" dir="ltr" inputMode="numeric" value={f.mobile} onChange={(e) => setF({ ...f, mobile: cleanMobile(e.target.value) })} /></Field>
        <Field id="c-msg" hint={hint("msg")} label={tr("Message")} error={err.message}><textarea id="c-msg" placeholder={ex("msg")} className="inp" style={{ height: 100, padding: 12 }} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></Field>
        {cg.on ? cg.render(false, f.name.trim() + " · " + f.mobile) : <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: 14 }}>{tr("Send message")}</button>}
      </form>
    </div>
  );
}

export { AboutPage, CategoriesPage, ContactPage, FaqPage, FooterMore, FounderCard, FraudTips, HowPage, SafetyPage, LEGAL, LegalPage, STEPS, SavedPage, TypeText };
