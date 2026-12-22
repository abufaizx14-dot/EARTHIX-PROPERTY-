"use client";
import { isSample } from "@/lib/app/sample";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/components/core/hooks";
import { pick, useLang } from "@/components/core/lang";
import { BLOCKS, BLOCKS_FILTER, CATEGORIES, LANG_IDX, catName, fmtINR } from "@/lib/app/constants";
import { allProps } from "@/lib/app/live";
import { getDb } from "@/lib/app/store";
import { propImages } from "@/components/property/PropertyMedia";
import { Icon, SafeImg } from "@/components/core/media";
import { priceSuffix } from "@/lib/app/seed";
import { navigate } from "@/lib/app/nav";
import { PickBtn } from "@/components/forms/FormKit";
import { CountUp } from "@/components/home/Info";
import { isRtl } from "@/lib/i18n";
import { A } from "@/components/core/A";


// ---------- DEAL STRIP: Flipkart-style product row (phone 2 cards, tablet 3, desktop 5 per slide; swipe, arrows, dots, auto-slide) ----------
function useRevealOnce(th) {
  const ref = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") { setOn(true); return undefined; }
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: th || 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, [th]);
  return [ref, on];
}

function DealStrip({ more }) {
  const { lang, t } = useLang();
  const li = LANG_IDX[lang] ?? 0;
  const L = (en, hi, ur) => [en, hi, ur][li];
  const rowRef = useRef(null);
  const paused = useRef(false);
  const [page, setPage] = useState(0);
  const [per, setPer] = useState(2);
  const [boxRef, seen] = useRevealOnce(0.15);
  const sale = allProps().filter((p) => p.listingType !== "rent");
  const flagged = sale.filter((p) => p.featured);
  const rest = sale.filter((p) => !p.featured);
  const autoFill = !(getDb().settings.autoSpots && getDb().settings.autoSpots.topPicks === false);   // admin can switch off the automatic fill
  const list = autoFill ? flagged.concat(rest).slice(0, Math.min(12, Math.max(6, flagged.length))) : flagged.slice(0, 12);
  const pages = Math.max(1, Math.ceil(list.length / per));
  useEffect(() => {
    const calc = () => setPer(window.innerWidth >= 1000 ? 5 : window.innerWidth >= 640 ? 3 : 2);
    calc();
    window.addEventListener("resize", calc);
    return () => window.removeEventListener("resize", calc);
  }, []);
  const dirSign = () => (isRtl() ? -1 : 1);
  const pageW = () => { const el = rowRef.current; return el ? el.clientWidth + 10 : 0; };
  const goTo = useCallback((p) => {
    const el = rowRef.current;
    if (!el) return;
    el.scrollTo({ left: dirSign() * p * pageW(), behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, []);
  const onScroll = () => {
    const el = rowRef.current;
    if (!el) return;
    const w = pageW();
    if (w) setPage(Math.min(pages - 1, Math.max(0, Math.round(Math.abs(el.scrollLeft) / w))));
  };
  useEffect(() => {
    if (pages < 2 || prefersReducedMotion() || !seen) return undefined;
    const id = setInterval(() => { if (!paused.current && !document.hidden) { const el = rowRef.current; const w = pageW(); const cur = el && w ? Math.round(Math.abs(el.scrollLeft) / w) : 0; goTo((cur + 1) % pages); } }, 4200);
    return () => clearInterval(id);
  }, [pages, seen, goTo]);
  if (!list.length) return null;
  const hold = () => { paused.current = true; };
  const free = () => { setTimeout(() => { paused.current = false; }, 2500); };
  const title = more ? L("More picks for you", "आपके लिए और विकल्प", "آپ کے لیے مزید انتخاب") : L("Top picks for buyers", "खरीदारों के लिए खास चुनाव", "خریداروں کے لیے خاص انتخاب");
  return (
    <section ref={boxRef} className={"ds" + (seen ? " seen" : "")} aria-label={title}>
      <div className="ds-head">
        <h3><span className="ds-bar" aria-hidden="true" />{title}</h3>
        <A href="#/buy" className="ds-all" aria-label={L("View all properties for sale", "बिक्री की सभी प्रॉपर्टी देखें", "فروخت کی تمام پراپرٹیز دیکھیں")}>{L("View all", "सभी देखें", "سب دیکھیں")} ›</A>
      </div>
      <div className="ds-wrap" onMouseEnter={hold} onMouseLeave={free} onTouchStart={hold} onTouchEnd={free} onFocus={hold} onBlur={free}>
        {pages > 1 && <button type="button" className="ds-arrow prev" aria-label={L("Previous", "पिछला", "پچھلا")} onClick={() => goTo((page - 1 + pages) % pages)}>‹</button>}
        <div className="ds-row" ref={rowRef} onScroll={onScroll}>
          {list.map((p, k) => {
            const title2 = pick(p.title, lang);
            const img = propImages(p)[0] || "";
            return (
              <A key={p.id} className="dcard" style={{ "--k": k }} href={"#/property/" + p.id} aria-label={title2}>
                <div className="dim">
                  <SafeImg src={img} category={p.category} alt={title2} width={480} height={360} sizes="(max-width: 700px) 90vw, 360px" />
                  <span className="dcat">{catName(p.category, lang)}</span>
                  {p.verified && <span className="dver"><Icon name="shield" size={11} />{t("verified")}</span>}
                </div>
                <div className="dbody">
                  <div className="dtitle">{title2}</div>
                  <div className="dprice">{fmtINR(p.price)}<small>{priceSuffix(p) ? t("perMonth") : ""}</small></div>
                  <div className="dloc"><Icon name="pin" size={12} />{p.locality}, {p.block}</div>
                  {p.area ? <div className="darea">{p.area} {p.unit}</div> : null}
                </div>
              </A>
            );
          })}
        </div>
        {pages > 1 && <button type="button" className="ds-arrow next" aria-label={L("Next", "अगला", "اگلا")} onClick={() => goTo((page + 1) % pages)}>›</button>}
      </div>
      {pages > 1 && <div className="ds-dots" role="tablist">{Array.from({ length: pages }).map((_, k) => <button key={k} type="button" role="tab" aria-selected={k === page} aria-label={(k + 1) + " / " + pages} className={k === page ? "on" : ""} onClick={() => goTo(k)} />)}</div>}
    </section>
  );
}

function HeroExtras() {
  const { lang } = useLang();
  const li = LANG_IDX[lang] ?? 0;
  const L = (en, hi, ur) => [en, hi, ur || en][li];
  const [cat, setCat] = useState(""), [blk, setBlk] = useState("");
  const props = allProps();
  const realCount = props.filter((p) => !isSample(p)).length;
  const go = (e) => { e.preventDefault(); navigate("#/buy" + (cat ? "/" + cat : "") + (blk ? "?block=" + encodeURIComponent(blk) : "")); };
  const stats = [
    realCount ? [realCount, L("Listings", "लिस्टिंग", "لسٹنگ"), "#/buy", "home"] : [props.length, L("Sample listings", "नमूना लिस्टिंग", "نمونہ لسٹنگ"), "#/buy", "home"],
    // Real count when listings are verified; otherwise a check mark (no invented number).
    [props.filter((p) => p.verified).length || 1, L("Admin-verified", "एडमिन-सत्यापित", "ایڈمن سے تصدیق شدہ"), props.some((p) => p.verified) ? "#/buy?verified=1" : "#/buy", "shield", !props.some((p) => p.verified)],
    [CATEGORIES.length, L("Property types", "प्रॉपर्टी के प्रकार", "پراپرٹی کی اقسام"), "#/categories", "layers"],
    [BLOCKS.length, L("Blocks covered", "ब्लॉक कवर", "بلاک"), "#/buy", "pin"],
  ].filter((x) => x[0] > 0); // a counter that would read "0" is left out, never inflated or faked
  return (
    <div className="hx" onClick={(e) => e.stopPropagation()}>
      <DealStrip />
      <form className="hsearch" onSubmit={go} aria-label={L("Find a property", "प्रॉपर्टी खोजें", "پراپرٹی تلاش کریں")}>
        <b className="hs-t">{L("Find your property", "अपनी प्रॉपर्टी खोजें", "اپنی پراپرٹی تلاش کریں")}</b>
        <div className="hs-row">
          <label><span>{L("Type", "प्रकार", "قسم")}</span><PickBtn className="hs-pick" title={L("Type", "प्रकार", "قسم")} value={cat} onChange={setCat} options={[{ v: "", l: L("All categories", "सभी श्रेणियाँ", "تمام اقسام") }].concat(CATEGORIES.map((c) => ({ v: c.slug, l: c.name[li] })))} /></label>
          <label><span>{L("Block", "ब्लॉक", "بلاک")}</span><PickBtn className="hs-pick" title={L("Block", "ब्लॉक", "بلاک")} value={blk} onChange={setBlk} options={[{ v: "", l: L("All blocks", "सभी ब्लॉक", "تمام بلاکس") }].concat(BLOCKS_FILTER.map((b) => ({ v: b, l: b })))} /></label>
          <button type="submit" className="btn btn-primary">{L("Search", "खोजें", "تلاش")} ›</button>
        </div>
      </form>
      <div className="hstats">{stats.map(([n, l, href, ic, mark], k) => <A key={l} href={href} className="hstat" style={{ "--k": k }}><span className="hs-ic"><Icon name={ic} size={20} /></span><span className="hs-tx"><b>{mark ? <svg className="hs-chk" viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M4.5 12.5l5 5L19.5 6.5" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg> : <><CountUp to={n} />{n > 0 ? "+" : ""}</>}</b><span>{l}</span></span></A>)}</div>
    </div>
  );
}

export { DealStrip, HeroExtras, useRevealOnce };
