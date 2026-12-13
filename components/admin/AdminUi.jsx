"use client";
import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { useLang } from "@/components/core/lang";
import { L3 } from "@/lib/app/content";
import { tr } from "@/lib/i18n";

// Centre "Done" card for every admin action, and the chip bar that splits a long admin page into categories.
const DONE_ERR = /could not|couldn.t|cannot|invalid|^enter|needs |must |^fill|^paste|wrong|failed|error|skipped|above 2 MB|is above|too many|not allowed/i;
function DoneCard({ d, onClose }) {
  const { lang } = useLang();
  const k = d ? d.k : "ok";
  useEffect(() => {
    if (!d) return undefined;
    const t = setTimeout(onClose, k === "ok" ? 2800 : 5200);
    const esc = (e) => { if (e.key === "Escape" || e.key === "Enter") onClose(); };
    window.addEventListener("keydown", esc);
    return () => { clearTimeout(t); window.removeEventListener("keydown", esc); };
  }, [d && d.n]); // eslint-disable-line
  if (!d) return null;
  return createPortal(
    <div className="dnbox" role="alertdialog" aria-modal="true" aria-live="assertive" onClick={onClose}>
      <div className={"dncard " + k} onClick={(e) => e.stopPropagation()}>
        <div className="dnring">{k === "ok" ? <svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" /><path d="M14 27l9 9 16-18" /></svg> : <svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" /><path d="M26 15v14M26 36v1" /></svg>}</div>
        <b className="dnt">{k === "ok" ? L3(lang, "Done", "हो गया", "ہو گیا") : L3(lang, "Please check", "कृपया जाँचें", "براہ کرم چیک کریں")}</b>
        <p className="dnm">{tr(d.m)}</p>
        <button type="button" className="btn btn-glass dnok" autoFocus onClick={onClose}>OK</button>
        {k === "ok" ? <i className="dnbar" /> : null}
      </div>
    </div>, document.body);
}
function AdmSub({ items, val, set }) {
  return (
    <div className="admsub" role="tablist">
      {items.map(([k, l, n]) => <button key={k} type="button" role="tab" aria-selected={val === k} className={val === k ? "on" : ""} onClick={() => set(k)}><span>{l}</span>{n != null ? <em>{n}</em> : null}</button>)}
    </div>
  );
}

export { AdmSub, DONE_ERR, DoneCard };
