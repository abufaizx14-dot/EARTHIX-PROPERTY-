"use client";
import React, { useCallback, useRef, useState } from "react";
import { pick, useLang } from "@/components/core/lang";
import { Logo } from "@/components/core/Logo";
import { tr, trEn } from "@/lib/i18n";
import { warmFonts } from "@/components/forms/FormKit";
import { Icon, WhatsAppIcon } from "@/components/core/media";
import { BRAND, LANGS, LANG_CODE, LANG_IDX, LANG_NAME, waLink } from "@/lib/app/constants";
import { useFocusTrap } from "@/components/core/hooks";
import { waText } from "@/components/layout/Misc";
import { A } from "@/components/core/A";



// ---------- LOGO ----------

// ---------- NAVBAR ----------
function NavbarInner({ settings, user, onLogout, onBook, savedCount }) {
  const { lang, setLang, t } = useLang();
  const [langOpen, setLangOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const setDom = (on) => { ["pm-drawer", "pm-scrim"].forEach((i) => { const el = document.getElementById(i); if (el) el.classList[on ? "add" : "remove"]("shown"); }); };
  const openMenu = useCallback(() => { setDom(true); setMenu(true); }, []);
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
    <header className="nav">
      <div className="wrap">
        <Logo />
        <div className="nav-r">
          <nav className="links" aria-label={tr("Primary")}>
            <A href="#/buy">{t("navBuy")}</A><A href="#/sell">{t("navSell")}</A><A href="#/rent">{t("navRent")}</A>
            <A href="#/categories">{t("navCategories")}</A><A href="#/how-it-works">{t("navHow")}</A>
            <A href="#/tools">{tr("Tools")}</A><A href="#/about">{tr("About")}</A>
            <A href="#/contact">{t("navContact")}</A>
            <A className="btn btn-outline" style={{ height: 40 }} href={loggedIn ? "#/dashboard" : "#/login"}>{t(loggedIn ? "dashboard" : "login")}</A>
          </nav>
          <button type="button" className="langbtn" aria-label={t("language")} aria-expanded={langOpen} aria-haspopup="menu" onClick={() => { warmFonts(); setLangOpen((v) => !v); }}>
            <Icon name="globe" size={16} />{LANG_CODE[lang]}
          </button>
          {langOpen && (
            <div className="langmenu" role="menu">
              {LANGS.map((l) => (
                <button key={l} type="button" role="menuitem" lang={l} onClick={() => { setLangOpen(false); setLang(l); }}>{LANG_NAME[l]}</button>
              ))}
            </div>
          )}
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
function Drawer({ open, onClose, onNav, settings, user, onLogout, onBook, savedCount }) {
  const { lang, setLang, t } = useLang();
  const ref = useRef(null);
  useFocusTrap(open, ref, onClose);
  const shown = open;
  const lbl = (x) => { const m = x.match(/^(.*?)( \(\d+\))?$/); return trEn(m[1], lang) + (m[2] || ""); };
  const isAdmin = !!(user && user.role === "admin");
  const groups = [
    ["Explore", [["home", "#/", "Home"], ["shop", "#/buy", "Buy property"], ["users", "#/buy-request", "Share buy requirement"], ["rupee", "#/sell", "Sell property"], ["home", "#/rent", "Rent property"], ["layers", "#/categories", "Categories"], ["heart", "#/saved", "Saved" + (savedCount ? " (" + savedCount + ")" : "")]]],
    ["Services", [["calendar", "book", "Book a meeting"], ["sparkle", "#/tools", "Unit converter & EMI"], ["pin", "#/track", "Track my request"], ["check", "#/how-it-works", "How it works"]]],
    ["Company", [["users", "#/about", "About us"], ["shield", "#/success-stories", "Success stories"], ["mail", "#/faq", "FAQ"], ["phone", "#/contact", "Contact"]]],
  ];
  const soc = settings.socials || {};
  return (
    <div>
      <div id="pm-scrim" className={"scrim fade" + (shown ? " shown" : "")} onPointerDown={onClose} aria-hidden="true" />
      <aside id="pm-drawer" aria-hidden={!open} className={"drawer" + (shown ? " shown" : "")} ref={ref} role="dialog" aria-modal="true" aria-label={t("menu")}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 8px 0 20px" }}>
          <b style={{ color: "var(--ink)" }}>{user ? (isAdmin ? trEn("Admin panel", lang) : trEn("Hello", lang) + (user.name ? ", " + user.name.split(" ")[0] : "")) : BRAND[LANG_IDX[lang]]}</b>
          <button type="button" className="burger" aria-label={t("close")} onClick={onClose}><Icon name="close" size={24} /></button>
        </div>
        {groups.map(([title, items]) => (
          <div key={title}>
            <h5>{trEn(title, lang)}</h5>
            {items.map(([ic, href, label]) => href === "book"
              ? <button key={label} type="button" className="item itembtn" onClick={() => { onNav(); onBook(); }}><Icon name={ic} />{lbl(label)}</button>
              : <A key={href} className="item" href={href} onClick={onNav}><Icon name={ic} />{lbl(label)}</A>)}
          </div>
        ))}
        <h5>{t("language")}</h5>
        <div className="lsw">{LANGS.map((l) => <button key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => setLang(l)}>{LANG_NAME[l]}</button>)}</div>
        <div className="drawer-foot">
          <button type="button" className="btn btn-primary" onClick={() => { onClose(); onBook(); }}>{t("bookMeeting")}</button>
          <A className="btn btn-wa" href={waLink(settings.whatsapp, waText("general", {}, lang))} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={18} />{t("whatsapp")}</A>
          {user ? (
            <div style={{ display: "grid", gap: 10 }}>
              <A className="btn btn-primary" href={isAdmin ? "#/admin" : "#/dashboard"} onClick={onClose}>{isAdmin ? trEn("Admin panel", lang) : t("dashboard")}</A>
              <button type="button" className="btn btn-outline" onClick={() => { onClose(); onLogout(); }}>{trEn("Logout", lang)}</button>
            </div>
          ) : <A className="btn btn-outline" href="#/login" onClick={onClose}>{trEn("Login / Register", lang)}</A>}
          <div>{pick(settings.address, lang)}</div>
          <div>{pick(settings.hours, lang)}</div>
          <div dir="ltr">{settings.phones.map((n) => <A key={n} href={"tel:+91" + n} style={{ marginInlineEnd: 10 }}>{n}</A>)}</div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>{[["Facebook", soc.facebook], ["Instagram", soc.instagram], ["YouTube", soc.youtube]].filter(([, u]) => u).map(([n, u]) => <A key={n} href={u} target="_blank" rel="noopener noreferrer" style={{ color: "var(--teal)", fontWeight: 600 }}>{n}</A>)}</div>
          <div><A href="#/legal?tab=privacy" onClick={onClose}>{tr("Privacy")}</A> · <A href="#/legal?tab=terms" onClick={onClose}>{tr("Terms")}</A> · <A href="#/legal?tab=cookies" onClick={onClose}>{tr("Cookies")}</A> · <A href="#/legal?tab=disclaimer" onClick={onClose}>{tr("Disclaimer")}</A></div>
        </div>
      </aside>
    </div>
  );
}

export { Drawer, Navbar, NavbarInner };
