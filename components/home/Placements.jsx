"use client";
import React, { useRef } from "react";
import { pick, useLang } from "@/components/core/lang";
import { LANG_IDX, catName, fmtINR } from "@/lib/app/constants";
import { allProps } from "@/lib/app/live";
import { propImages } from "@/components/property/PropertyMedia";
import { Icon, SafeImg } from "@/components/core/media";
import { priceSuffix } from "@/lib/app/seed";
import { A } from "@/components/core/A";
import { placementItems, placementsFor } from "@/lib/app/placements";
import { isRtl } from "@/lib/i18n";

// One property card used by every placement. Three sizes (s, m, l) share the same markup.
function PlaceCard({ p, size, k }) {
  const { lang, t } = useLang();
  const title = pick(p.title, lang);
  const img = propImages(p)[0] || "";
  return (
    <A className="plc" style={{ "--k": k }} href={"#/property/" + p.id} aria-label={title}>
      <div className="plc-im">
        <SafeImg src={img} category={p.category} alt={title} width={size === "l" ? 640 : 480} height={size === "l" ? 400 : 360} sizes="(max-width: 700px) 90vw, 360px" />
        <span className="plc-cat">{catName(p.category, lang)}</span>
        {p.verified && <span className="plc-ver"><Icon name="shield" size={11} />{t("verified")}</span>}
      </div>
      <div className="plc-bd">
        <div className="plc-t">{title}</div>
        <div className="plc-pr">{fmtINR(p.price)}<small>{priceSuffix(p) ? t("perMonth") : ""}</small></div>
        <div className="plc-loc"><Icon name="pin" size={12} />{p.locality}, {p.block}</div>
        {p.area ? <div className="plc-ar">{p.area} {p.unit}</div> : null}
      </div>
    </A>
  );
}

// A shelf = one placement. `items` can be passed in (admin preview); otherwise they are read from the live data.
function Shelf({ pl, items }) {
  const { lang } = useLang();
  const li = LANG_IDX[lang] ?? 0;
  const rail = useRef(null);
  const list = items || placementItems(pl, allProps());
  if (!list.length) return null;
  const move = (dir) => { const el = rail.current; if (el) el.scrollBy({ left: dir * (isRtl() ? -1 : 1) * Math.max(160, el.clientWidth * 0.8), behavior: "smooth" }); };
  const viewAll = ["View all", "सभी देखें", "سب دیکھیں"][li];
  return (
    <section className={"pl pl-" + pl.size + " pl-is-" + pl.layout} aria-label={pl.title || "Properties"}>
      {(pl.title || pl.layout === "slider") && (
        <div className="pl-head">
          {pl.title ? <h3><span className="pl-bar" aria-hidden="true" />{pl.title}</h3> : <span />}
          <span className="pl-tools">
            <A href="#/buy" className="pl-all">{viewAll}</A>
            {pl.layout === "slider" && list.length > 1 && <><button type="button" className="pl-arr" aria-label="Previous" onClick={() => move(-1)}>‹</button><button type="button" className="pl-arr" aria-label="Next" onClick={() => move(1)}>›</button></>}
          </span>
        </div>
      )}
      <div className={pl.layout === "grid" ? "pl-grid" : "pl-rail"} ref={rail} role="list">
        {list.map((p, k) => <div role="listitem" className="pl-cell" key={p.id}><PlaceCard p={p} size={pl.size} k={k} /></div>)}
      </div>
    </section>
  );
}

// Renders every enabled placement for this page + position. Does nothing when there are none.
function Slot({ settings, page, slot }) {
  const list = placementsFor(settings, page, slot);
  if (!list.length) return null;
  return <div className="wrap pl-slot">{list.map((pl) => <Shelf key={pl.id} pl={pl} />)}</div>;
}

export { PlaceCard, Shelf, Slot };
