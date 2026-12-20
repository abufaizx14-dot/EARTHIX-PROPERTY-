"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { pick, useLang } from "@/components/core/lang";
import { Logo } from "@/components/core/Logo";
import { tr, trEn } from "@/lib/i18n";
import { warmFonts } from "@/components/forms/FormKit";
import { Icon, WhatsAppIcon } from "@/components/core/media";
import { BRAND, LANGS, LANG_IDX, LANG_NAME, waLink } from "@/lib/app/constants";
import { useFocusTrap } from "@/components/core/hooks";
import { waText } from "@/components/layout/Misc";
import { A } from "@/components/core/A";
import { L3 } from "@/lib/app/content";



// ---------- LOGO ----------

// ---------- NAVBAR ----------
// follows the current page so the menu can mark it (hydration-safe: starts empty, fills in after mount)
function useCurRoute() {
  const [r, setR] = useState("");
  useEffect(() => {
    const f = () => setR(routeNow());
    f();
    const onClick = () => setTimeout(f, 90);
    window.addEventListener("hashchange", f); window.addEventListener("popstate", f); document.addEventListener("click", onClick, true);
    return () => { window.removeEventListener("hashchange", f); window.removeEventListener("popstate", f); document.removeEventListener("click", onClick, true); };
  }, []);
  return r;
}

function NavbarInner({ settings, user, onLogout, onBook, savedCount }) {
  const { lang, t, setLang } = useLang();
  const [menu, setMenu] = useState(false);
  const cur = useCurRoute();
  const on = (h) => (cur === h.slice(1) ? " on" : "");
  useEffect(() => {
    let raf = 0;
    const f = () => { raf = 0; document.documentElement.classList.toggle("scrolled", window.scrollY > 8); };
    const h = () => { if (!raf) raf = requestAnimationFrame(f); };
    f(); window.addEventListener("scroll", h, { passive: true });
    return () => { window.removeEventListener("scroll", h); if (raf) cancelAnimationFrame(raf); };
  }, []);
  const setDom = (on) => { ["pm-drawer", "pm-scrim"].forEach((i) => { const el = document.getElementById(i); if (el) el.classList[on ? "add" : "remove"]("shown"); }); };
  const openMenu = useCallback(() => { warmFonts(); setDom(true); setMenu(true); }, []);
  const closeMenu = useCallback(() => { setDom(false); setMenu(false); }, []);
  // tapping a menu item: the panel disappears at once (no slide-out) while the new page is already opening
  const closeNow = useCallback(() => {
    const ids = ["pm-drawer", "pm-scrim"];
    // inline style (not a class): React rewrites class names on re-render, but never touches this
    ids.forEach((i) => { const el = document.getElementById(i); if (el) { el.style.transition = "none"; el.classList.remove("shown"); } });
    setMenu(false);
    requestAnimationFrame(() => requestAnimationFrame(() => ids.forEach((i) => { const el = document.getElementById(i); if (el) el.style.transition = ""; })));
  }, []);
  const loggedIn = !!user;
  return (
    <>
    <div className="topbar">
      <div className="wrap">
        <div className="tb-l">
          <a className="tb-i" href={"tel:+91" + settings.phones[0]}><Icon name="phone" size={14} /><span dir="ltr">+91 {settings.phones[0]}</span></a>
          <span className="tb-i"><Icon name="clock" size={14} />{pick(settings.hours, lang)}</span>
          <A className="tb-i addr" href="#/contact"><Icon name="pin" size={14} /><span className="tb-t">{pick(settings.address, lang)}</span></A>
        </div>
        <div className="tb-r"><div className="tb-lang" role="group" aria-label={t("language")}>{LANGS.map((l) => <button key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => setLang(l)}>{LANG_NAME[l]}</button>)}</div></div>
      </div>
    </div>
    <header className="nav">
      <div className="wrap">
        <Logo />
        <div className="nav-r">
          <nav className="links" aria-label={tr("Primary")}>
            {[["#/buy", t("navBuy")], ["#/sell", t("navSell")], ["#/rent", t("navRent")], ["#/categories", t("navCategories")], ["#/how-it-works", t("navHow")], ["#/tools", tr("Tools")], ["#/about", tr("About")], ["#/contact", t("navContact")]].map(([h, l]) => <A key={h} className={"nl" + on(h)} href={h} aria-current={cur === h.slice(1) ? "page" : undefined}>{l}</A>)}
            <button type="button" className="btn btn-primary nav-book" onClick={onBook}>{t("bookMeeting")}</button>
            <A className="btn btn-outline" style={{ height: 40 }} href={loggedIn ? "#/dashboard" : "#/login"}>{t(loggedIn ? "dashboard" : "login")}</A>
          </nav>
          <a className="nav-call" href={"tel:+91" + settings.phones[0]} aria-label={tr("Call us")}><Icon name="phone" size={18} /></a>
          <button type="button" className="burger" aria-label={t("menu")} onClick={openMenu}><i /><i /><i /></button>
        </div>
      </div>
    </header>
    <Drawer open={menu} onClose={closeMenu} onNav={closeNow} settings={settings} user={user} onLogout={onLogout} onBook={onBook} savedCount={savedCount} />
    </>
  );
}

const Navbar = React.memo(NavbarInner);


// ---------- DRAWER (hooks first; conditional return last) ----------
// Current page path without the language prefix, e.g. "/buy" (works with path routing and with #/ routing)
function routeNow() {
  if (typeof window === "undefined") return "";
  const h = window.location.hash;
  if (h.indexOf("#/") === 0) return h.slice(1).split("?")[0] || "/";
  return window.location.pathname.replace(/^\/(en|hi|ur)(?=\/|$)/, "") || "/";
}

function Drawer({ open, onClose, onNav, settings, user, onLogout, onBook, savedCount }) {
  const { lang, setLang, t } = useLang();
  const ref = useRef(null);
  useFocusTrap(open, ref, onClose);
  const shown = open;
  const cur = open ? routeNow() : "";
  const lbl = (x) => { if (x.charAt(0) === "@") return t(x.slice(1)); const m = x.match(/^(.*?)( \(\d+\))?$/); return trEn(m[1], lang) + (m[2] || ""); };
  const isAdmin = !!(user && user.role === "admin");
  const [admSync, setAdmSync] = useState(0);
  useEffect(() => { const f = () => setAdmSync((n) => n + 1); window.addEventListener("pm-adm-sync", f); return () => window.removeEventListener("pm-adm-sync", f); }, []);
  const adm = isAdmin && typeof window !== "undefined" ? window.__pmAdm : null; // set while the admin page is open: the menu then shows the admin sections
  void admSync;
  const groups = adm ? adm.groups.map(([g, items]) => [g, items.map(([k, l, ic, n]) => [ic, "adm:" + k, l + (n ? " (" + n + ")" : "")])]) : [
    ["Explore", [["home", "#/", "Home"], ["shop", "#/buy", "Buy property"], ["users", "#/buy-request", "Share buy requirement"], ["rupee", "#/sell", "Sell property"], ["home", "#/rent", "Rent property"], ["layers", "#/categories", "Categories"], ["heart", "#/saved", "Saved" + (savedCount ? " (" + savedCount + ")" : "")]]],
    ["Services", [["calendar", "book", "Book a meeting"], ["sparkle", "#/tools", "Unit converter & EMI"], ["pin", "#/track", "Track my request"], ["check", "#/how-it-works", "@pillHow"], ["shield", "#/safety", "@pillSafe"]]],
    ["Company", [["users", "#/about", "About us"], ["shield", "#/success-stories", "Success stories"], ["mail", "#/faq", "FAQ"], ["phone", "#/contact", "Contact"]]],
  ];
  const soc = settings.socials || {};
  return (
    <div>
      <div id="pm-scrim" className={"scrim fade" + (shown ? " shown" : "")} onPointerDown={onClose} aria-hidden="true" />
      <aside id="pm-drawer" aria-hidden={!open} className={"drawer" + (shown ? " shown" : "")} ref={ref} role="dialog" aria-modal="true" aria-label={t("menu")}>
        <div className="dr-head">
          <b className="dr-title">{user ? (isAdmin ? trEn("Admin panel", lang) : trEn("Hello", lang) + (user.name ? ", " + user.name.split(" ")[0] : "")) : BRAND[LANG_IDX[lang]]}</b>
          <button type="button" className="dr-x" aria-label={t("close")} onClick={onClose}><Icon name="close" size={22} /></button>
        </div>
        <nav className="dr-nav" aria-label={t("menu")}>
        {groups.map(([title, items]) => (
          <div className="dr-grp" key={title}>
            <h5>{trEn(title, lang)}</h5>
            {items.map(([ic, href, label]) => href.indexOf("adm:") === 0
              ? <button key={href} type="button" className={"item itembtn" + (adm && adm.tab === href.slice(4) ? " on" : "")} aria-current={adm && adm.tab === href.slice(4) ? "page" : undefined} onClick={() => { adm.go(href.slice(4)); onNav(); }}><span className="dr-ic"><Icon name={ic} size={18} /></span><span className="dr-lb">{label}</span><i className="dr-go" aria-hidden="true">›</i></button>
              : href === "book"
              ? <button key={label} type="button" className="item itembtn" onClick={() => { onNav(); onBook(); }}><span className="dr-ic"><Icon name={ic} size={18} /></span><span className="dr-lb">{lbl(label)}</span><i className="dr-go" aria-hidden="true">›</i></button>
              : <A key={href} className={"item" + (cur === href.slice(1) ? " on" : "")} href={href} onClick={onNav} aria-current={cur === href.slice(1) ? "page" : undefined}><span className="dr-ic"><Icon name={ic} size={18} /></span><span className="dr-lb">{lbl(label)}</span><i className="dr-go" aria-hidden="true">›</i></A>)}
          </div>
        ))}
        </nav>
        <h5 className="dlang">{t("language")}</h5>
        <div className="lsw">{LANGS.map((l) => <button key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => setLang(l)}>{LANG_NAME[l]}</button>)}</div>
        {adm ? (
          <div className="dr-acards">
            <button type="button" className="dr-ac dr-ac-main" onClick={() => { adm.go("ct"); onNav(); }}>
              <span className="dr-ac-ic"><Icon name="sparkle" size={22} /></span>
              <span className="dr-ac-tx"><b>{L3(lang, "Website Editor", "वेबसाइट एडिटर", "ویب سائٹ ایڈیٹر")}</b><small>{L3(lang, "Change photos, notices, videos and text", "फ़ोटो, सूचना, वीडियो और टेक्स्ट बदलें", "تصاویر، نوٹس، ویڈیو اور متن بدلیں")}</small></span>
              <i className="dr-go" aria-hidden="true">›</i>
            </button>
            <A className="dr-ac" href="#/" onClick={onClose}>
              <span className="dr-ac-ic"><Icon name="home" size={22} /></span>
              <span className="dr-ac-tx"><b>{L3(lang, "View Website", "वेबसाइट देखें", "ویب سائٹ دیکھیں")}</b><small>{L3(lang, "Open the public website", "पब्लिक वेबसाइट खोलें", "پبلک ویب سائٹ کھولیں")}</small></span>
              <i className="dr-go" aria-hidden="true">›</i>
            </A>
            <button type="button" className="dr-ac dr-ac-out" onClick={() => { onClose(); onLogout(); }}>
              <span className="dr-ac-ic"><Icon name="lock" size={22} /></span>
              <span className="dr-ac-tx"><b>{L3(lang, "Log out", "लॉग आउट", "لاگ آؤٹ")}</b><small>{L3(lang, "Sign out of this panel", "इस पैनल से साइन आउट करें", "اس پینل سے سائن آؤٹ کریں")}</small></span>
            </button>
          </div>
        ) : (
          <>
        <div className="drawer-foot">
          {user ? (
            isAdmin ? (
              <div className="dr-acards" style={{ padding: 0 }}>
                <A className="dr-ac dr-ac-main" href="#/admin" onClick={onClose}>
                  <span className="dr-ac-ic"><Icon name="sparkle" size={22} /></span>
                  <span className="dr-ac-tx"><b>{L3(lang, "Admin panel", "एडमिन पैनल", "ایڈمن پینل")}</b><small>{L3(lang, "Leads, listings and website editor", "लीड, लिस्टिंग और वेबसाइट एडिटर", "لیڈز، لسٹنگ اور ویب سائٹ ایڈیٹر")}</small></span>
                  <i className="dr-go" aria-hidden="true">›</i>
                </A>
                <button type="button" className="dr-ac dr-ac-out" onClick={() => { onClose(); onLogout(); }}>
                  <span className="dr-ac-ic"><Icon name="lock" size={22} /></span>
                  <span className="dr-ac-tx"><b>{L3(lang, "Log out", "लॉग आउट", "لاگ آؤٹ")}</b><small>{L3(lang, "Sign out of this device", "इस डिवाइस से साइन आउट करें", "اس ڈیوائس سے سائن آؤٹ کریں")}</small></span>
                </button>
              </div>
            ) : (
            <div style={{ display: "grid", gap: 10 }}>
              <A className="btn btn-primary" href="#/dashboard" onClick={onClose}>{t("dashboard")}</A>
              <button type="button" className="btn btn-outline" onClick={() => { onClose(); onLogout(); }}>{trEn("Logout", lang)}</button>
            </div>)
          ) : <A className="btn btn-outline" href="#/login" onClick={onClose}>{trEn("Login / Register", lang)}</A>}
          <div>{pick(settings.address, lang)}</div>
          <div>{pick(settings.hours, lang)}</div>
          <div dir="ltr">{settings.phones.map((n) => <A key={n} href={"tel:+91" + n} style={{ marginInlineEnd: 10 }}>{n}</A>)}</div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>{[["Facebook", soc.facebook], ["Instagram", soc.instagram], ["YouTube", soc.youtube]].filter(([, u]) => u).map(([n, u]) => <A key={n} href={u} target="_blank" rel="noopener noreferrer" style={{ color: "var(--teal)", fontWeight: 600 }}>{n}</A>)}</div>
          <div><A href="#/legal?tab=privacy" onClick={onClose}>{tr("Privacy")}</A> · <A href="#/legal?tab=terms" onClick={onClose}>{tr("Terms")}</A> · <A href="#/legal?tab=cookies" onClick={onClose}>{tr("Cookies")}</A> · <A href="#/legal?tab=disclaimer" onClick={onClose}>{tr("Disclaimer")}</A></div>
        </div>
        <div className="dr-cta">
          <button type="button" className="btn btn-primary" onClick={() => { onClose(); onBook(); }}>{t("bookMeeting")}</button>
          <A className="btn btn-wa" href={waLink(settings.whatsapp, waText("general", {}, lang))} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={18} />{t("whatsapp")}</A>
        </div>
          </>
        )}
      </aside>
    </div>
  );
}

export { Drawer, Navbar, NavbarInner };
