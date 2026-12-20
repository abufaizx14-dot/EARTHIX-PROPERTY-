"use client";
import React, { useState } from "react";
import { pick, useLang } from "@/components/core/lang";
import { tr } from "@/lib/i18n";
import { LANG_IDX, MAP_URL, OFFICE, WEB, waLink } from "@/lib/app/constants";
import { Icon, WhatsAppIcon } from "@/components/core/media";
import { waText } from "@/components/layout/Misc";
import { A } from "@/components/core/A";
import { L3 } from "@/lib/app/content";

const SOC_GLYPH = {
  whatsapp: null,
  facebook: <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M13.5 21v-8h2.7l.5-3.2h-3.2V7.9c0-.9.4-1.7 1.8-1.7h1.5V3.4S15.1 3.2 13.9 3.2c-2.6 0-4.3 1.6-4.3 4.4v2.2H6.8V13h2.8v8z" /></svg>,
  instagram: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true" focusable="false"><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none" /></svg>,
  x: <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>,
  linkedin: <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452z" /></svg>,
  youtube: <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M21.6 7.2a2.5 2.5 0 00-1.76-1.77C18.3 5 12 5 12 5s-6.3 0-7.84.43A2.5 2.5 0 002.4 7.2C2 8.76 2 12 2 12s0 3.24.4 4.8a2.5 2.5 0 001.76 1.77C5.7 19 12 19 12 19s6.3 0 7.84-.43a2.5 2.5 0 001.76-1.77C22 15.24 22 12 22 12s0-3.24-.4-4.8z" /><path d="M10 15V9l5.2 3z" style={{ fill: "var(--ss)" }} /></svg>,
  telegram: <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z" /></svg>,
};
const SOC_LIST = [
  ["whatsapp", "WhatsApp", "#25D366", "#25D366"],
  ["facebook", "Facebook", "#1877F2", "#1877F2"],
  ["instagram", "Instagram", "linear-gradient(45deg,#F58529,#DD2A7B 55%,#8134AF)", "#DD2A7B"],
  ["x", "X", "#0F1419", "#0F1419"],
  ["linkedin", "LinkedIn", "#0A66C2", "#0A66C2"],
  ["youtube", "YouTube", "#FF0000", "#FF0000"],
  ["telegram", "Telegram", "#26A5E4", "#26A5E4"],
];
const socOk = (u) => /^https?:\/\//i.test(String(u || "").trim());

// ---------- SOCIAL ICONS: real brand logos in brand colours. A profile link saved in Admin is used; until then each icon opens a search for the brand on that site. ----------
function SocialRow({ settings }) {
  const { lang } = useLang();
  const soc = settings.socials || {};
  // Only icons with a real, saved address are shown. No guessed profile and no search-page stand-in. WhatsApp uses the saved number.
  const href = (id) => (id === "whatsapp" ? waLink(settings.whatsapp, waText("general", {}, lang)) : socOk(soc[id]) ? String(soc[id]).trim() : "");
  const list = SOC_LIST.filter(([id]) => !!href(id));
  if (!list.length) return null;
  return (
    <div className="sx-wrap">
      <h4 className="sx-h">{tr("FOLLOW US")}</h4>
      <div className="sx-row">
        {list.map(([id, name, bg, solid]) => (
          <A key={id} href={href(id)} target="_blank" rel="noopener noreferrer" className="sx" aria-label={name} title={name} style={{ "--sb": bg, "--ss": solid }}>
            <i aria-hidden="true">{id === "whatsapp" ? <WhatsAppIcon size={22} /> : SOC_GLYPH[id]}</i>
            <span>{name}</span>
          </A>
        ))}
      </div>
    </div>
  );
}

// ---------- LIVE MAP above the footer (Google Maps embed, no API key; pin follows the address / map link saved in Admin) ----------
function mapQuery(settings) {
  if (settings.mapPin && settings.mapPin.trim()) return settings.mapPin.trim();
  try {
    const u = new URL(settings.map || MAP_URL);
    const v = u.searchParams.get("query") || u.searchParams.get("q");
    if (v) return v;
  } catch (e) { /* fall through */ }
  return (settings.address && settings.address[0]) || OFFICE[0];
}

function FooterMap({ settings }) {
  const { lang } = useLang();
  const [show, setShow] = useState(false);   // Google Maps is ~400 KiB: load it only on tap
  const q = mapQuery(settings);
  const hl = lang === "hi" ? "hi" : lang === "ur" ? "ur" : "en";
  const src = "https://maps.google.com/maps?q=" + encodeURIComponent(q) + "&hl=" + hl + "&z=16&output=embed";
  const phone = settings.phones && settings.phones[0] ? "tel:+91" + String(settings.phones[0]).replace(/\D/g, "").slice(-10) : "";
  return (
    <section className="fmap" aria-label={tr("Find us on the map")}>
      <div className="wrap">
        <div className="fmap-head">
          <span className="fmap-pin" aria-hidden="true"><Icon name="pin" size={22} /></span>
          <div><h3>{tr("Visit our office")}</h3><p>{pick(settings.address, lang)}</p></div>
        </div>
        <div className="fmap-box">
          {show
            ? <iframe title={tr("Our office on Google Maps")} src={src} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
            : <button type="button" className="fmap-ph" onClick={() => setShow(true)}><Icon name="pin" size={28} /><b>{L3(lang, "Tap to load the map", "नक्शा देखने के लिए टैप करें", "نقشہ دیکھنے کے لیے ٹیپ کریں")}</b><small>{L3(lang, "Loads Google Maps only when you ask", "Google Maps तभी लोड होगा जब आप कहें", "Google Maps صرف آپ کے کہنے پر لوڈ ہوگا")}</small></button>}
        </div>
        <div className="fmap-act">
          <A className="fmap-b fmap-b1" href={settings.map || MAP_URL} target="_blank" rel="noopener noreferrer">{tr("Get Directions")} ↗</A>
          {phone ? <A className="fmap-b fmap-b2" href={phone}>{tr("Call us")}</A> : null}
        </div>
      </div>
    </section>
  );
}

export { FooterMap, SOC_LIST, SocialRow, mapQuery };
