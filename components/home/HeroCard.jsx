"use client";
import React, { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { Heading, useLang } from "@/components/core/lang";
import { IMG, LANG_IDX } from "@/lib/app/constants";
import { HOME_ACTIVE } from "@/components/forms/hints";
import { IMG_SIZES, Icon, SafeImg, resizeUrl, srcSetFor, withFmt } from "@/components/core/media";
import { sceneKey, sceneMarkup } from "@/components/core/scenes";
import { openInfo, svc } from "@/components/home/Info";
import { A } from "@/components/core/A";

// ---------- HERO CARD: full-width banner right under the header (about half a phone screen).
// Admin > Content > "Hero card background" decides what plays behind the buttons: photos and/or muted looping videos. ----------
const HC_DIM = { bright: 0.1, light: 0.2, medium: 0.35, dark: 0.55 };
const HC_TS = { s: 0.85, m: 1, l: 1.18 };
const hcVideo = (u) => /\.(mp4|webm|ogg|mov|m4v)(\?|#|$)/i.test(String(u || ""));
const hcOk = (u) => /^(https:\/\/|data:image\/|\/api\/media\/)/i.test(String(u || "").trim());

function heroCardCfg(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const items = (Array.isArray(r.items) ? r.items : []).filter((x) => x && x.on !== false && x.src && hcOk(x.src) && (x.type === "video" ? hcVideo(x.src) : true)).slice(0, 8);
  const num = (v, lo, hi, d) => { const x = Number(v); return Number.isFinite(x) && x > 0 ? Math.min(hi, Math.max(lo, x)) : d; };
  return { items, dim: HC_DIM[r.dim] != null ? r.dim : "light", secs: num(r.secs, 3, 12, 6), h: num(r.h, 30, 80, 50), mbtn: num(r.mbtn, 70, 120, 100), tsize: HC_TS[r.tsize] ? r.tsize : "m" };
}

// The default hero picture is an illustration: it is drawn inline (part of the page itself), so it shows at the very first paint with no grey wait.
const heroSvgCache = {};
const heroSvg = (v) => heroSvgCache[v] || (heroSvgCache[v] = sceneMarkup("plots", v).replace('width="400" height="300"', 'width="100%" height="100%" preserveAspectRatio="xMidYMid slice"'));

function HeroPic({ src, eager }) {
  const sv = sceneKey(src);
  if (!src || sv !== null) return <span className="hc-svg" aria-hidden="true" dangerouslySetInnerHTML={{ __html: heroSvg(sv === null ? 0 : sv) }} />;
  return <SafeImg src={src} category="plots" alt="" width={800} height={450} eager={eager} />;
}

function HeroCard({ settings, onBook }) {
  const { t, lang } = useLang();
  const li = LANG_IDX[lang] ?? 0;
  const cfg = heroCardCfg(settings && settings.heroCard);
  const reduce = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const list = cfg.items.length ? cfg.items.filter((x) => !(reduce && x.type === "video")) : [];
  const fallback = !list.length;
  const n = list.length;
  const [cur, setCur] = useState(0);
  const vids = useRef({});
  const idx = cur >= n ? 0 : cur;
  // Only slide 1 is loaded at first. The other slides are mounted (and downloaded) after the page has finished loading and the browser is idle,
  // and then only the visible slide and the next one, so a phone on slow data does not download all 8 pictures at once.
  const [warm, setWarm] = useState(false);
  const [seen, setSeen] = useState([0]);
  useEffect(() => {
    if (n < 2) return undefined;
    let t = 0;
    const go = () => { t = window.setTimeout(() => setWarm(true), 800); };
    const idle = () => { if ("requestIdleCallback" in window) window.requestIdleCallback(go, { timeout: 4000 }); else go(); };
    if (document.readyState === "complete") idle(); else window.addEventListener("load", idle, { once: true });
    return () => { window.clearTimeout(t); window.removeEventListener("load", idle); };
  }, [n]);
  useEffect(() => {
    if (!warm || n < 2) return;
    setSeen((v) => { const add = [idx, (idx + 1) % n].filter((k) => v.indexOf(k) < 0); return add.length ? v.concat(add) : v; });
  }, [warm, idx, n]);
  // start downloading the first picture at once (before the card paints) so it appears without a coloured flash
  const first = list[0];
  if (first && first.type !== "video" && /^\/api\/media\//.test(first.src)) { try { const ms = srcSetFor(first.src); preload(first.src, ms ? { as: "image", fetchPriority: "high", imageSrcSet: ms, imageSizes: IMG_SIZES } : { as: "image", fetchPriority: "high" }); } catch (e) { /* hint only */ } }
  if (first && first.type !== "video" && /^https:\/\//i.test(first.src) && !first.src.startsWith((process.env.NEXT_PUBLIC_SUPABASE_URL || "\u0000") + "/storage/")) { try { const ss = srcSetFor(first.src); preload(resizeUrl(withFmt(first.src), 800), ss ? { as: "image", fetchPriority: "high", imageSrcSet: ss, imageSizes: IMG_SIZES } : { as: "image", fetchPriority: "high" }); } catch (e) { /* hint only */ } }
  useEffect(() => {
    if (n < 2 || reduce) return undefined;
    const id = setInterval(() => { if (warm && HOME_ACTIVE.v && !document.hidden) setCur((v) => ((v >= n ? 0 : v) + 1) % n); }, cfg.secs * 1000);
    return () => clearInterval(id);
  }, [n, cfg.secs, reduce, warm]);
  useEffect(() => {
    Object.keys(vids.current).forEach((k) => {
      const v = vids.current[k];
      if (!v) return;
      if (Number(k) === idx) { try { v.currentTime = 0; const p = v.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* autoplay blocked: poster stays */ } } else { try { v.pause(); } catch (e) { /* ok */ } }
    });
  }, [idx, n]);
  return (
    <section className="hcard-w" aria-label={t("browse")}>
      <div className="hcard" style={{ "--hc-dim": HC_DIM[cfg.dim], "--hc-hn": cfg.h, "--hc-t": HC_TS[cfg.tsize], "--hc-m": cfg.mbtn / 100 }}>
        <div className="hc-bg" aria-hidden="true">
          {fallback ? <div className="hc-def"><HeroPic src={(IMG.hero && IMG.hero[0]) || ""} eager /><i className="hc-o1" /><i className="hc-o2" /></div>
            : list.map((s, k) => (
              <div className={"hc-layer" + (k === idx ? " on" : "")} key={k + s.src.slice(-24)}>
                {(k === 0 || seen.indexOf(k) >= 0) && (s.type === "video"
                  ? <video ref={(el) => { vids.current[k] = el; }} src={s.src} muted loop playsInline preload={k === 0 ? "auto" : "metadata"} autoPlay={k === 0} disablePictureInPicture tabIndex={-1} />
                  : <HeroPic src={s.src} eager={k === 0} />)}
              </div>
            ))}
          <i className="hc-ov" />
        </div>
        <div className="hc-body">
          <span className="hc-pill">{svc("badge")}</span>
          <Heading id="hero" level={1} />
          <p className="hc-sub">{t("heroSub")}</p>
        </div>
        <div className="hc-chips">
          {[["lock", "chipPrivate", "Nothing is published"], ["rupee", "chipCommission", "Commission told upfront"], ["shield", "chipVerified", "Admin-verified listings"]].map(([ic, k, key]) => <button type="button" className="hc-chip" key={k} aria-haspopup="dialog" onClick={() => openInfo(key)}><Icon name={ic} size={15} /><span>{t(k)}</span></button>)}
        </div>
        {n > 1 && <div className="hc-dots" aria-hidden="true">{list.map((_, k) => <i key={k} className={k === idx ? "on" : ""} />)}</div>}
      </div>
    </section>
  );
}

export { HeroCard, heroCardCfg, hcVideo, hcOk };
