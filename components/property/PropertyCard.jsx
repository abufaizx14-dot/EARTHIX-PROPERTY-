"use client";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { pick, useLang } from "@/components/core/lang";
import { hasExactMap, isDirectVideo, mapLink, propImages, propVideos } from "@/components/property/PropertyMedia";
import { sceneDataUrl, sceneKey, sceneUrl, slideLabel } from "@/components/core/scenes";
import { L3, propSpecs } from "@/lib/app/content";
import { Icon, SafeImg, WhatsAppIcon, resizeUrl } from "@/components/core/media";
import { useFocusTrap, useSwipe } from "@/components/core/hooks";
import { CATEGORIES, IMG_ILLUSTRATIVE, UNITS, WEB, catName, fmtINR, pricePerKatha, waLink } from "@/lib/app/constants";
import { ytId } from "@/components/pages/PropertyPages";
import { getDb } from "@/lib/app/store";
import { priceSuffix } from "@/lib/app/seed";
import { waText } from "@/components/layout/Misc";
import { isRtl, tr } from "@/lib/i18n";
import { openMeeting } from "@/components/core/Logo";
import { openEnquiry } from "@/components/forms/Enquiry";
import { A } from "@/components/core/A";



// ---------- PROPERTY CARD (Showcase + Buy): photo carousel, video clip and bold full details ----------
function SpecList({ rows }) {
  return <dl className="specs">{rows.map(([k, v], i) => <div key={i}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

// Video clip made from the property views (slow pan + zoom). Real videos from IMG.videos / admin play instead when present.
function AutoClip({ p, title, onClose, onExpand }) {
  const { lang } = useLang();
  const slides = propImages(p);
  const n = slides.length;
  const [k, setK] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || n < 2) return undefined;
    const id = setTimeout(() => setK((v) => (v + 1) % n), 2600);
    return () => clearTimeout(id);
  }, [k, paused, n]);
  const label = slideLabel(slides[k], k, lang);
  const eat = (fn) => (e) => { e.preventDefault(); e.stopPropagation(); fn(); };
  return (
    <div className={"aclip" + (paused ? " paused" : "") + (onExpand ? " expandable" : "")} onClick={onExpand} role="group" aria-label={L3(lang, "Video preview", "वीडियो झलक", "ویڈیو جھلک")}>
      <div className="aclip-bar" key={"b" + k}><i /></div>
      <div className={"aclip-s" + (k % 2 ? " alt" : "")} key={"s" + k}><SafeImg src={slides[k]} category={p.category} alt={title + " – " + label} width={800} height={600} eager /></div>
      <span className="aclip-cap">{"▶ " + (k + 1) + "/" + n + " · " + label}</span>
      <div className="aclip-ctl">
        <button type="button" aria-label={paused ? "Play" : "Pause"} onClick={eat(() => setPaused((v) => !v))}>{paused ? "▶" : "❚❚"}</button>
        {onExpand && <button type="button" aria-label="Full screen" onClick={eat(onExpand)}>⛶</button>}
        {onClose && <button type="button" aria-label="Close video" onClick={eat(onClose)}>✕</button>}
      </div>
    </div>
  );
}

// ---------- FULL-SCREEN VIEWER: every property photo and video opens here (tap anywhere on a photo or video) ----------
function openViewer(detail) { window.dispatchEvent(new CustomEvent("pm-viewer", { detail })); }

function MediaViewerHost() {
  const { lang } = useLang();
  const [v, setV] = useState(null);
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(false);
  const ref = useRef(null);
  const n = v && v.images ? v.images.length : 0;
  const close = useCallback(() => { try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); } catch (e) { /* closing anyway */ } setV(null); setZoom(false); }, []);
  const go = useCallback((d) => { setZoom(false); setI((x) => (n ? (x + d + n) % n : 0)); }, [n]);
  const sw = useSwipe(() => { if (!zoom) go(1); }, () => { if (!zoom) go(-1); });
  useEffect(() => {
    const on = (e) => { setV(e.detail || null); setI((e.detail && e.detail.index) || 0); setZoom(false); };
    window.addEventListener("pm-viewer", on);
    return () => window.removeEventListener("pm-viewer", on);
  }, []);
  useFocusTrap(!!v, ref, close);
  useEffect(() => {
    if (!v) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    try { const el = ref.current; if (el && el.requestFullscreen) { const r = el.requestFullscreen(); if (r && r.catch) r.catch(() => {}); } } catch (e) { /* the overlay already covers the screen */ }
    const onFs = () => { if (!document.fullscreenElement) setV(null); };
    const onKey = (e) => { if (e.key === "ArrowRight") go(isRtl() ? -1 : 1); else if (e.key === "ArrowLeft") go(isRtl() ? 1 : -1); };
    document.addEventListener("fullscreenchange", onFs);
    document.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prevOverflow; document.removeEventListener("fullscreenchange", onFs); document.removeEventListener("keydown", onKey); };
  }, [v, go]);
  if (!v) return null;
  const cat = CATEGORIES.some((c) => c.slug === v.category) ? v.category : "farmland";
  const title = v.title || v.alt || "";
  let body = null;
  if (v.clip && v.p) body = <div className="mv-clip"><AutoClip p={v.p} title={title} /></div>;
  else if (v.video) {
    body = ytId(v.video)
      ? <iframe className="mv-video" title={title} src={"https://www.youtube-nocookie.com/embed/" + ytId(v.video) + "?autoplay=1&rel=0"} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
      : <video className="mv-video" controls autoPlay playsInline src={v.video} />;
  } else if (n) {
    const src = v.images[i];
    const sv = sceneKey(src);
    const url = sv !== null || !src ? sceneUrl(cat, sv === null ? 0 : sv) : resizeUrl(src, 1600);
    body = (
      <div className={"mv-stage" + (zoom ? " zoom" : "")} onTouchStart={zoom ? undefined : sw.onTouchStart} onTouchEnd={zoom ? undefined : sw.onTouchEnd}>
        <img key={i} className="mv-img" src={url} alt={(v.alt || "") + " " + slideLabel(src, i, lang)} referrerPolicy="no-referrer" draggable={false} onClick={() => setZoom((z) => !z)} onError={(e) => { const d = sceneDataUrl(cat, sv === null ? 0 : sv); if (e.currentTarget.src !== d) e.currentTarget.src = d; }} />
      </div>
    );
  }
  return (
    <div className="mv" ref={ref} role="dialog" aria-modal="true" aria-label={title || "Media viewer"}>
      <div className="mv-top">
        <span className="mv-count">{n > 1 && !v.video && !v.clip ? (i + 1) + " / " + n : ""}</span>
        <span className="mv-title">{title}</span>
        <button type="button" className="mv-x" aria-label="Close" onClick={close}>✕</button>
      </div>
      {body}
      {n > 1 && !v.video && !v.clip && <button type="button" className="mv-arr l" aria-label="Previous" onClick={() => go(-1)}>‹</button>}
      {n > 1 && !v.video && !v.clip && <button type="button" className="mv-arr r" aria-label="Next" onClick={() => go(1)}>›</button>}
      {n > 0 && !v.video && !v.clip && <div className="mv-hint">{zoom ? L3(lang, "Tap to zoom out", "छोटा करने के लिए टैप करें", "چھوٹا کرنے کے لیے ٹیپ کریں") : L3(lang, "Tap photo to zoom", "बड़ा करने के लिए फ़ोटो टैप करें", "بڑا کرنے کے لیے تصویر ٹیپ کریں")}</div>}
    </div>
  );
}

function CardMedia({ p, title }) {
  const { lang, t } = useLang();
  const imgs = propImages(p), vids = propVideos(p);
  const n = imgs.length;
  const [gi, setGi] = useState(0);
  const go = useCallback((d) => setGi((v) => (v + d + n) % n), [n]);
  const sw = useSwipe(() => go(1), () => go(-1));
  const rtl = typeof document !== "undefined" && isRtl();
  const eat = (fn) => (e) => { e.preventDefault(); e.stopPropagation(); fn(); };
  const vu = vids[0] || "";
  const openPhoto = () => openViewer({ images: imgs, index: gi, alt: title, title, category: p.category });
  const playVideo = () => { if (!ytId(vu) && !isDirectVideo(vu)) { window.open(vu, "_blank", "noopener,noreferrer"); return; } openViewer({ video: vu, title }); };
  return (
    <div className="im pc-media" onTouchStart={sw.onTouchStart} onTouchEnd={sw.onTouchEnd}>
      <div className="pc-link" role="button" tabIndex={0} aria-label={title + " – " + L3(lang, "open full screen", "फ़ुल स्क्रीन में खोलें", "فل اسکرین میں کھولیں")} onClick={openPhoto} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openPhoto(); } }} style={{ cursor: "zoom-in" }}>
        <div className="pc-track" style={{ transform: "translateX(" + (rtl ? gi : -gi) * 100 + "%)" }}>
          {imgs.map((src, k) => <div className="pc-slide" key={k}>{Math.abs(k - gi) <= 1 ? <SafeImg src={src} category={p.category} alt={title + " – " + slideLabel(src, k, lang)} width={640} height={480} /> : null}</div>)}
        </div>
      </div>
      <span className="tag" style={{ top: 10, insetInlineStart: 10 }}>{t("showcaseTag")}</span>
      {IMG_ILLUSTRATIVE && <span className="tag" style={{ top: 36, insetInlineStart: 10 }}>{t("illustrative")}</span>}
      {n > 1 && <button type="button" className="pc-arr l" aria-label={t("prev")} onClick={eat(() => go(-1))}>‹</button>}
      {n > 1 && <button type="button" className="pc-arr r" aria-label={t("next")} onClick={eat(() => go(1))}>›</button>}
      <button type="button" className="pc-vbtn" onClick={eat(vids.length ? playVideo : () => openViewer({ clip: true, p, title }))}>{"▶ " + (vids.length ? L3(lang, "Watch video", "वीडियो देखें", "ویڈیو دیکھیں") : L3(lang, "Video tour", "वीडियो टूर", "ویڈیو ٹور"))}</button>
      <span className="pc-count">{"📷 " + (gi + 1) + "/" + n}</span>
    </div>
  );
}

function PropertyCardInner({ p, saved, onToggleSave }) {
  const { lang, t } = useLang();
  const title = pick(p.title, lang);
  const sp = useMemo(() => propSpecs(p, lang, getDb().settings), [p, lang]);
  return (
    <article className="pcard">
      <CardMedia p={p} title={title} />
      <button type="button" className="heart" aria-label={t("save")} aria-pressed={!!saved} onClick={() => onToggleSave && onToggleSave(p.id)}><Icon name="heart" size={18} /></button>
      <div className="pbody">
        <div className="price">{fmtINR(p.price)}{priceSuffix(p) ? t("perMonth") : ""}</div>
        <A className="ptitle-a" href={"#/property/" + p.id}><div className="ptitle">{title}</div></A>
        <div className="loc"><Icon name="pin" size={14} />{p.locality}, {p.block}</div>
        {sp.hl.length > 0 && <div className="pc-chips">{sp.hl.slice(0, 5).map((h, i) => <span key={i}>{h}</span>)}</div>}
        {sp.desc ? <p className="pc-desc">{sp.desc}</p> : null}
        {sp.quick.length > 0 && <div className="pc-quick">{sp.quick.map(([k, v], i) => <div key={i}><small>{k}</small><b>{v}</b></div>)}</div>}
        <A className="pc-more" href={"#/property/" + p.id}>{L3(lang, "Full details", "पूरा विवरण", "مکمل تفصیل")} ›</A>
        <PropActions p={p} />
        <div className="pc-foot">
          <A className="maplink" href={mapLink(p)} target="_blank" rel="noopener noreferrer" aria-label={"Map: " + title}>{"📍 " + (hasExactMap(p) ? "Exact location" : "View on map") + " ›"}</A>
          <span className="mini">{catName(p.category, lang)}</span>
          {p.verified && <span className="mini v"><Icon name="shield" size={12} />{t("verified")}</span>}
        </div>
      </div>
    </article>
  );
}

// WhatsApp + Book a Meeting, on the card itself (not a bar across the page)
function PropActions({ p, children }) {
  const { lang, t } = useLang();
  const st = getDb().settings;
  const ppk = UNITS.includes(p.unit) ? pricePerKatha(p.price, p.area, p.unit, st.sqftPerKatha) : null;
  const msg = waText("property", { p, link: "https://" + WEB + "/#/property/" + p.id, ppk }, lang);
  return (
    <div className="pc-act">
      <A className="btn btn-wa" href={waLink(st.whatsapp, msg)} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={18} />{tr("WhatsApp")}</A>
      <button type="button" className="btn btn-primary" onClick={() => openMeeting("buy")}>{t("bookMeeting")}</button>
      <button type="button" className="btn btn-req" onClick={() => openEnquiry(p)}>{"✉ " + tr("Send Request")}</button>
      {children}
    </div>
  );
}

// Detail page: one card with every fact
function PropDetailsCard({ p, settings, head, foot }) {
  const { lang } = useLang();
  const sp = useMemo(() => propSpecs(p, lang, settings), [p, lang, settings]);
  return (
    <div className="card pdet">
      {head}
      <h3 className="ct pdhead">{L3(lang, "Full property details", "प्रॉपर्टी का पूरा विवरण", "پراپرٹی کی مکمل تفصیل")}</h3>
      {sp.hl.length > 0 && <div className="pc-chips lg">{sp.hl.map((h, i) => <span key={i}>{h}</span>)}</div>}
      <SpecList rows={sp.rows} />
      {sp.near.length > 0 && <><h4 className="pdh">{L3(lang, "Nearby", "आस-पास", "آس پاس")}</h4><ul className="pdl">{sp.near.map((x, i) => <li key={i}>{x}</li>)}</ul></>}
      <h4 className="pdh">{L3(lang, "Documents to check before you pay", "पैसे देने से पहले ये काग़ज़ जाँचें", "ادائیگی سے پہلے یہ کاغذات جانچیں")}</h4>
      <ul className="pdl ck">{sp.docs.map((x, i) => <li key={i}>{x}</li>)}</ul>
      {foot}
      <p className="pdnote">{L3(lang, "Showcase listing: figures are for illustration. Local units vary; confirm with the amin or registry office.", "नमूना लिस्टिंग: आँकड़े उदाहरण के लिए हैं। स्थानीय इकाइयाँ अलग होती हैं; अमीन या रजिस्ट्री कार्यालय से पुष्टि करें।", "نمونہ لسٹنگ: اعداد مثال کے لیے ہیں۔ مقامی اکائیاں مختلف ہوتی ہیں؛ امین یا رجسٹری دفتر سے تصدیق کریں۔")}</p>
    </div>
  );
}

const PropertyCard = React.memo(PropertyCardInner);

export { AutoClip, CardMedia, MediaViewerHost, PropActions, PropDetailsCard, PropertyCard, PropertyCardInner, SpecList, openViewer };
