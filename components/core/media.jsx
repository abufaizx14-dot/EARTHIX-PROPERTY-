"use client";
import React, { useEffect, useState } from "react";
import Image from "next/image";
import { CATEGORIES } from "@/lib/app/constants";
import { sceneDataUrl, sceneKey, sceneUrl } from "@/components/core/scenes";



// ---------- ICONS (line icons, stroke 1.75) ----------
const ICON_PATHS = {
  upload: "M12 16V4M7 9l5-5 5 5M4 16v4h16v-4",
  lock: "M7 11V8a5 5 0 0110 0v3M5 11h14v10H5z",
  rupee: "M7 5h10M7 9h10M7 5c5 0 7 2 7 4s-2 4-7 4l7 7",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M9 12l2 2 4-4",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  home: "M3 11l9-8 9 8M5 10v10h14V10",
  shop: "M3 9l2-5h14l2 5M4 9v11h16V9M9 20v-6h6v6",
  layers: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5",
  sparkle: "M12 3v6M12 15v6M3 12h6M15 12h6M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3",
  check: "M5 12l5 5 9-10",
  pin: "M12 21s7-6 7-12a7 7 0 10-14 0c0 6 7 12 7 12zM12 11a2 2 0 100-4 2 2 0 000 4z",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z",
  mail: "M3 6h18v12H3zM3 7l9 7 9-7",
  globe: "M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  clock: "M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2",
  heart: "M12 20s-8-5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 9c0 6-8 11-8 11z",
  users: "M9 11a3 3 0 100-6 3 3 0 000 6zM3 20c0-3 3-5 6-5s6 2 6 5M16 5a3 3 0 010 6M18 15c2 .6 3 2.3 3 5",
  chevL: "M15 5l-7 7 7 7",
  chevR: "M9 5l7 7-7 7",
  arrow: "M5 12h14M13 6l6 6-6 6",
  close: "M6 6l12 12M18 6L6 18",
  menu: "M4 7h16M4 12h16M4 17h16",
};

function Icon({ name, size = 20, stroke = 1.75, className = "" }) {
  return (
    <svg className={"ic " + className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={ICON_PATHS[name] || ICON_PATHS.sparkle} />
    </svg>
  );
}

function WhatsAppIcon({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm0 18.2a8.2 8.2 0 01-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1112 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.700 6.700 0 01-3.300-2.900c-.2-.4.2-.4.700-1.300.1-.1 0-.3 0-.4l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 00-.7.3 3 3 0 00-.9 2.200 5.200 5.200 0 001.100 2.800 11.900 11.900 0 004.600 4c1.700.7 2.400.8 3.200.7a2.700 2.700 0 001.800-1.300 2.200 2.200 0 00.2-1.300c-.1-.1-.2-.2-.5-.3z" />
    </svg>
  );
}


// ---------- SafeImg: never blank or broken; "" or onError -> SVG scene per category ----------
const SCENE_COLORS = { land: ["#dff1e4", "#9ccf9f"], residential: ["#e6f0f8", "#8fb7d6"], commercial: ["#f4ead9", "#d9b27a"] };

function SceneSvg({ category, label, eager, variant = 0 }) {
  const id = CATEGORIES.some((c) => c.slug === category) ? category : "farmland";
  return <img className="scene" src={sceneUrl(id, variant)} alt={label} width={400} height={300} decoding="async" loading={eager ? "eager" : "lazy"} onError={(e) => { const d = sceneDataUrl(id, variant); if (e.currentTarget.src !== d) e.currentTarget.src = d; }} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />;
}

const CDN_RE = /images\.unsplash\.com|images\.pexels\.com/;
const resizeUrl = (u, w) => (CDN_RE.test(u) ? (/[?&]w=\d+/.test(u) ? u.replace(/([?&]w=)\d+/, "$1" + w) : u + (u.includes("?") ? "&" : "?") + "w=" + w) : u);
// Unsplash can send WebP/AVIF by itself (auto=format) at a lower quality: much smaller files, same picture.
const withFmt = (u) => (/images\.unsplash\.com/.test(u) && !/[?&]auto=/.test(u) ? u + (u.includes("?") ? "&" : "?") + "auto=format&q=70" : u);
const IMG_WIDTHS = [480, 720, 960];
const IMG_SIZES = "(max-width: 700px) 100vw, 640px";
// srcset for photos from Unsplash / Pexels, so a phone downloads a phone-sized picture instead of one made for a big screen.
const srcSetFor = (u) => (CDN_RE.test(u) ? IMG_WIDTHS.map((w) => resizeUrl(withFmt(u), w) + " " + w + "w").join(", ") : undefined);

function SafeImg({ src, category, alt, width = 800, height = 600, className = "", eager = false }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [src]);
  const sv = sceneKey(src);
  if (sv !== null || !src || failed) return <SceneSvg category={category} label={alt} eager={eager} variant={sv === null ? 0 : sv} />;
  // Supabase Storage and local images go through next/image (Cloudflare Images binding); other hosts keep a plain <img>
  if (src.startsWith("/") || (process.env.NEXT_PUBLIC_SUPABASE_URL && src.startsWith(process.env.NEXT_PUBLIC_SUPABASE_URL + "/storage/"))) return <Image className={className} src={src} alt={alt} width={width} height={height} priority={eager} fetchPriority={eager ? "high" : undefined} sizes="(max-width: 700px) 100vw, 640px" onError={() => setFailed(true)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />;
  return <img className={className} src={resizeUrl(withFmt(src), Math.min(width, 800))} srcSet={srcSetFor(src)} sizes={srcSetFor(src) ? IMG_SIZES : undefined} alt={alt} width={width} height={height} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding={eager ? "sync" : "async"} referrerPolicy="no-referrer" onError={() => setFailed(true)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />;
}

export { ICON_PATHS, IMG_SIZES, Icon, SCENE_COLORS, SafeImg, SceneSvg, WhatsAppIcon, resizeUrl, srcSetFor, withFmt };
