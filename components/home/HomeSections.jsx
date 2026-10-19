"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Heading, pick, useLang } from "@/components/core/lang";
import { BRAND, CATEGORIES, IMG, LANG_IDX } from "@/lib/app/constants";
import { prefersReducedMotion, useSwipe } from "@/components/core/hooks";
import { HOME_ACTIVE } from "@/components/forms/BuyRequest";
import { Icon, SafeImg } from "@/components/core/media";
import { navigate } from "@/lib/app/nav";
import { HERO_CATS } from "@/components/core/Logo";
import { openInfo, svc } from "@/components/home/Info";
import { HeroExtras } from "@/components/home/DealStrip";
import { SHAYARI } from "@/lib/app/seed";
import { getDb } from "@/lib/app/store";
import { isRtl } from "@/lib/i18n";
import { A } from "@/components/core/A";



// ---------- HERO PHOTO SLIDER ----------
function HeroSlider({ slides, idxRef }) {
  const { t } = useLang();
  const list = slides && slides.length ? slides : IMG.hero;
  const [i, setI] = useState(0);
  const paused = useRef(false);
  const n = list.length;
  useEffect(() => { if (idxRef) idxRef.current = i; }, [i, idxRef]);
  const go = useCallback((d) => setI((v) => (v + d + n) % n), [n]);
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const id = setInterval(() => { if (!paused.current && HOME_ACTIVE.v && !document.hidden) go(1); }, 4500);
    return () => clearInterval(id);
  }, [go]);
  const sw = useSwipe(() => go(1), () => go(-1));
  const cats = ["farmland", "plots", "roadtouch", "house", "shop"];
  return (
    <div className="slider" onTouchStart={(e) => { paused.current = true; sw.onTouchStart(e); }} onTouchEnd={(e) => { sw.onTouchEnd(e); paused.current = false; }}>
      <div className="track" style={{ transform: "translateX(" + (isRtl() ? i : -i) * 100 + "%)" }}>
        {list.map((src, k) => <div className="slide" key={k}><SafeImg src={src} category={cats[k % 5]} alt={"Saharsa property " + (k + 1)} width={900} height={675} eager={k === 0} /></div>)}
      </div>
      <button type="button" className="arrow l" aria-label={t("prev")} onClick={() => go(-1)}><Icon name="chevL" /></button>
      <button type="button" className="arrow r" aria-label={t("next")} onClick={() => go(1)}><Icon name="chevR" /></button>
      <div className="dots">{list.map((_, k) => <button key={k} type="button" className={k === i ? "on" : ""} aria-label={"Slide " + (k + 1)} aria-pressed={k === i} onClick={() => setI(k)} />)}</div>
    </div>
  );
}


// ---------- HERO (pill, H1, subtitle, buttons, meeting link, gold line, chips, THEN slider) ----------
function Hero({ settings, onBook }) {
  const { t } = useLang();
  const idx = useRef(0);
  const touch = useRef({ x: 0, moved: false });
  const openHero = (e) => {
    if (touch.current.moved) return;
    const el = e.target && e.target.closest ? e.target : null;
    if (!el || el.closest("a,button,input,select,textarea,label,summary")) return;
    navigate(el.closest(".slider") ? "#/buy/" + HERO_CATS[idx.current % HERO_CATS.length] : "#/buy");
  };
  return (
    <div className="hero-click" role="group" aria-label={t("browse")} tabIndex={0} onClick={openHero}
      onKeyDown={(e) => { if (e.key === "Enter" && e.target === e.currentTarget) navigate("#/buy"); }}
      onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, moved: false }; }}
      onTouchMove={(e) => { if (Math.abs(e.touches[0].clientX - touch.current.x) > 12) touch.current.moved = true; }}
      onTouchEnd={() => { setTimeout(() => { touch.current.moved = false; }, 350); }}>
      <section className="hero">
        <div className="orbs" aria-hidden="true"><i /><i /><i /></div>
        <span className="pill up">{svc("badge")}</span>
        <Heading id="hero" level={1} />
        <p className="sub">{t("heroSub")}</p>
        <div className="row">
          <A className="btn btn-outline" href="#/buy">{t("buyProperty")}</A>
          <A className="btn btn-primary" href="#/sell">{t("sellProperty")} ›</A>
          <A className="btn btn-outline rentbtn" href="#/rent">{t("rentProperty")} ›</A>
        </div>
        <p style={{ margin: "14px 0 0" }}><button type="button" className="btn btn-link" onClick={onBook}><Icon name="calendar" size={18} />{t("bookMeeting")}</button></p>
        <p className="goldline">{t("heroLine")}</p>
        <p className="svcnote"><span className="dot" aria-hidden="true" /><span>{svc("note")}</span></p>
        <div className="chips">
          {[["lock", "chipPrivate", "Nothing is published"], ["rupee", "chipCommission", "Commission told upfront"], ["shield", "chipVerified", "Admin-verified listings"]].map(([ic, k, key]) => <button type="button" className="chip chipbtn" key={k} aria-haspopup="dialog" onClick={() => openInfo(key)}><b><Icon name={ic} size={16} /></b>{t(k)}</button>)}
        </div>
        <HeroExtras />
      </section>
      <HeroSlider slides={settings.heroSlides} idxRef={idx} />
    </div>
  );
}


// ---------- A. SHAYARI BAND ----------
const SH_BUBS = [[8, 9, 8, 0], [24, 14, 10, 1.8], [46, 8, 7, 3.4], [66, 16, 11, 0.9], [84, 10, 9, 2.6], [94, 7, 8, 4.4]];

const shWords = (text, base) => String(text || "").split(/\s+/).filter(Boolean).map((w, k) => <React.Fragment key={k}>{k ? " " : null}<span className="sw" style={{ "--d": (base + k * 0.09).toFixed(2) + "s" }}>{w}</span></React.Fragment>);

function ShayariBand({ settings }) {
  const { lang } = useLang();
  const lines = (settings.shayari && settings.shayari[lang]) || SHAYARI[lang];
  const [i, setI] = useState(0);
  const paused = useRef(false);
  const n = lines.length;
  const go = useCallback((d) => setI((v) => (v + d + n) % n), [n]);
  useEffect(() => { setI(0); }, [lang]);
  useEffect(() => {
    const id = setInterval(() => { if (!paused.current && HOME_ACTIVE.v && !document.hidden) go(1); }, 6000);
    return () => clearInterval(id);
  }, [go]);
  const sw = useSwipe(() => go(1), () => go(-1));
  const pair = lines[i % n];
  return (
    <section className="shayari" aria-label="Shayari" onTouchStart={(e) => { paused.current = true; sw.onTouchStart(e); }} onTouchEnd={(e) => { sw.onTouchEnd(e); paused.current = false; }}>
      <div className="shcard">
        <div className="bubwrap" aria-hidden="true">{SH_BUBS.map((b, k) => <span key={k} className="bub" style={{ "--l": b[0] + "%", "--s": b[1] + "px", "--d": b[2] + "s", "--dl": b[3] + "s" }} />)}</div>
        <span className="shq" aria-hidden="true">“</span><span className="shq r" aria-hidden="true">“</span>
        <div className="orn" aria-hidden="true">✦ ✦ ✦</div>
        <div key={lang + "-" + i} aria-live="polite">
          <p className="l1">{shWords(pair[0], 0)}</p>
          <i className="shdiv" aria-hidden="true" />
          <p className="l2">{shWords(pair[1], 0.35 + String(pair[0]).split(/\s+/).length * 0.09)}</p>
        </div>
        <div className="shsign">
          <div className="sig">{"— " + BRAND[LANG_IDX[lang] ?? 0]}</div>
          <b className="shrole">{pick(["Founder", "संस्थापक", "بانی"], lang)}</b>
          <b className="shname">ABUZAR GAFFARI</b>
        </div>
        <div className="orn" aria-hidden="true" style={{ marginTop: 12 }}>✦ ✦ ✦</div>
        <div className="sdots">{lines.map((_, k) => <button key={k} type="button" className={k === i ? "on" : ""} aria-label={"Shayari " + (k + 1)} aria-pressed={k === i} onClick={() => setI(k)} />)}</div>
      </div>
    </section>
  );
}


// ---------- B. CATEGORIES ----------
function SectionHead({ pill, id, sub }) {
  return (
    <div className="sec-head">
      <span className="pill">{pill}</span>
      <Heading id={id} />
      {sub ? <p className="sub">{sub}</p> : null}
    </div>
  );
}

function CategoriesSection() {
  const { lang, t } = useLang();
  return (
    <section className="sec" id="sec-categories">
      <div className="wrap">
        <SectionHead pill={t("pillCats")} id="cats" />
        <div className="tiles">
          {CATEGORIES.map((c) => (
            <A key={c.slug} className="ctile" href={"#/buy/" + c.slug}>
              <div className="im"><SafeImg src={((getDb().settings.catImages || {})[c.slug]) || IMG.categories[c.slug]} category={c.slug} alt={c.name[LANG_IDX[lang]]} width={600} height={450} /></div>
              <span>{c.name[LANG_IDX[lang]]}</span>
            </A>
          ))}
        </div>
        <div className="stack">
          <A className="btn btn-outline" href="#/categories">{t("viewAllCats")} ›</A>
          <A className="card" style={{ display: "flex", alignItems: "center", gap: 12, padding: 16 }} href="#/sell"><span className="tile"><Icon name="rupee" /></span><b style={{ color: "var(--ink)" }}>{t("wantSell")} ›</b></A>
          <A className="card" style={{ display: "flex", alignItems: "center", gap: 12, padding: 16 }} href="#/rent"><span className="tile"><Icon name="home" /></span><b style={{ color: "var(--ink)" }}>{t("wantRent")} ›</b></A>
        </div>
      </div>
    </section>
  );
}

export { CategoriesSection, Hero, HeroSlider, SH_BUBS, SectionHead, ShayariBand, shWords };
