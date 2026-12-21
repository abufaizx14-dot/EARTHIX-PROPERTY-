"use client";
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/core/media";
import { L3 } from "@/lib/app/content";
import { BRAND, BRAND_TAG, IMG, LANG_IDX } from "@/lib/app/constants";
import { useLang } from "@/components/core/lang";
import { A } from "@/components/core/A";


// ---------- PM LOGO, SPLASH, MEETING OPEN HELPER ----------
function PMLogo({ size = 36, uid = "h" }) {
  if (IMG.logo) return <img className="pmlogo pmlogo-img" src={size <= 80 && IMG.logo === "/logo.webp" ? (size <= 40 ? "/logo-72.webp" : "/logo-96.webp") : IMG.logo} alt="EARTHIX PROPERTY" width={size} height={size} style={{ width: size, height: size, objectFit: "contain", borderRadius: 10 }} />;
  const gid = "pmg-" + uid;
  return (
    <svg className="pmlogo" width={size} height={size} viewBox="0 0 80 80" role="img" aria-label="Earthix Property logo" focusable="false">
      <defs><linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#B3440A" /><stop offset="1" stopColor="#E8741A" /></linearGradient></defs>
      <rect className="pm-badge" x="2" y="2" width="76" height="76" rx="20" fill={"url(#" + gid + ")"} />
      <path className="pm-sky" d="M12 71V59h7v7h6V52h8v14h5v-6h9v6h6V56h7v15z" fill="#fff" opacity=".16" />
      <path className="pm-roof" d="M25 15 40 6.500 55 15" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="2.500" strokeLinecap="round" strokeLinejoin="round" />
      <path className="pm-m" pathLength="1" d="M54 64H28V22" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path className="pm-p" pathLength="1" d="M28 22h26M28 43h20" fill="none" stroke="#e9b94f" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Logo({ uid = "h" }) {
  const { lang } = useLang();
  const i = LANG_IDX[lang] ?? 0;
  const [show, setShow] = useState(false);
  const path = usePathname() || "/";
  const onHome = path.replace(/\/+$/, "").split("/").filter(Boolean).length <= 1; // "/", "/en", "/hi" ...
  const parts = BRAND[0].split(" ");
  useEffect(() => {
    if (!show) return undefined;
    const k = (e) => { if (e.key === "Escape") setShow(false); };
    window.addEventListener("keydown", k);
    const ov = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ov; };
  }, [show]);
  const open = (e) => { e.preventDefault(); e.stopPropagation(); setShow(true); };
  return (
    <span className="brand pmbrand">
      {onHome ? (
        <button type="button" className="lgtap" onClick={open} aria-label={L3(lang, "View logo", "लोगो देखें", "لوگو دیکھیں")}>
          <PMLogo uid={uid} size={36} />
        </button>
      ) : (
        <A className="lgtap" href="#/" aria-label={L3(lang, "Go to home page", "होम पेज पर जाएँ", "ہوم پیج پر جائیں")}>
          <PMLogo uid={uid} size={36} />
        </A>
      )}
      <A className="pmcol" href="#/" aria-label={BRAND[i] + " – " + BRAND_TAG[i]}>
        {i === 0 ? <span className="pmwm"><b>{parts[0].toUpperCase()}</b>{parts.length > 1 && <em>{parts.slice(1).join(" ").toUpperCase()}</em>}</span> : <span className="pmwm pmwm-alt">{BRAND[i]}</span>}
        {BRAND_TAG[i] ? <small className="pmtag">{BRAND_TAG[i]}</small> : null}
      </A>
      {show && createPortal(
        <div className="lgbox" role="dialog" aria-modal="true" aria-label={BRAND[i]} onClick={() => setShow(false)}>
          <div className="lgcard" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="xbtn lgx" aria-label={L3(lang, "Close", "बंद करें", "بند کریں")} onClick={() => setShow(false)}><Icon name="close" size={22} /></button>
            <div className="lgbig"><PMLogo uid={uid + "big"} size={240} /></div>
            <b className="lgname">{BRAND[i]}</b>
            {BRAND_TAG[i] ? <span className="lgtag">{BRAND_TAG[i]}</span> : null}
            <A className="btn btn-glass lghome" href="#/" onClick={() => setShow(false)}>{L3(lang, "Go to home", "होम पर जाएँ", "ہوم پر جائیں")}</A>
          </div>
        </div>, document.body)}
    </span>
  );
}
function openMeeting(purpose) {
  ["pm-mscrim", "pm-meeting"].forEach((id) => { const el = document.getElementById(id); if (el) el.classList.add("shown"); });
  window.dispatchEvent(new CustomEvent("pm-meeting", { detail: purpose || "buy" }));
}

const HERO_CATS = ["farmland", "plots", "roadtouch", "house", "shop"];

export { HERO_CATS, Logo, PMLogo, openMeeting };
