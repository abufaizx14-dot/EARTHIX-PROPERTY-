"use client";
import React, { createContext, useContext } from "react";
import { LANG_IDX, brandSwap } from "@/lib/app/constants";
import { H, T } from "@/lib/i18n";



// ---------- LANGUAGE CONTEXT ----------
const LangCtx = createContext({ lang: "en", setLang: () => {}, t: (k) => k });

const useLang = () => useContext(LangCtx);

const pick = (arr, lang) => (Array.isArray(arr) ? arr[LANG_IDX[lang] ?? 0] ?? arr[0] : arr);

function makeT(lang) {
  return (key) => {
    const v = T[key];
    if (!v) return key;
    if (key === "brand" || key === "navHome") return pick(v, lang);
    return brandSwap(pick(v, lang), LANG_IDX[lang] ?? 0);
  };
}

// Heading renderer: plain part (ink) + highlight part (teal); parts come from H, never split by code.
function Heading({ id, level = 2 }) {
  const { lang } = useLang();
  const [plain0, hi0] = H[id][LANG_IDX[lang] ?? 0];
  const plain = brandSwap(plain0, LANG_IDX[lang] ?? 0), hi = brandSwap(hi0, LANG_IDX[lang] ?? 0);
  const Tag = level === 1 ? "h1" : "h2";
  return (
    <Tag className={level === 1 ? "h1" : "h2"}>
      <span>{plain}</span>
      {hi ? <span className="hl">{hi}</span> : null}
    </Tag>
  );
}

export { Heading, LangCtx, makeT, pick, useLang };
