"use client";
import React, { useEffect } from "react";
import { useLang } from "@/components/core/lang";
import { Section } from "@/components/pages/MorePages2";
import { SectionHead } from "@/components/home/HomeSections";
import { INFO, openInfo } from "@/components/home/Info";
import { Icon, WhatsAppIcon } from "@/components/core/media";
import { trEn } from "@/lib/i18n";
import { BRAND, LANG_IDX, waLink } from "@/lib/app/constants";
import { getDb } from "@/lib/app/store";
import { waText } from "@/components/layout/Misc";
import { allProps } from "@/lib/app/live";
import { PropertyCard } from "@/components/property/PropertyCard";
import { A } from "@/components/core/A";



function useCardFx() {
  useEffect(() => {
    if (!window.matchMedia || !window.matchMedia("(hover: hover) and (pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const SEL = ".card,.pcard,.ctile,.eco-card,.dstat";
    let cur = null, raf = 0, last = null;
    const reset = (el) => { if (el) { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); } };
    const paint = () => {
      raf = 0;
      if (!cur || !last) return;
      const r = cur.getBoundingClientRect();
      if (!r.width) return;
      const x = (last.clientX - r.left) / r.width, y = (last.clientY - r.top) / r.height;
      const k = cur.tagName === "FORM" || cur.querySelector("input,select,textarea") ? 0 : Math.min(1, 380 / r.width);
      cur.style.setProperty("--ry", ((x - 0.5) * 12 * k).toFixed(2) + "deg");
      cur.style.setProperty("--rx", ((0.5 - y) * 9 * k).toFixed(2) + "deg");
      cur.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
      cur.style.setProperty("--my", (y * 100).toFixed(1) + "%");
    };
    const move = (e) => {
      const c = e.target && e.target.closest ? e.target.closest(SEL) : null;
      if (c !== cur) { reset(cur); cur = c; }
      if (!cur) return;
      last = e;
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const leave = (e) => { if (cur && !(e.relatedTarget && cur.contains(e.relatedTarget))) { reset(cur); cur = null; } };
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerout", leave, { passive: true });
    return () => { document.removeEventListener("pointermove", move); document.removeEventListener("pointerout", leave); if (raf) cancelAnimationFrame(raf); };
  }, []);
}


const CARDS = {
  why: [["lock", "Nothing is published", "Your name, number and papers never go on a public board."], ["shield", "Admin-verified listings", "Every showcase listing is checked before it is shown."], ["rupee", "Commission told upfront", "You hear our commission in writing before any negotiation."], ["layers", "Document guidance", "We tell you which papers to bring and what each is for."], ["pin", "Local and on the ground", "Our office is in Simri Bakhtiyarpur, Saharsa."], ["calendar", "One free meeting", "The first meeting at our office costs nothing."]],
  how: [["users", "Share requirement privately", "Tell us what you want to buy or sell."], ["calendar", "Free meeting & document check", "Meet us with photocopies of your papers."], ["sparkle", "Private matching & introduction", "We introduce only verified, matched parties."], ["rupee", "Deal, registry support & commission", "Commission is told upfront, never after."]],
  safe: [["users", "Identity check", "Both sides are identified before any introduction."], ["layers", "Documents checked with a lawyer", "Khatiyan, mutation, rent receipt and sale deed are reviewed."], ["lock", "Private introductions only", "No one gets your number from a public listing."], ["rupee", "Never pay advance money", "Never pay anyone to see a property. Call us if asked."]],
  tools: [["layers", "Unit Converter", "Katha, dhur, bigha, decimal, acre and sq ft."], ["rupee", "EMI Calculator", "Estimate a home-loan instalment."], ["pin", "Track My Request", "Check the status with your request ID."]],
};

const toolLinks = ["#/tools", "#/tools", "#/track"];

function CardsSection({ alt, pillKey, id, subKey, items, links, numbered, extra }) {
  const { lang, t } = useLang();
  return (
    <Section alt={alt} id={"sec-" + id}>
      <SectionHead pill={t(pillKey)} id={id === "safe" ? "safety" : id} sub={t(subKey)} />
      <div className="grid">
        {items.map(([ic, title, body], k) => {
          const Wrap = links ? "a" : "div";
          const more = !links && INFO[title];
          const tap = more ? { role: "button", tabIndex: 0, "aria-haspopup": "dialog", onClick: () => openInfo(title), onKeyDown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openInfo(title); } } } : {};
          return (
            <Wrap key={title} className={"card" + (more ? " tapcard" : "")} href={links ? links[k] : undefined} style={{ position: "relative" }} {...tap}>
              {numbered && <span className="big" aria-hidden="true">{k + 1}</span>}
              <span className="tile"><Icon name={ic} size={22} /></span>
              <h3 className="ct">{trEn(title, lang)}</h3><p className="cb">{trEn(body, lang)}</p>
              {links && <b style={{ color: "var(--teal)" }}>{t("open")} ›</b>}
              {more && <b className="more">{lang === "hi" ? "और जानें" : "Learn more"}<i className="arr" aria-hidden="true">›</i></b>}
            </Wrap>
          );
        })}
      </div>
      {extra}
    </Section>
  );
}

const ECO = [["layers", "Land", "#E8741A", "#/buy?group=land", ["Farmland & orchards", "Plots & road-touch", "Ponds & fisheries", "Clear boundaries"]], ["home", "Residential", "#9b51e0", "#/buy?group=residential", ["Houses & flats", "Rental & hostels", "Verified owners", "Ready to move"]], ["shop", "Commercial", "#22a861", "#/buy?group=commercial", ["Shops & showrooms", "Offices & clinics", "Godowns & yards", "Truck access"]], ["sparkle", "Services", "#b5832a", "#/tools", ["Unit converter", "EMI calculator", "Document guidance", "Request tracking"]]];

const ECO_LINK = { "Farmland & orchards": "#/buy/farmland", "Plots & road-touch": "#/buy/plots", "Ponds & fisheries": "#/buy/pond", "Clear boundaries": "#/buy?group=land", "Houses & flats": "#/buy/house", "Rental & hostels": "#/buy/rental", "Verified owners": "#/buy?verified=1", "Ready to move": "#/buy?group=residential", "Shops & showrooms": "#/buy/shop", "Offices & clinics": "#/buy/office", "Godowns & yards": "#/buy/warehouse", "Truck access": "#/buy/warehouse", "Unit converter": "#/tools", "EMI calculator": "#/tools", "Document guidance": "#/how-it-works", "Request tracking": "#/track" };

function Ecosystem() {
  const { lang, t } = useLang();
  return (
    <Section alt id="sec-eco">
      <SectionHead pill={t("pillEco")} id="eco" sub={t("subEco")} />
      <div className="flow">
        <div className="eco-top"><b style={{ fontSize: 24, color: "var(--ink)" }}>{BRAND[LANG_IDX[lang] ?? 0]}</b><div>{trEn("Private Property Matchmaking Platform", lang)}</div></div>
        {ECO.map(([ic, name, col, href, bl]) => (
          <React.Fragment key={name}>
            <i className="conn" />
            <div className="eco-card">
              <span className="tile ecoicon"><Icon name={ic} size={26} /></span>
              <h3 style={{ font: "800 24px/1.25 var(--display)", letterSpacing: "-.01em", color: "var(--ink)", margin: "18px 0 10px" }}>{trEn(name, lang)}</h3>
              {bl.map((b) => <A key={b} href={ECO_LINK[b] || href} className="bul bullink"><span style={{ color: col }}><Icon name="check" size={18} /></span>{trEn(b, lang)}</A>)}
              <A href={href} className="btn ecobtn"><span>{t("explore")}</span><i className="arr" aria-hidden="true">→</i></A>
            </div>
          </React.Fragment>
        ))}
      </div>
      <div className="card ecocta" style={{ width: "92%", margin: "32px auto 0", borderRadius: 22, padding: 22 }}>
        <div style={{ display: "flex", gap: 14 }}><span className="tile" style={{ width: 56, height: 56, borderRadius: 16, background: "var(--mint-strong)", flex: "none" }}><Icon name="users" size={26} /></span><div><b style={{ color: "var(--ink)", fontSize: 20 }}>{trEn("Don't see your category?", lang)}</b><p>{trEn("Tell us what you are looking for. If it exists in Saharsa district, we will try to find it privately for you.", lang)}</p></div></div>
        <div className="stack"><A className="btn btn-primary" href="#/categories">{trEn("Explore All Categories →", lang)}</A><A className="btn btn-wa" href={waLink(getDb().settings.whatsapp, waText("category", {}, lang))} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={18} />{t("askWa")}</A></div>
      </div>
    </Section>
  );
}

function Showcase({ saved, toggle, settings }) {
  const { t } = useLang();
  if (settings && settings.autoSpots && settings.autoSpots.showcase === false) return null;   // admin turned the automatic row off
  return (
    <section className="sec alt" id="sec-showcase">
      <div className="wrap"><SectionHead pill={t("pillShow")} id="showcase" sub={t("subShow")} /></div>
      <div className="scroller">{allProps().map((p) => <PropertyCard key={p.id} p={p} saved={saved.includes(p.id)} onToggleSave={toggle} collapsible />)}</div>
      <div className="wrap" style={{ marginTop: 12 }}><A className="btn btn-outline" style={{ width: "100%" }} href="#/buy">{t("browse")}</A></div>
    </section>
  );
}

export { CARDS, CardsSection, ECO, ECO_LINK, Ecosystem, Showcase, toolLinks, useCardFx };
