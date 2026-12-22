"use client";
import React from "react";
import { GROUPS, IMG, LANG_IDX, catBySlug } from "@/lib/app/constants";
import { useLang } from "@/components/core/lang";
import { SafeImg } from "@/components/core/media";
import { getDb } from "@/lib/app/store";
import { SEED_PROPERTIES } from "@/lib/app/seed";
import { A } from "@/components/core/A";

// Categories shown on the home page (only these 4). Change the slugs here to show others.
const HOME_CATS = ["farmland", "plots", "house", "shop"];

const GROUP_NAME = {
  land: ["Land", "ज़मीन", "زمین"],
  residential: ["Residential", "आवासीय", "رہائشی"],
  commercial: ["Commercial", "व्यावसायिक", "تجارتی"],
};

const groupOf = (slug) => Object.keys(GROUPS).find((g) => GROUPS[g].includes(slug)) || "land";

function countOf(slug) {
  try { return (getDb().properties || SEED_PROPERTIES).filter((p) => p.visible !== false && p.category === slug).length; } catch (e) { return 0; }
}

function CatCard({ slug }) {
  const { lang } = useLang();
  const i = LANG_IDX[lang] ?? 0;
  const c = catBySlug(slug);
  if (!c) return null;
  const n = countOf(slug);
  const sub = n > 0 ? [n + (n === 1 ? " listing" : " listings"), n + " लिस्टिंग", n + " لسٹنگ"][i] : ["Explore", "देखें", "دیکھیں"][i];
  return (
    <A className="cc" href={"#/buy/" + slug}>
      <div className="im cc-im"><SafeImg src={((getDb().settings.catImages || {})[slug]) || IMG.categories[slug]} category={slug} alt={c.name[i]} width={600} height={750} sizes="(max-width: 700px) 50vw, 300px" /></div>
      <i className="cc-ov" aria-hidden="true" />
      <span className="cc-grp">{GROUP_NAME[groupOf(slug)][i]}</span>
      <div className="cc-b"><b>{c.name[i]}</b><small>{sub}</small></div>
      <span className="cc-go" aria-hidden="true">›</span>
    </A>
  );
}

export { CatCard, HOME_CATS };
