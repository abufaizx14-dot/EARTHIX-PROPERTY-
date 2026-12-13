"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useLang } from "@/components/core/lang";
import { L3 } from "@/lib/app/content";
import { getConsent, optGet, optSet } from "@/lib/app/consent";

// ---------- Small iPhone-style "Install app" button (bottom-left) + a how-to sheet ----------
// Android / Chrome / Edge: uses the browser's own install prompt. iPhone / iPad: Apple gives websites no prompt, so the sheet shows the 3 taps.
const KEY = "earthix_property_pwa_hide";
const HIDE_DAYS = 14;
const isStandalone = () => { try { return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true; } catch (e) { return false; } };
const isIos = () => { const u = window.navigator.userAgent || ""; return /iPad|iPhone|iPod/.test(u) || (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1); };

function PhoneGlyph() {
  return (
    <svg className="pwa-ph" viewBox="0 0 24 32" aria-hidden="true">
      <rect x="1.5" y="1.5" width="21" height="29" rx="5.5" />
      <rect x="8.5" y="4.2" width="7" height="2.2" rx="1.1" className="isl" />
      <path d="M12 12v8m0 0l-3.4-3.4M12 20l3.4-3.4" className="arw" />
      <rect x="8.5" y="27" width="7" height="1.4" rx=".7" className="bar" />
    </svg>
  );
}
const ShareGlyph = () => (
  <svg className="pwa-sh" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4M6 11H5.5A1.5 1.5 0 0 0 4 12.5v6A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5v-6a1.5 1.5 0 0 0-1.5-1.5H18" /></svg>
);

function PwaInstall() {
  const { lang } = useLang();
  const T = (en, hi, ur) => L3(lang, en, hi, ur);
  const [mode, setMode] = useState(null);       // null (hidden) | "native" | "ios"
  const [ready, setReady] = useState(false);    // the consent bar is gone, so the two never overlap
  const [sheet, setSheet] = useState(false);
  const deferred = useRef(null);
  const btn = useRef(null);

  // consent first: the button waits until the person has answered the privacy bar
  useEffect(() => {
    let t = 0;
    const check = () => { clearTimeout(t); if (getConsent()) t = setTimeout(() => setReady(true), 2500); else setReady(false); }; // a short pause, so it never lands together with the welcome card
    check();
    window.addEventListener("pm-consent", check);
    return () => { clearTimeout(t); window.removeEventListener("pm-consent", check); };
  }, []);

  useEffect(() => {
    if (isStandalone()) return undefined;
    // the service worker only keeps site files (no pages, no forms, no personal data)
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
      const reg = () => navigator.serviceWorker.register("/sw.js").catch(() => {});
      if (document.readyState === "complete") reg(); else window.addEventListener("load", reg, { once: true });
    }
    const onPrompt = (e) => { e.preventDefault(); deferred.current = e; setMode("native"); };
    const onInstalled = () => { deferred.current = null; setMode(null); setSheet(false); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    if (isIos()) setMode("ios");
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  const hidden = (() => { try { const t = Number(optGet(KEY)); return !!t && Date.now() - t < HIDE_DAYS * 864e5; } catch (e) { return false; } })();
  const [gone, setGone] = useState(false);
  const hide = useCallback((e) => { if (e) { e.stopPropagation(); } optSet(KEY, String(Date.now())); setGone(true); setSheet(false); }, []);
  const close = useCallback(() => { setSheet(false); if (btn.current) btn.current.focus(); }, []);

  useEffect(() => {
    if (!sheet) return undefined;
    const k = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [sheet, close]);

  const press = async () => {
    if (mode === "native" && deferred.current) {
      const p = deferred.current; deferred.current = null;
      try { p.prompt(); await p.userChoice; } catch (e) { /* ignore */ }
      setMode(null);
      return;
    }
    setSheet(true);
  };

  if (!mode || !ready || hidden || gone) return null;
  return (
    <>
      <div className="pwa-wrap">
        <button ref={btn} type="button" className="pwa-btn" onClick={press} aria-label={T("Install the Earthix Property app", "Earthix Property ऐप इंस्टॉल करें", "Earthix Property ایپ انسٹال کریں")}>
          <PhoneGlyph />
          <span className="pwa-t"><b>{T("Install", "इंस्टॉल", "انسٹال")}</b><small>{T("App", "ऐप", "ایپ")}</small></span>
        </button>
        <button type="button" className="pwa-x" onClick={hide} aria-label={T("Hide for now", "अभी छुपाएँ", "ابھی چھپائیں")}>×</button>
      </div>
      {sheet && (
        <div className="pwa-scrim" onClick={close}>
          <div className="pwa-sheet" role="dialog" aria-modal="true" aria-labelledby="pwa-h" onClick={(e) => e.stopPropagation()}>
            <span className="pwa-grab" aria-hidden="true" />
            <div className="pwa-head">
              <img src="/icons/icon-192.png" alt="" width="52" height="52" />
              <div><h2 id="pwa-h">{T("Add Earthix Property to your Home Screen", "Earthix Property को होम स्क्रीन पर जोड़ें", "Earthix Property کو ہوم اسکرین پر شامل کریں")}</h2>
                <p>{T("Opens like an app. No download from a store.", "ऐप की तरह खुलता है। स्टोर से डाउनलोड नहीं।", "ایپ کی طرح کھلتی ہے۔ اسٹور سے ڈاؤن لوڈ نہیں۔")}</p></div>
            </div>
            {mode !== "ios" ? <p className="pwa-note">{T("Some phones (Xiaomi, Redmi, Poco, Oppo, Vivo) show \"Risks may exist\" for every app that is not from the Play Store. This site asks for no special permission. Tap Continue or Open and it works normally.", "कुछ फोन (Xiaomi, Redmi, Poco, Oppo, Vivo) Play Store के बाहर के हर ऐप पर \"Risks may exist\" दिखाते हैं। यह साइट कोई खास अनुमति नहीं माँगती। Continue या Open दबाएँ, सब सामान्य चलेगा।", "کچھ فون (Xiaomi, Redmi, Poco, Oppo, Vivo) Play Store سے باہر کی ہر ایپ پر \"Risks may exist\" دکھاتے ہیں۔ یہ سائٹ کوئی خاص اجازت نہیں مانگتی۔ Continue یا Open دبائیں، سب معمول کے مطابق چلے گا۔")}</p> : null}
            {mode === "ios" ? (
              <ol className="pwa-steps">
                <li><span className="n">1</span><span>{T("Tap the Share button", "Share बटन दबाएँ", "Share بٹن دبائیں")} <ShareGlyph /> {T("at the bottom of Safari.", "(Safari के नीचे)।", "(Safari کے نیچے)۔")}</span></li>
                <li><span className="n">2</span><span>{T("Scroll and tap", "नीचे स्क्रोल करें और दबाएँ", "نیچے اسکرول کریں اور دبائیں")} <b>Add to Home Screen</b>.</span></li>
                <li><span className="n">3</span><span>{T("Tap", "दबाएँ", "دبائیں")} <b>Add</b>. {T("The Earthix Property icon appears on your phone.", "Earthix Property का आइकन आपके फ़ोन पर आ जाएगा।", "Earthix Property کا آئیکن آپ کے فون پر آ جائے گا۔")}</span></li>
              </ol>
            ) : (
              <ol className="pwa-steps">
                <li><span className="n">1</span><span>{T("Open the browser menu", "ब्राउज़र का मेनू खोलें", "براؤزر کا مینو کھولیں")} <b>(⋮)</b>.</span></li>
                <li><span className="n">2</span><span>{T("Tap", "दबाएँ", "دبائیں")} <b>Install app</b> {T("or", "या", "یا")} <b>Add to Home screen</b>.</span></li>
                <li><span className="n">3</span><span>{T("Tap", "दबाएँ", "دبائیں")} <b>Install</b>. {T("The Earthix Property icon appears on your phone.", "Earthix Property का आइकन आपके फ़ोन पर आ जाएगा।", "Earthix Property کا آئیکن آپ کے فون پر آ جائے گا۔")}</span></li>
              </ol>
            )}
            {mode === "ios" ? <p className="pwa-note">{T("On iPhone this works in Safari. If you are in another app's browser, open this site in Safari first.", "iPhone में ये Safari में चलता है। किसी दूसरे ऐप के ब्राउज़र में हों तो पहले Safari में खोलें।", "iPhone میں یہ Safari میں چلتا ہے۔ کسی اور ایپ کے براؤزر میں ہوں تو پہلے Safari میں کھولیں۔")}</p> : null}
            <button type="button" className="pwa-ok" onClick={close}>{T("Got it", "समझ गया", "سمجھ گیا")}</button>
          </div>
        </div>
      )}
    </>
  );
}

export { PwaInstall };
