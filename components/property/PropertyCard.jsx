"use client";
import { isSample } from "@/lib/app/sample";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { pick, useLang } from "@/components/core/lang";
import { hasExactMap, mapLink, propImages, propVideos } from "@/components/property/PropertyMedia";
import { parseVideo } from "@/lib/app/video";
import { sceneDataUrl, sceneKey, sceneUrl, slideLabel } from "@/components/core/scenes";
import { L3, propSpecs } from "@/lib/app/content";
import { Icon, SafeImg, WhatsAppIcon, resizeUrl } from "@/components/core/media";
import { useFocusTrap, useSwipe } from "@/components/core/hooks";
import { CATEGORIES, IMG_ILLUSTRATIVE, UNITS, WEB, catName, fmtINR, pricePerKatha, waLink } from "@/lib/app/constants";
import { getDb } from "@/lib/app/store";
import { priceSuffix } from "@/lib/app/seed";
import { waText } from "@/components/layout/Misc";
import { isRtl, tr } from "@/lib/i18n";
import { openMeeting } from "@/components/core/Logo";
import { openEnquiry } from "@/components/forms/Enquiry";
import { A } from "@/components/core/A";



// ---------- PROPERTY CARD (Showcase + Buy): photo carousel, video clip and bold full details ----------
function SpecList({ rows }) {
  return <dl className="specs">{rows.map(([k, v], i) => <div key={i} className={String(v).length > 34 ? "wide" : undefined}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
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
const rectOf = (el) => { try { const r = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null; return r && r.width ? { left: r.left, top: r.top, width: r.width, height: r.height } : null; } catch (e) { return null; } };
const viewUrl = (src, cat, w) => { const sv = sceneKey(src); return sv !== null || !src ? sceneUrl(cat, sv === null ? 0 : sv) : resizeUrl(src, w); };
const zclamp = (v, a, b) => Math.min(b, Math.max(a, v));

// One photo with pinch / wheel / double-tap zoom, drag to pan, swipe to change photo, swipe down to close.
function ZoomStage({ url, cat, sv, alt, from, dir, canNav, rtl, apiRef, onNav, onClose, onDim, onZoom }) {
  const box = useRef(null), flip = useRef(null), img = useRef(null);
  const [tf, setTf] = useState({ s: 1, x: 0, y: 0, a: false });
  const [off, setOff] = useState({ x: 0, y: 0, a: false });
  const [ready, setReady] = useState(false);
  const cur = useRef(tf); cur.current = tf;
  const pts = useRef(new Map()), g = useRef({}), tap = useRef({ t: 0, x: 0, y: 0 }), flipped = useRef(false);
  const rel = (cx, cy) => { const r = box.current.getBoundingClientRect(); return { x: cx - r.left - r.width / 2, y: cy - r.top - r.height / 2 }; };
  // size of the picture as drawn (object-fit: contain), not of its box
  const shown = () => {
    const im = img.current, r = box.current.getBoundingClientRect();
    if (!im) return { w: r.width, h: r.height };
    const bw = im.offsetWidth || r.width, bh = im.offsetHeight || r.height, nw = im.naturalWidth || bw, nh = im.naturalHeight || bh, f = Math.min(bw / nw, bh / nh);
    return { w: nw * f, h: nh * f };
  };
  const bound = (s, x, y) => {
    const r = box.current.getBoundingClientRect(), d = shown();
    const mx = Math.max(0, (d.w * s - r.width) / 2), my = Math.max(0, (d.h * s - r.height) / 2);
    return { x: zclamp(x, -mx, mx), y: zclamp(y, -my, my) };
  };
  const zoomAt = (ns, px, py, a) => {
    const c = cur.current, s2 = zclamp(ns, 1, 6);
    if (s2 <= 1.001) { setTf({ s: 1, x: 0, y: 0, a }); return; }
    const qx = (px - c.x) / c.s, qy = (py - c.y) / c.s;
    const b = bound(s2, px - qx * s2, py - qy * s2);
    setTf({ s: s2, x: b.x, y: b.y, a });
  };
  useEffect(() => { if (onZoom) onZoom(tf.s); }, [tf.s]); // eslint-disable-line react-hooks/exhaustive-deps
  apiRef.current = { zoomBy: (f) => zoomAt(cur.current.s * f, 0, 0, true), reset: () => setTf({ s: 1, x: 0, y: 0, a: true }), scale: tf.s };
  useEffect(() => {
    const el = box.current; if (!el) return undefined;
    const wheel = (e) => { e.preventDefault(); const p = rel(e.clientX, e.clientY); zoomAt(cur.current.s * Math.exp(-e.deltaY * (e.ctrlKey ? 0.012 : 0.002)), p.x, p.y, false); };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // draw the picture as large as fits (contain) whatever its intrinsic size; works for photos and the illustrated scenes alike
  const fit = () => {
    const im = img.current, fl = flip.current; if (!im || !fl) return;
    const a = fl.getBoundingClientRect(), nw = im.naturalWidth || 800, nh = im.naturalHeight || 600, f = Math.min(a.width / nw, a.height / nh);
    if (a.width && a.height) { im.style.width = Math.round(nw * f) + "px"; im.style.height = Math.round(nh * f) + "px"; }
    setReady(true);
  };
  useEffect(() => { const on = () => fit(); window.addEventListener("resize", on); return () => window.removeEventListener("resize", on); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const doFlip = () => {
    fit();
    if (flipped.current) return; flipped.current = true;
    const el = flip.current, im = img.current; if (!el || !im || !from) return;
    const r = im.getBoundingClientRect(), d = shown(); if (!r.width || !r.height) { el.style.opacity = "1"; return; }
    const s = zclamp(Math.max(from.width / d.w, from.height / d.h), 0.2, 1);
    const dx = from.left + from.width / 2 - (r.left + r.width / 2), dy = from.top + from.height / 2 - (r.top + r.height / 2);
    el.style.transition = "none"; el.style.opacity = "0.4"; el.style.transform = "translate3d(" + dx + "px," + dy + "px,0) scale(" + s + ")";
    void el.getBoundingClientRect();
    el.style.transition = "transform .46s cubic-bezier(.2,.85,.25,1), opacity .3s ease"; el.style.opacity = "1"; el.style.transform = "translate3d(0,0,0) scale(1)";
    setTimeout(() => { el.style.transition = ""; el.style.transform = ""; }, 520);
  };
  const down = (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) { /* older browsers */ }
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const c = cur.current;
    if (pts.current.size === 2) {
      const [a, b] = [...pts.current.values()];
      g.current = { pinch: true, d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, s0: c.s, x0: c.x, y0: c.y, m0: rel((a.x + b.x) / 2, (a.y + b.y) / 2) };
      setOff({ x: 0, y: 0, a: true }); onDim(0);
    } else g.current = { sx: e.clientX, sy: e.clientY, t: Date.now(), ox: c.x, oy: c.y, moved: false, axis: "" };
  };
  const move = (e) => {
    if (!pts.current.has(e.pointerId)) return;
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const k = g.current;
    if (k.pinch && pts.current.size >= 2) {
      const [a, b] = [...pts.current.values()];
      const ns = zclamp(k.s0 * (Math.hypot(a.x - b.x, a.y - b.y) / k.d0), 0.85, 6), m = rel((a.x + b.x) / 2, (a.y + b.y) / 2);
      const qx = (k.m0.x - k.x0) / k.s0, qy = (k.m0.y - k.y0) / k.s0;
      const b2 = bound(Math.max(ns, 1), m.x - qx * ns, m.y - qy * ns);
      setTf({ s: ns, x: ns < 1 ? 0 : b2.x, y: ns < 1 ? 0 : b2.y, a: false });
      return;
    }
    if (k.sx === undefined) return;
    const dx = e.clientX - k.sx, dy = e.clientY - k.sy;
    if (!k.moved && Math.abs(dx) + Math.abs(dy) > 7) { k.moved = true; k.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y"; }
    if (!k.moved) return;
    const c = cur.current;
    if (c.s > 1.001) { const b = bound(c.s, k.ox + dx, k.oy + dy); setTf({ s: c.s, x: b.x, y: b.y, a: false }); return; }
    if (k.axis === "x") setOff({ x: canNav ? dx : dx * 0.25, y: 0, a: false });
    else { setOff({ x: dx * 0.3, y: dy, a: false }); onDim(zclamp(Math.abs(dy) / 320, 0, 1)); }
  };
  const up = (e) => {
    if (!pts.current.has(e.pointerId)) return;
    const was = pts.current.size; pts.current.delete(e.pointerId);
    const k = g.current, c = cur.current;
    if (k.pinch) {
      if (pts.current.size < 2) {
        if (c.s < 1.02) setTf({ s: 1, x: 0, y: 0, a: true });
        const rest = [...pts.current.values()][0];
        g.current = rest ? { sx: rest.x, sy: rest.y, t: Date.now(), ox: cur.current.x, oy: cur.current.y, moved: true, axis: "p" } : {};
      }
      return;
    }
    if (was !== 1 || k.sx === undefined) return;
    const dx = e.clientX - k.sx, dy = e.clientY - k.sy, dt = Math.max(1, Date.now() - k.t);
    if (!k.moved) {
      const now = Date.now(), t = tap.current;
      if (now - t.t < 320 && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 30) {
        tap.current = { t: 0, x: 0, y: 0 };
        const p = rel(e.clientX, e.clientY);
        if (c.s > 1.05) setTf({ s: 1, x: 0, y: 0, a: true }); else zoomAt(2.6, p.x, p.y, true);
      } else tap.current = { t: now, x: e.clientX, y: e.clientY };
      return;
    }
    if (c.s > 1.001 || k.axis === "p") return;
    const fast = Math.abs(dx) / dt > 0.5;
    if (k.axis === "x" && canNav && (Math.abs(dx) > 70 || (fast && Math.abs(dx) > 28))) { onNav(((dx < 0) !== rtl) ? 1 : -1); return; }
    if (k.axis === "y" && (dy > 120 || (dy > 50 && Math.abs(dy) / dt > 0.55))) { onClose(); return; }
    setOff({ x: 0, y: 0, a: true }); onDim(0);
  };
  const tr = (o) => "translate3d(" + o.x + "px," + o.y + "px,0)";
  return (
    <div className={"zv" + (tf.s > 1.001 ? " zoomed" : "")} ref={box} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div className="zv-off" style={{ transform: tr(off), transition: off.a ? "transform .3s cubic-bezier(.2,.85,.25,1)" : "none" }}>
        <div className={"zv-flip " + (from ? "pre" : dir > 0 ? "in-r" : dir < 0 ? "in-l" : "in-z")} ref={flip}>
          <img ref={img} className="zv-img" src={url} alt={alt} referrerPolicy="no-referrer" draggable={false}
            style={{ visibility: ready ? "visible" : "hidden", transform: tr(tf) + " scale(" + tf.s + ")", transition: tf.a ? "transform .3s cubic-bezier(.2,.85,.25,1)" : "none" }}
            onLoad={doFlip} onError={(e) => { const d = sceneDataUrl(cat, sv === null ? 0 : sv); if (e.currentTarget.src !== d) e.currentTarget.src = d; else doFlip(); }} />
        </div>
      </div>
    </div>
  );
}
function MediaViewerHost() {
  const { lang } = useLang();
  const [v, setV] = useState(null);
  const [i, setI] = useState(0);
  const [out, setOut] = useState(false);
  const [dim, setDim] = useState(0);
  const [zs, setZs] = useState(1);
  const [hint, setHint] = useState(true);
  const ref = useRef(null), dirRef = useRef(0), navd = useRef(false), api = useRef({}), thumbs = useRef(null);
  const items = v ? (v.media || (v.images || []).map((src) => ({ t: "img", src }))) : [];
  const n = items.length;
  const rtl = typeof document !== "undefined" && isRtl();
  const close = useCallback(() => { setOut(true); setTimeout(() => { setV(null); setOut(false); setDim(0); }, 220); }, []);
  const go = useCallback((d) => { dirRef.current = d; navd.current = true; setZs(1); setDim(0); setI((x) => (n ? (x + d + n) % n : 0)); }, [n]);
  const goTo = (k) => { if (k === i) return; dirRef.current = k > i ? 1 : -1; navd.current = true; setZs(1); setI(k); };
  useEffect(() => {
    const on = (e) => { dirRef.current = 0; navd.current = false; setOut(false); setDim(0); setZs(1); setHint(true); setV(e.detail || null); setI((e.detail && e.detail.index) || 0); };
    window.addEventListener("pm-viewer", on);
    return () => window.removeEventListener("pm-viewer", on);
  }, []);
  useFocusTrap(!!v, ref, close);
  useEffect(() => {
    if (!v) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "ArrowRight") go(rtl ? -1 : 1); else if (e.key === "ArrowLeft") go(rtl ? 1 : -1);
      else if (e.key === "+" || e.key === "=") api.current.zoomBy && api.current.zoomBy(1.5);
      else if (e.key === "-" || e.key === "_") api.current.zoomBy && api.current.zoomBy(1 / 1.5);
      else if (e.key === "0") api.current.reset && api.current.reset();
    };
    document.addEventListener("keydown", onKey);
    const h = setTimeout(() => setHint(false), 3800);
    return () => { document.body.style.overflow = prevOverflow; document.removeEventListener("keydown", onKey); clearTimeout(h); };
  }, [v, go, rtl]);
  const cat = v && CATEGORIES.some((c) => c.slug === v.category) ? v.category : "farmland";
  useEffect(() => {
    if (!v || !n) return;
    [i + 1, i - 1].forEach((k) => { const it = items[(k + n) % n]; if (!it || it.t !== "img") return; try { const im = new Image(); im.src = viewUrl(it.src, cat, 1600); } catch (e) { /* preload is optional */ } });
    const el = thumbs.current && thumbs.current.children[i];
    if (el && el.scrollIntoView) { try { el.scrollIntoView({ block: "nearest", inline: "center", behavior: navd.current ? "smooth" : "auto" }); } catch (e) { /* ignore */ } }
  }, [v, i, n, cat]);
  if (!v) return null;
  const title = v.title || v.alt || "";
  const cur = items[i] || null;
  const isVid = !!cur && cur.t === "vid";
  const gallery = n > 0 && !v.video && !v.clip;
  const photos = gallery && !isVid;
  let body = null;
  if (v.clip && v.p) body = <div className="mv-clip"><AutoClip p={v.p} title={title} /></div>;
  else if (v.video) body = <VidStage info={parseVideo(v.video)} title={title} />;
  else if (cur && isVid) body = <VidStage key={"v" + i} info={cur.info} title={title + " – video"} />;
  else if (cur) {
    const src = cur.src, sv = sceneKey(src);
    body = <ZoomStage key={i} url={viewUrl(src, cat, 1600)} cat={cat} sv={sv} alt={(v.alt || "") + " " + slideLabel(src, i, lang)} from={!navd.current ? v.from : null} dir={dirRef.current} canNav={n > 1} rtl={rtl} apiRef={api} onNav={go} onClose={close} onDim={setDim} onZoom={setZs} />;
  }
  const zl = L3(lang, "Zoom in", "बड़ा करें", "بڑا کریں"), zo = L3(lang, "Zoom out", "छोटा करें", "چھوٹا کریں");
  return (
    <div className={"mv" + (out ? " out" : "")} ref={ref} role="dialog" aria-modal="true" aria-label={title || "Media viewer"} style={{ "--bgo": (0.96 * (1 - dim * 0.85)).toFixed(3) }}>
      <div className={"mv-top" + (dim > 0.05 ? " faded" : "")}>
        <span className="mv-count">{n > 1 && gallery ? (i + 1) + " / " + n : ""}</span>
        <span className="mv-title">{title}</span>
        {photos && <button type="button" className="mv-tb" aria-label={zo} onClick={() => api.current.zoomBy && api.current.zoomBy(1 / 1.6)} disabled={zs <= 1.001}>−</button>}
        {photos && <button type="button" className="mv-tb" aria-label={zl} onClick={() => api.current.zoomBy && api.current.zoomBy(1.6)} disabled={zs >= 5.99}>+</button>}
        <button type="button" className="mv-x" aria-label="Close" onClick={close}>✕</button>
      </div>
      {body}
      {n > 1 && gallery && zs <= 1.001 && <button type="button" className="mv-arr l" aria-label="Previous" onClick={() => go(rtl ? 1 : -1)}>{rtl ? "›" : "‹"}</button>}
      {n > 1 && gallery && zs <= 1.001 && <button type="button" className="mv-arr r" aria-label="Next" onClick={() => go(rtl ? -1 : 1)}>{rtl ? "‹" : "›"}</button>}
      {photos && hint && zs <= 1.001 && <div className="mv-hint">{L3(lang, "Double-tap or pinch to zoom · drag to move · swipe down to close", "ज़ूम के लिए डबल-टैप या पिंच करें · खिसकाएँ · बंद करने के लिए नीचे स्वाइप करें", "زوم کے لیے ڈبل ٹیپ یا پنچ کریں · کھسکائیں · بند کرنے کے لیے نیچے سوائپ کریں")}</div>}
      {n > 1 && gallery && <div className={"mv-thumbs" + (zs > 1.001 ? " hide" : "")} ref={thumbs}>{items.map((it, k) => it.t === "vid"
        ? <button type="button" key={k} className={"vt" + (k === i ? " on" : "")} aria-label={"Video " + (k + 1)} onClick={() => goTo(k)}><VidThumb info={it.info} /></button>
        : <button type="button" key={k} className={k === i ? "on" : ""} aria-label={"Photo " + (k + 1)} onClick={() => goTo(k)}><img src={viewUrl(it.src, cat, 160)} alt="" loading="lazy" draggable={false} referrerPolicy="no-referrer" onError={(e) => { const d = sceneDataUrl(cat, sceneKey(it.src) === null ? 0 : sceneKey(it.src)); if (e.currentTarget.src !== d) e.currentTarget.src = d; }} /></button>)}</div>}
    </div>
  );
}
// ---------- VIDEO PLAYER: a link from any social site plays inside the card / viewer, in its own shape (wide like YouTube, or tall for reels / shorts) ----------
function VidPlayer({ info, title }) {
  if (info.direct) return <video className="vp-el" controls autoPlay playsInline src={info.url} />;
  if (info.embed) return <iframe className="vp-el" title={title} src={info.embed} allow="autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />;
  return <div className="vp-open"><A className="btn btn-primary" href={info.url} target="_blank" rel="noopener noreferrer">{"▶ " + tr("Open video") + " ↗"}</A></div>;
}

function VidPoster({ info }) {
  const [src, setSrc] = useState(info.thumb);
  useEffect(() => { setSrc(info.thumb); }, [info.thumb]);
  const bad = () => { if (src && src === info.thumb && info.thumb2) setSrc(info.thumb2); else setSrc(""); };
  return (
    <div className={"vp-poster " + info.kind}>
      {src ? <img src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" draggable={false} onError={bad} /> : <i className="vp-name">{info.label}</i>}
      <b className="vp-play" aria-hidden="true"><i /></b>
    </div>
  );
}

function VidThumb({ info }) {
  return <span className={"vt-in " + info.kind}>{info.thumb2 ? <img src={info.thumb2} alt="" loading="lazy" draggable={false} referrerPolicy="no-referrer" /> : <i>{info.label}</i>}<b className="vt-b" aria-hidden="true">▶</b></span>;
}

function VidStage({ info, title }) {
  return (
    <div className="mv-vs">
      <div className={"mv-vframe" + (info.vertical ? " vert" : "")} style={{ "--vr": info.ratio }}><VidPlayer info={info} title={title} /></div>
    </div>
  );
}

function CardMedia({ p, title, price }) {
  const { lang, t } = useLang();
  const imgs = propImages(p), vids = propVideos(p);
  const items = imgs.map((src) => ({ t: "img", src })).concat(vids.map((url) => ({ t: "vid", url, info: parseVideo(url) })));
  const n = items.length;
  const [gi, setGi] = useState(0);
  const [play, setPlay] = useState(false);
  const go = useCallback((d) => { setPlay(false); setGi((v) => (v + d + n) % n); }, [n]);
  const sw = useSwipe(() => go(1), () => go(-1));
  const rtl = typeof document !== "undefined" && isRtl();
  const eat = (fn) => (e) => { e.preventDefault(); e.stopPropagation(); fn(); };
  const cur = items[gi] || items[0];
  const isVid = cur.t === "vid";
  const openAt = (e) => openViewer({ media: items, index: gi, alt: title, title, category: p.category, p, from: !isVid ? rectOf(e && e.currentTarget) : null });
  const tap = (e) => {
    if (!isVid) { openAt(e); return; }
    if (cur.info.embed || cur.info.direct) setPlay(true); else window.open(cur.url, "_blank", "noopener,noreferrer");
  };
  const vlabel = vids.length ? "▶ " + vids.length + " " + L3(lang, vids.length > 1 ? "Videos" : "Video", "वीडियो", "ویڈیو") : "▶ " + L3(lang, "Video tour", "वीडियो टूर", "ویڈیو ٹور");
  const live = play && isVid;
  return (
    <div className={"im pc-media" + (live ? " vplay" + (cur.info.vertical ? " vert" : "") : "")} style={live ? { "--vr": cur.info.ratio } : undefined} onTouchStart={sw.onTouchStart} onTouchEnd={sw.onTouchEnd}>
      {live ? (
        <div className="pc-vwrap">
          <VidPlayer info={cur.info} title={title + " – video"} />
          <div className="pc-vctl">
            <button type="button" aria-label="Full screen" onClick={eat(() => { setPlay(false); openAt(); })}>⛶</button>
            <button type="button" aria-label="Close video" onClick={eat(() => setPlay(false))}>✕</button>
          </div>
        </div>
      ) : (
        <>
          <div className="pc-link" role="button" tabIndex={0} aria-label={title + " – " + (isVid ? L3(lang, "play video", "वीडियो चलाएँ", "ویڈیو چلائیں") : L3(lang, "open full screen", "फ़ुल स्क्रीन में खोलें", "فل اسکرین میں کھولیں"))} onClick={tap} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(e); } }} style={{ cursor: isVid ? "pointer" : "zoom-in" }}>
            <div className="pc-track" style={{ transform: "translateX(" + (rtl ? gi : -gi) * 100 + "%)" }}>
              {items.map((it, k) => <div className="pc-slide" key={k}>{Math.abs(k - gi) <= 1 ? (it.t === "img" ? <SafeImg src={it.src} category={p.category} alt={title + " – " + slideLabel(it.src, k, lang)} width={720} height={720} eager={k === 0} /> : <VidPoster info={it.info} />) : null}</div>)}
            </div>
          </div>
          <i className="pc-shade" aria-hidden="true" />
          {isSample(p) && <span className="tag" style={{ top: 10, insetInlineStart: 10 }}>{t("showcaseTag")}</span>}
          {IMG_ILLUSTRATIVE && <span className="tag" style={{ top: 34, insetInlineStart: 10 }}>{t("illustrative")}</span>}
          {n > 1 && <button type="button" className="pc-arr l" aria-label={t("prev")} onClick={eat(() => go(-1))}>‹</button>}
          {n > 1 && <button type="button" className="pc-arr r" aria-label={t("next")} onClick={eat(() => go(1))}>›</button>}
          <div className="pc-price">{price}</div>
          <div className="pc-chipr">
            <button type="button" className="pc-vbtn" onClick={eat(vids.length ? () => setGi(imgs.length) : () => openViewer({ clip: true, p, title }))}>{vlabel}</button>
            <span className="pc-count">{(gi + 1) + "/" + n}</span>
          </div>
        </>
      )}
    </div>
  );
}

function PropertyCardInner({ p, saved, onToggleSave, collapsible }) {
  const { lang, t } = useLang();
  const [open, setOpen] = useState(false);
  const full = !collapsible || open;
  const title = pick(p.title, lang);
  const sp = useMemo(() => propSpecs(p, lang, getDb().settings), [p, lang]);
  return (
    <article className="pcard">
      <CardMedia p={p} title={title} price={fmtINR(p.price) + (priceSuffix(p) ? t("perMonth") : "")} />
      <button type="button" className="heart" aria-label={t("save")} aria-pressed={!!saved} onClick={() => onToggleSave && onToggleSave(p.id)}><Icon name="heart" size={17} /></button>
      <div className="pbody">
        <A className="ptitle-a" href={"#/property/" + p.id}><div className="ptitle">{title}</div></A>
        <div className="loc"><Icon name="pin" size={13} />{p.locality}, {p.block}{p.verified && <span className="pc-ver"><Icon name="shield" size={11} />{t("verified")}</span>}</div>
        {sp.quick.length > 0 && <div className="pc-quick">{sp.quick.slice(0, 4).map(([k, v], i) => <div key={i}><small>{k}</small><b>{v}</b></div>)}</div>}
        {full && sp.hl.length > 0 && <div className="pc-chips">{sp.hl.slice(0, 3).map((h, i) => <span key={i}>{h}</span>)}</div>}
        {full && sp.desc ? <p className="pc-desc">{sp.desc}</p> : null}
        {collapsible && <button type="button" className="pc-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>{open ? L3(lang, "Less", "कम देखें", "کم") + " ▴" : L3(lang, "More", "और देखें", "مزید") + " ▾"}</button>}
        {full && <>
        <A className="pc-more" href={"#/property/" + p.id}>{L3(lang, "Full details", "पूरा विवरण", "مکمل تفصیل")} ›</A>
        <PropActions p={p} />
        <div className="pc-foot">
          <A className="maplink" href={mapLink(p)} target="_blank" rel="noopener noreferrer" aria-label={"Map: " + title}>{"📍 " + (hasExactMap(p) ? "Exact location" : "View on map") + " ›"}</A>
          <span className="mini">{catName(p.category, lang)}</span>
        </div>
        </>}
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
      <button type="button" className="btn btn-req" onClick={() => openEnquiry(p)}><Icon name="mail" size={18} />{tr("Send Request")}</button>
      {children}
    </div>
  );
}

// Detail page: one card with every fact
function PropDetailsCard({ p, settings, head, foot }) {
  const { lang } = useLang();
  const sp = useMemo(() => propSpecs(p, lang, settings), [p, lang, settings]);
  // the first row repeats the big price above, so it is left out; the 8 most useful facts show, the rest sit under "More details"
  const dropFirst = sp.rows[0] && String(sp.rows[0][1]).replace(/\s/g, "").startsWith(fmtINR(p.price).replace(/\s/g, ""));
  const rows = dropFirst ? sp.rows.slice(1) : sp.rows, main = rows.slice(0, 8), more = rows.slice(8);
  return (
    <div className="card pdet">
      {head}
      <h3 className="ct pdhead">{L3(lang, "Full property details", "प्रॉपर्टी का पूरा विवरण", "پراپرٹی کی مکمل تفصیل")}</h3>
      {sp.hl.length > 0 && <div className="pc-chips lg">{sp.hl.map((h, i) => <span key={i}>{h}</span>)}</div>}
      <SpecList rows={main} />{more.length > 0 && <details className="pdfold"><summary>{L3(lang, "More details", "और विवरण", "مزید تفصیل")}</summary><SpecList rows={more} /></details>}
      {sp.near.length > 0 && <details className="pdfold"><summary>{L3(lang, "Nearby", "आस-पास", "آس پاس")}</summary><ul className="pdl">{sp.near.map((x, i) => <li key={i}>{x}</li>)}</ul></details>}
      <details className="pdfold"><summary>{L3(lang, "Documents to check before you pay", "पैसे देने से पहले ये काग़ज़ जाँचें", "ادائیگی سے پہلے یہ کاغذات جانچیں")}</summary><ul className="pdl ck">{sp.docs.map((x, i) => <li key={i}>{x}</li>)}</ul></details>
      {foot}
      <p className="pdnote">{L3(lang, "Showcase listing: figures are for illustration. Local units vary; confirm with the amin or registry office.", "नमूना लिस्टिंग: आँकड़े उदाहरण के लिए हैं। स्थानीय इकाइयाँ अलग होती हैं; अमीन या रजिस्ट्री कार्यालय से पुष्टि करें।", "نمونہ لسٹنگ: اعداد مثال کے لیے ہیں۔ مقامی اکائیاں مختلف ہوتی ہیں؛ امین یا رجسٹری دفتر سے تصدیق کریں۔")}</p>
    </div>
  );
}

const PropertyCard = React.memo(PropertyCardInner);

export { AutoClip, CardMedia, MediaViewerHost, PropActions, PropDetailsCard, PropertyCard, PropertyCardInner, SpecList, VidPlayer, VidPoster, openViewer, rectOf };
