"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { LANG_NOW, isRtl, tr } from "@/lib/i18n";
import { pick, useLang } from "@/components/core/lang";
import { BUY_LAST, ex } from "@/components/forms/hints";
import { navigate, replaceQuery } from "@/lib/app/nav";
import { getDb } from "@/lib/app/store";
import { BLOCKS_FILTER, BRAND, BRAND_TAG, CATEGORIES, EMI_CATEGORIES, GROUPS, IMG_ILLUSTRATIVE, LAND_RECORDS_URL, LANG_IDX, UNITS, WEB, catName, fmtINR, fmtNum, fromSqft, pricePerKatha, toSqft, waLink } from "@/lib/app/constants";
import { allProps } from "@/lib/app/live";
import { BuyCta } from "@/components/forms/BuyCta";
import { Icon, SafeImg } from "@/components/core/media";
import { RequirementSection, SearchSelect } from "@/components/forms/FormKit";
import { Field } from "@/components/forms/Meeting";
import { PropActions, PropDetailsCard, PropertyCard, VidPoster, openViewer, rectOf } from "@/components/property/PropertyCard";
import { parseVideo } from "@/lib/app/video";
import { waText } from "@/components/layout/Misc";
import { Section } from "@/components/pages/MorePages2";
import { MapCard, MediaClips, Thumbs, propImages } from "@/components/property/PropertyMedia";
import { prefersReducedMotion, useSwipe } from "@/components/core/hooks";
import { L3 } from "@/lib/app/content";
import { priceSuffix } from "@/lib/app/seed";
import { PMLogo } from "@/components/core/Logo";
import { EmiCard } from "@/components/pages/Account";
import { CategoriesSection, Hero, SectionHead } from "@/components/home/HomeSections";
import { CARDS, CardsSection, Ecosystem, Showcase, toolLinks } from "@/components/home/Ecosystem";
import { FounderCard } from "@/components/pages/MorePages";
import { svc } from "@/components/home/Info";
import { DealStrip } from "@/components/home/DealStrip";
import { Newsletter, Reviews } from "@/components/home/Reviews";
import { CtaBand } from "@/components/layout/Footer";
import { A } from "@/components/core/A";
import { getConsent } from "@/lib/app/consent";



// ---------- PAGES ----------
function PageHead({ pill, plain, hl, sub }) {
  return <div className="sec-head" style={{ paddingTop: 24 }}><span className="pill">{tr(pill)}</span><h1 className="h1"><span>{tr(plain)}</span><span className="hl">{tr(hl)}</span></h1>{sub && <p className="sub">{tr(sub)}</p>}</div>;
}

function BuyPage({ route, saved, toggle }) {
  const { lang, t } = useLang();
  const group = route.params.group || "";
  const [f, setF] = useState(() => (!route.parts[1] && !Object.keys(route.params).length && BUY_LAST.f) || { category: route.parts[1] || route.params.category || "", block: route.params.block || "", maxPrice: "", areaMin: "", areaUnit: "Katha", verified: false, sort: "new" });
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const firstRun = useRef(true);
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }));
  useEffect(() => { BUY_LAST.f = f; }, [f]);
  useEffect(() => { if (firstRun.current) { firstRun.current = false; return undefined; } setLoading(true); const id = setTimeout(() => setLoading(false), 420); return () => clearTimeout(id); }, [f.category, f.block, f.maxPrice, f.areaMin, f.areaUnit, f.verified, f.sort, group]);
  useEffect(() => { const id = setTimeout(() => replaceQuery(route.path, { category: route.parts[1] ? "" : f.category, block: f.block, group, max: f.maxPrice, areaMin: f.areaMin, unit: f.areaMin ? f.areaUnit : "", verified: f.verified ? "1" : "", sort: f.sort === "new" ? "" : f.sort }), 300); return () => clearTimeout(id); }, [route.path, route.parts, f, group]);
  const kat = getDb().settings.sqftPerKatha;
  const minSq = Number(f.areaMin) > 0 ? toSqft(f.areaMin, f.areaUnit, kat) : 0;
  const list = allProps().filter((p) => (!f.category || p.category === f.category) && (!group || (GROUPS[group] && GROUPS[group].includes(p.category))) && (!f.block || p.block === f.block) && (!f.verified || p.verified) && (!(Number(f.maxPrice) > 0) || p.price <= Number(f.maxPrice)) && (!minSq || (UNITS.includes(p.unit) && toSqft(p.area, p.unit, kat) >= minSq))).sort((a, b) => (f.sort === "low" ? a.price - b.price : f.sort === "high" ? b.price - a.price : 0));
  const chips = [];
  if (f.category) chips.push([catName(f.category, lang), () => set("category", "")]);
  if (group) chips.push([group, () => navigate("#/buy")]);
  if (f.block) chips.push([f.block, () => set("block", "")]);
  if (f.maxPrice) chips.push(["≤ " + fmtINR(f.maxPrice), () => set("maxPrice", "")]);
  if (f.areaMin) chips.push(["≥ " + f.areaMin + " " + f.areaUnit, () => set("areaMin", "")]);
  if (f.verified) chips.push([t("verified"), () => set("verified", false)]);
  return (
    <div className="wrap" style={{ paddingBottom: 48 }}>
      <PageHead pill={t("navBuy")} plain="Properties in " hl="Saharsa." />
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 14 }}>
        <button type="button" className="btn btn-outline fbtn" style={{ height: 40 }} onClick={() => setOpen(true)}>Filters{chips.length ? " (" + chips.length + ")" : ""}</button>
        {chips.map(([label, clear]) => <button key={label} type="button" className="areachip" style={{ cursor: "pointer", textTransform: "capitalize" }} aria-label={"Remove filter " + label} onClick={clear}>{label} ✕</button>)}
      </div>
      {open && <div className="fback" onPointerDown={() => setOpen(false)} aria-hidden="true" />}
      <div className="buylay">
        <aside className={"fsheet" + (open ? " open" : "")} aria-label={tr("Filters")}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><b style={{ color: "var(--ink)" }}>{tr("Filters")}</b><button type="button" className="burger fclose" aria-label={t("close")} onClick={() => setOpen(false)}><Icon name="close" size={22} /></button></div>
          <SearchSelect id="f-cat" label={t("allCats")} value={f.category} options={[{ v: "", l: t("allCats") }].concat(CATEGORIES.map((c) => ({ v: c.slug, l: c.name[LANG_IDX[lang]] })))} onChange={(v) => set("category", v)} />
          <SearchSelect id="f-block" label={t("allBlocks")} value={f.block} options={[{ v: "", l: t("allBlocks") }].concat(BLOCKS_FILTER.map((b) => ({ v: b, l: b })))} onChange={(v) => set("block", v)} />
          <Field id="f-max" label={tr("Max price (₹)")}><input id="f-max" placeholder={ex("maxp")} className="inp" dir="ltr" inputMode="numeric" value={f.maxPrice} onChange={(e) => set("maxPrice", e.target.value.replace(/\D/g, ""))} /></Field>
          <Field id="f-area" label={tr("Minimum area (land units)")}><div style={{ display: "flex", gap: 8 }}><input id="f-area" placeholder={ex("minarea")} className="inp" dir="ltr" inputMode="decimal" value={f.areaMin} onChange={(e) => set("areaMin", e.target.value)} /><SearchSelect id="f-unit" compact ariaLabel="Area unit" value={f.areaUnit} options={UNITS} onChange={(v) => set("areaUnit", v)} /></div></Field>
          <SearchSelect id="f-sort" label={tr("Sort")} value={f.sort} options={[{ v: "new", l: "Newest" }, { v: "low", l: "Price: low to high" }, { v: "high", l: "Price: high to low" }]} onChange={(v) => set("sort", v)} />
          <label className="chk"><input id="f-ver" type="checkbox" checked={f.verified} onChange={(e) => set("verified", e.target.checked)} /> {tr("Verified only")}</label>
          <button type="button" className="btn btn-primary fclose" style={{ width: "100%", marginTop: 14 }} onClick={() => setOpen(false)}>Show {list.length} results</button>
        </aside>
        <div>
          {loading ? <div className="grid pgrid">{[0, 1, 2].map((k) => <div key={k} className="skel" aria-hidden="true" />)}</div>
            : list.length ? <div className="grid pgrid">{list.map((p) => <PropertyCard key={p.id} p={p} saved={saved.includes(p.id)} onToggleSave={toggle} />)}</div>
            : <div className="card" style={{ textAlign: "center" }}><p>{t("noResults")}</p><A className="btn btn-primary" style={{ marginBottom: 10 }} href="#/buy-request">{LANG_NOW.v === "hi" ? "अपनी ज़रूरत बताइए ›" : LANG_NOW.v === "ur" ? "اپنی ضرورت بتائیے ›" : "Tell us your requirement ›"}</A><A className="btn btn-wa" href={waLink(getDb().settings.whatsapp, waText("noresults", { parts: chips.map((c) => c[0]) }, lang))} target="_blank" rel="noopener noreferrer">{t("askWa")}</A></div>}
        </div>
      </div>
      <BuyCta />
    </div>
  );
}

const ytId = (u) => { const m = String(u || "").match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/); return m ? m[1] : ""; };

function VideoBox({ url, title }) {
  const info = parseVideo(url);
  if (!info.embed && !info.direct) return null;
  return (
    <div className="vbox">
      <button type="button" className="vplay" aria-label={"Play full screen: " + title} onClick={() => openViewer({ video: url, title })}><VidPoster info={info} /></button>
    </div>
  );
}

function VideoSection({ url }) {
  const vi = parseVideo(url);
  if (!vi.embed && !vi.direct) return null;
  return <Section id="sec-video"><h2 style={{ font: "800 clamp(26px,7vw,34px)/1.2 var(--display)", letterSpacing: "-.02em", color: "var(--ink)", textAlign: "center", margin: "0 0 20px" }}>{tr("See Earthix Property in Action")}</h2><VideoBox url={url} title="Earthix Property demo" /></Section>;
}

function EmiBox({ price }) {
  const [down, setDown] = useState("20"), [rate, setRate] = useState("9"), [yrs, setYrs] = useState("15");
  const P0 = price * (1 - Math.min(Math.max(Number(down) || 0, 0), 90) / 100), r = Number(rate) / 1200, n = Number(yrs) * 12;
  const emi = P0 > 0 && n > 0 ? (r > 0 ? (P0 * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : P0 / n) : null;
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <h3 className="ct" style={{ marginTop: 0 }}>{tr("Home-loan EMI estimate")}</h3>
      <Field id="de-down" label={tr("Down payment (%)")}><input id="de-down" placeholder={ex("down")} className="inp" dir="ltr" inputMode="decimal" value={down} onChange={(e) => setDown(e.target.value)} /></Field>
      <Field id="de-rate" label={tr("Interest rate (% per year)")}><input id="de-rate" placeholder={ex("rate")} className="inp" dir="ltr" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} /></Field>
      <Field id="de-yrs" label={tr("Tenure (years)")}><input id="de-yrs" placeholder={ex("yrs")} className="inp" dir="ltr" inputMode="numeric" value={yrs} onChange={(e) => setYrs(e.target.value)} /></Field>
      <p className="price" style={{ marginTop: 14 }}>{emi ? fmtINR(Math.round(emi)) + " / month" : "–"}</p>
      <p style={{ fontSize: 12.5, margin: 0 }}>{tr("Estimate only. Your bank's offer will differ.")}</p>
    </div>
  );
}

function DetailPage({ id, settings, saved, toggle, onBook, toast }) {
  const { lang, t } = useLang();
  const p = allProps().find((x) => x.id === id);
  const [gi, setGi] = useState(0);
  const imgs = p ? propImages(p) : [];
  const list = imgs.length ? imgs : [""];
  const n = list.length;
  const go = useCallback((d) => setGi((v) => (v + d + n) % n), [n]);
  const sw = useSwipe(() => go(1), () => go(-1));
  if (!p) return <NotFound />;
  const title = pick(p.title, lang);
  const isLand = UNITS.includes(p.unit);
  const sq = isLand ? toSqft(p.area, p.unit, settings.sqftPerKatha) : null;
  const ppk = isLand ? pricePerKatha(p.price, p.area, p.unit, settings.sqftPerKatha) : null;
  const related = allProps().filter((x) => x.id !== p.id && (x.category === p.category || x.block === p.block)).slice(0, 3);
  const share = async () => {
    const url = window.location.href;
    try { if (navigator.share) { await navigator.share({ title, url }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(url); toast("Link copied"); } catch (e) { toast(url); }
  };
  const msg = waText("property", { p, link: "https://" + WEB + "/#/property/" + p.id, ppk }, lang);
  return (
    <div className="wrap dpage" style={{ paddingBottom: 96 }}>
      <p style={{ fontSize: 12.5, color: "var(--muted)" }}><A href="#/">{tr("Home")}</A> / <A href="#/buy">{t("navBuy")}</A> / {title}</p>
      <div className="dp-lay"><div className="dp-a">
      <div className="slider" style={{ margin: "0 0 16px", width: "100%", aspectRatio: "4/3" }} onTouchStart={sw.onTouchStart} onTouchEnd={sw.onTouchEnd}>
        <div className="track" style={{ transform: "translateX(" + (isRtl() ? gi : -gi) * 100 + "%)" }}>{list.map((src, k) => <div className="slide" key={k} role="button" tabIndex={0} style={{ cursor: "zoom-in" }} aria-label={title + " " + (k + 1) + " – " + L3(lang, "open full screen", "फ़ुल स्क्रीन में खोलें", "فل اسکرین میں کھولیں")} onClick={(e) => openViewer({ images: list, index: k, alt: title, title, category: p.category, from: rectOf(e.currentTarget) })} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openViewer({ images: list, index: k, alt: title, title, category: p.category }); } }}><SafeImg src={src} category={p.category} alt={title + " " + (k + 1)} width={1200} height={900} /></div>)}</div>
        <span className="tag" style={{ top: 10, insetInlineStart: 10 }}>{t("showcaseTag")}</span>
        {IMG_ILLUSTRATIVE && <span className="tag" style={{ bottom: 10, insetInlineStart: 10 }}>{t("illustrative")}</span>}
        {n > 1 && <button type="button" className="arrow l" aria-label={t("prev")} onClick={() => go(-1)}><Icon name="chevL" /></button>}
        {n > 1 && <button type="button" className="arrow r" aria-label={t("next")} onClick={() => go(1)}><Icon name="chevR" /></button>}
        {n > 1 && <div className="dots">{list.map((_, k) => <button key={k} type="button" className={k === gi ? "on" : ""} aria-label={"Photo " + (k + 1)} aria-pressed={k === gi} onClick={() => setGi(k)} />)}</div>}
      </div>
      <Thumbs list={list} cur={gi} onPick={setGi} category={p.category} title={title} />
      </div><div className="dp-b">
      <PropDetailsCard p={p} settings={settings}
        head={<>
          <div className="price">{fmtINR(p.price)}{priceSuffix(p) ? t("perMonth") : ""}</div>
          {ppk && <div className="pdppk">≈ {fmtINR(Math.round(ppk))} {t("perKatha")}</div>}
          <h1 className="pdtitle">{title}</h1>
          <div className="loc"><Icon name="pin" size={14} />{p.locality}, {p.block}</div>
          <span className="mini">{catName(p.category, lang)}</span>{p.verified && <span className="mini v"><Icon name="shield" size={12} />{t("verified")}</span>}
        </>}
        foot={<PropActions p={p}>
          <div className="pc-act2">
            <button type="button" className="btn btn-outline" aria-pressed={saved.includes(p.id)} onClick={() => toggle(p.id)}><Icon name="heart" size={18} />{t("save")}</button>
            <button type="button" className="btn btn-outline" onClick={share}>{tr("Share")}</button>
          </div>
        </PropActions>} />
      </div><div className="dp-c">
      <MediaClips p={p} title={title} />
      <MapCard p={p} />
      {EMI_CATEGORIES.includes(p.category) && p.listingType !== "rent" && <EmiBox price={p.price} />}
      </div></div>
      {related.length > 0 && <div><h3 className="ct">{tr("Related properties")}</h3><div className="grid pgrid">{related.map((x) => <PropertyCard key={x.id} p={x} saved={saved.includes(x.id)} onToggleSave={toggle} />)}</div></div>}
    </div>
  );
}

const WELCOME_SEEN = { v: false };
function WelcomeCard({ onBook }) {
  const { lang } = useLang();
  const li = LANG_IDX[lang] ?? 0;
  const L = (en, hi, ur) => [en, hi, ur][li];
  const [show, setShow] = useState(false);
  const [out, setOut] = useState(false);
  // Shows on every visit: within 1 second of the page opening, whether or not cookies were accepted.
  // DPDP: the privacy choice comes first. The welcome card waits until the visitor has answered the consent bar.
  useEffect(() => {
    // Only once per visit: remembered for this browser tab, so coming back from another page never shows it again.
    let seen = WELCOME_SEEN.v; try { seen = seen || window.sessionStorage.getItem("earthix_property_welcome_seen") === "1"; } catch (e) { /* ignore */ }
    if (seen) return undefined;
    let id; const go = () => { id = setTimeout(() => { WELCOME_SEEN.v = true; try { window.sessionStorage.setItem("earthix_property_welcome_seen", "1"); } catch (e) { /* ignore */ } setShow(true); }, 300); };
    if (getConsent()) go(); else window.addEventListener("pm-consent", go, { once: true });
    return () => { clearTimeout(id); window.removeEventListener("pm-consent", go); };
  }, []);
  const close = useCallback(() => {
    setOut(true);
    setTimeout(() => { setShow(false); setOut(false); }, prefersReducedMotion() ? 0 : 480);
  }, []);
  // Closes by itself after 4.9 seconds (same moment the progress bar runs out), with a smooth slide-out.
  useEffect(() => {
    if (!show) return undefined;
    const id = setTimeout(close, 4900);
    const onKey = (e) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => { clearTimeout(id); window.removeEventListener("keydown", onKey); };
  }, [show, close]);
  if (!show) return null;
  const title = tr("Welcome to Earthix Property");
  const brandWords = String(BRAND[li]).split(/\s+/);
  const words = String(title).split(/\s+/).filter(Boolean);
  const chips = [
    ["calendar", L("Free meeting", "मुफ़्त मीटिंग", "مفت ملاقات")],
    ["lock", L("100% private", "100% निजी", "100٪ نجی")],
    ["clock", L("Mon–Sat, 10–6", "सोम–शनि, 10–6", "پیر تا ہفتہ، 10–6")],
  ];
  return (
    <div className={"welcome wc" + (out ? " out" : "")} role="dialog" aria-label={tr("Welcome")}>
      <span className="wc-bar" aria-hidden="true" />
      <button type="button" className="xbtn" style={{ position: "absolute", top: 3, insetInlineEnd: 3, width: 34, height: 34 }} aria-label={tr("Close")} onClick={close}><Icon name="close" size={15} /></button>
      <div className="wc-head">
        <span className="wc-logo"><PMLogo size={33} uid="wc" /></span>
        <span className="wc-tag">{BRAND_TAG[li]}</span>
      </div>
      <h2 className="wc-title" aria-label={title}>
        {words.map((w, k) => <span key={k} className={"wc-w" + (brandWords.includes(w) ? " hl" : "")} style={{ "--i": k }} aria-hidden="true">{w}</span>)}
      </h2>
      <p className="wc-sub">{tr("Private property help in Saharsa. Your details are never published.")}</p>
      <ul className="wc-chips">
        {chips.map(([ic, tx], k) => <li key={ic} style={{ "--i": k }}><Icon name={ic} size={12} />{tx}</li>)}
      </ul>
      <button type="button" className="btn btn-primary wc-cta" onClick={() => { close(); onBook(); }}>
        <span>{tr("Book a free meeting")}</span><span className="wc-arr"><Icon name="arrow" size={15} /></span>
      </button>
      <button type="button" className="wc-later" onClick={close}>{L("Maybe later", "बाद में", "بعد میں")}</button>
      <span className="wc-timer" aria-hidden="true" />
    </div>
  );
}

const LAND_UNITS_OK = (u) => UNITS.includes(u);

function ToolsPage({ settings }) {
  const { t } = useLang();
  const [val, setVal] = useState("1"), [unit, setUnit] = useState("Katha");
  const sq = toSqft(val, unit, settings.sqftPerKatha);
  return (
    <div className="wrap" style={{ paddingBottom: 48, maxWidth: 640 }}>
      <PageHead pill={t("pillTools")} plain="Small Tools, Big " hl="Clarity." sub={t("subTools")} />
      <form className="card" onSubmit={(e) => e.preventDefault()}>
        <h3 className="ct">{t("converter")}</h3>
        <label htmlFor="cv-val" className="lbl">{t("value")}</label><input id="cv-val" placeholder={ex("area")} className="inp" dir="ltr" inputMode="decimal" value={val} onChange={(e) => setVal(e.target.value)} />
        <SearchSelect id="cv-unit" label={t("unit")} value={unit} options={UNITS} onChange={setUnit} />
        <table style={{ width: "100%", marginTop: 14 }}><tbody>{UNITS.map((u) => <tr key={u}><td>{u}</td><td dir="ltr" style={{ textAlign: "end" }}>{fmtNum(fromSqft(sq, u, settings.sqftPerKatha), 3)}</td></tr>)}</tbody></table>
        <p className="cb" style={{ fontSize: 13 }}>{t("unitNote")}</p>
        <A className="btn btn-outline" href={LAND_RECORDS_URL} target="_blank" rel="noopener noreferrer">{tr("Bihar Bhumi ↗")}</A>
      </form>
      <EmiCard />
    </div>
  );
}

function NotFound() {
  const { t } = useLang();
  return <div className="wrap" style={{ textAlign: "center", padding: "80px 20px" }}><h1 className="h1">404</h1><p className="sub">{t("notFound")}</p><p><A className="btn btn-primary" href="#/">{t("backHome")}</A></p></div>;
}

function Home({ settings, saved, toggle, onBook, toast }) {
  const { t } = useLang();
  // Hero, the two forms and categories paint first. Everything further down renders right after.
  const [more, setMore] = useState(false);
  useEffect(() => {
    const ric = window.requestIdleCallback;
    const id = ric ? ric(() => setMore(true), { timeout: 500 }) : setTimeout(() => setMore(true), 30);
    return () => { if (ric) { if (window.cancelIdleCallback) window.cancelIdleCallback(id); } else clearTimeout(id); };
  }, []);
  return (
    <div>
      <Hero settings={settings} onBook={onBook} />
      <CategoriesSection />
      {more && <>
      <Ecosystem />
      <Showcase saved={saved} toggle={toggle} />
      <Section id="sec-areas"><SectionHead pill={t("pillAreas")} id="areas" sub={svc("note")} /><div className="chiprow">{BLOCKS_FILTER.map((b) => <A key={b} className="areachip" href={"#/buy?block=" + encodeURIComponent(b)}>{b}</A>)}</div></Section>
      <VideoSection url={settings.demoYoutubeUrl} />
      <Section id="sec-founder"><FounderCard settings={settings} /></Section>
      <Reviews />
      <CardsSection pillKey="pillWhy" id="why" subKey="subWhy" items={CARDS.why} />
      <WelcomeCard onBook={onBook} />
      <Newsletter toast={toast} />
      <CtaBand onBook={onBook} />
      </>}
    </div>
  );
}

export { BuyPage, DetailPage, EmiBox, Home, LAND_UNITS_OK, NotFound, PageHead, ToolsPage, VideoBox, VideoSection, WelcomeCard, ytId };
