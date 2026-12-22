"use client";
import { applyTexts } from "@/lib/app/texts";
import { DONE_ERR, DoneCard } from "@/components/admin/AdminUi";
import React, { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LangCtx, makeT } from "@/components/core/lang";
import { LANGS, LANG_IDX, BRAND, BRAND_TAG, IMG, applyBrand } from "@/lib/app/constants";
import { applyTheme } from "@/lib/app/theme";
import { T, tr, LANG_NOW } from "@/lib/i18n";
import { getDb, saveDb, hydrateStore, loadSavedFromDevice } from "@/lib/app/store";
import { setRouter } from "@/lib/app/nav";
import { sbLogout } from "@/lib/app/backend";
import { getSupabase } from "@/lib/supabase/client";
import { looksStale, reloadOnce } from "@/lib/app/reload";
import { loadFonts } from "@/lib/app/head";
import { Navbar } from "@/components/layout/Header";
import { Footer, MeetingModal } from "@/components/pages/MorePages2";
import { EnquiryModal, Floating } from "@/components/forms/Enquiry";
import { OfflineBanner } from "@/components/layout/OfflineBanner";
import { ConsentManager } from "@/components/layout/ConsentManager";
import { PwaInstall } from "@/components/layout/PwaInstall";
import { ErrorWatch } from "@/components/layout/ErrorWatch";
import { setLocaleCookie } from "@/lib/app/consent";
import { InfoHost } from "@/components/home/Info";
import { MediaViewerHost } from "@/components/property/PropertyCard";
import { PickerHost, } from "@/components/forms/FormKit";
import { useCardFx } from "@/components/home/Ecosystem";
import { openMeeting } from "@/components/core/Logo";
import { ErrorBoundary } from "@/components/layout/ErrorBoundary";
import { HOME_ACTIVE } from "@/components/forms/hints";

const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);

// Mounts its children only after the browser is idle: less work while the page is being hydrated (lower Total Blocking Time).
function Idle({ children }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let t, id;
    const go = () => setOn(true);
    if ("requestIdleCallback" in window) id = window.requestIdleCallback(go, { timeout: 4000 }); else t = setTimeout(go, 2500);
    return () => { if (id) window.cancelIdleCallback(id); if (t) clearTimeout(t); };
  }, []);
  return on ? children : null;
}

function Inner({ lang, initial, children }) {
  const router = useRouter();
  const pathname = usePathname();
  setRouter(router);
  // New version deployed while the site / installed app was open: old script files are gone. Reload once, quietly, instead of showing an error.
  useEffect(() => {
    const onRej = (ev) => { if (looksStale(ev && ev.reason)) reloadOnce(); };
    const onErr = (ev) => { if (ev && ev.message && /ChunkLoadError|Loading chunk/i.test(ev.message)) reloadOnce(); };
    const onVis = () => { if (document.visibilityState === "visible" && "serviceWorker" in navigator) navigator.serviceWorker.getRegistration().then((r) => { if (r) r.update(); }).catch(() => {}); };
    window.addEventListener("unhandledrejection", onRej);
    window.addEventListener("error", onErr);
    document.addEventListener("visibilitychange", onVis);
    return () => { window.removeEventListener("unhandledrejection", onRej); window.removeEventListener("error", onErr); document.removeEventListener("visibilitychange", onVis); };
  }, []);
  // The server read these rows from Supabase; the in-memory store is filled before the first paint (also on the server).
  const db0 = useMemo(() => hydrateStore(initial), [initial]);
  applyBrand(db0.settings);
  applyTexts(db0.settings);
  LANG_NOW.v = lang;
  HOME_ACTIVE.v = pathname === "/" + lang;
  const [db, setDb] = useState(() => db0);
  useEffect(() => { setDb({ ...getDb() }); }, [db0]);
  const [msg, setMsg] = useState("");
  useCardFx();
  const settings = db.settings;
  const textSig = applyTexts(settings);   // admin-edited website text (Admin > Content > Website text)
  const brandKey = textSig + BRAND.join("|") + "|" + BRAND_TAG.join("|") + "|" + (IMG.logo ? IMG.logo.length : 0);
  const t = useMemo(() => makeT(lang), [lang, brandKey]);
  const setLang = useCallback((l) => {
    if (!LANGS.includes(l)) return;
    setLocaleCookie(l); // only written when the visitor agreed to preferences (DPDP)
    const rest = (window.location.pathname.split("/").slice(2).join("/"));
    startTransition(() => router.push("/" + l + (rest ? "/" + rest : "") + window.location.search));
  }, [router]);
  const ctx = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  const [done, setDone] = useState(null);
  const toast = useCallback((m) => {
    if (/\/admin(\/|$)/.test(window.location.pathname)) { setDone({ m, k: DONE_ERR.test(String(m)) ? "err" : "ok", n: Date.now() }); return; }
    setMsg(m); setTimeout(() => setMsg(""), 2600);
  }, []);
  const toggle = useCallback((id) => {
    const cur = getDb(); const s = cur.saved || [];
    cur.saved = s.includes(id) ? s.filter((x) => x !== id) : s.concat(id);
    const r = saveDb(cur); setDb({ ...cur });
    toast(r.ok ? T.savedOk[LANG_IDX[lang] ?? 0] : T.storageFull[LANG_IDX[lang] ?? 0]);
  }, [toast, lang]);
  const onBook = useCallback((p) => openMeeting(typeof p === "string" ? p : "buy"), []);

  // saved properties live on the device; the signed-in user (and admin role) comes from Supabase Auth
  useEffect(() => {
    loadSavedFromDevice(); setDb({ ...getDb() });
    const sb = getSupabase();
    const apply = async (user) => {
      const d = getDb();
      if (!user) { d.session = null; setDb({ ...d }); return; }
      let role = "user";
      try { const { data } = await sb.rpc("is_admin"); if (data === true) role = "admin"; } catch (e) { /* plain user */ }
      d.session = { role, email: user.email || "", at: Date.now() };
      setDb({ ...d });
    };
    sb.auth.getUser().then(({ data }) => apply(data && data.user)).catch(() => {});
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => { apply(session && session.user); });
    return () => { try { sub.subscription.unsubscribe(); } catch (e) { /* ignore */ } };
  }, []);
  useEffect(() => { loadFonts(lang); }, [lang]);
  // when the visitor says yes to preferences, keep the saved list that is already in memory on the device; when they say no, it was wiped by setConsent
  useEffect(() => { const f = () => { const d = getDb(); saveDb(d); setDb({ ...d }); }; window.addEventListener("pm-consent", f); return () => window.removeEventListener("pm-consent", f); }, []);
  const themeSig = JSON.stringify((settings && settings.theme) || null);
  useEffect(() => { applyTheme(settings && settings.theme); }, [themeSig]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const seg = pathname.split("/")[2] || "home";
    document.documentElement.setAttribute("data-page", seg === "properties" ? "buy" : seg);
  }, [pathname]);
  useEffect(() => { window.__pmReady = true; try { window.dispatchEvent(new Event("pm-ready")); } catch (e) { /* ignore */ } }, []);
  useEffect(() => { const f = () => setDb({ ...getDb() }); window.addEventListener("pm-db", f); return () => window.removeEventListener("pm-db", f); }, []);
  const logout = useCallback(() => {
    sbLogout(); const d = getDb(); d.session = null; saveDb(d); setDb({ ...d }); toast("Logged out");
    router.push("/" + lang);
  }, [toast, router, lang]);
  const mainRef = useRef(null);
  const saved = useMemo(() => db.saved || [], [db]);
  const app = useMemo(() => ({ lang, settings, saved, toggle, onBook, toast, db, setDb, logout, refreshData: () => router.refresh() }), [lang, settings, saved, toggle, onBook, toast, db, logout, router]);
  const isHome = pathname === "/" + lang;
  return (
    <LangCtx.Provider value={ctx}>
      <AppCtx.Provider value={app}>
        <PickerHost />
        <InfoHost settings={settings} />
        <button type="button" className="skip" onClick={() => mainRef.current && mainRef.current.focus()}>{t("skip")}</button>
        <OfflineBanner />
        <Navbar settings={settings} user={db.session} onLogout={logout} onBook={onBook} savedCount={saved.length} />
        <main id="main" ref={mainRef} tabIndex={-1} style={{ outline: "none" }}>
          <div key={pathname} className={isHome ? undefined : "pg"}>{children}</div>
        </main>
        <Footer settings={settings} />
        <MeetingModal settings={settings} toast={toast} />
        <EnquiryModal settings={settings} toast={toast} />
        <MediaViewerHost />
        <Floating settings={settings} />
        <ConsentManager />
        <Idle><PwaInstall /></Idle>
        <Idle><ErrorWatch /></Idle>
        {msg && <div className="toast" role="status">{tr(msg)}</div>}
        <DoneCard d={done} onClose={() => setDone(null)} />
      </AppCtx.Provider>
    </LangCtx.Provider>
  );
}

export default function AppShell(props) {
  return (
    <ErrorBoundary>
      <Inner {...props} />
    </ErrorBoundary>
  );
}
