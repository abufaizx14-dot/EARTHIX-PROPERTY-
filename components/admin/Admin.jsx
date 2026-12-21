"use client";
import { isSample } from "@/lib/app/sample";
import React, { useEffect, useRef, useState } from "react";
import { REMOTE, adminPatch, loadAdminData, pushPublicChanges, sbAdminLogin, sbLogout } from "@/lib/app/backend";
import { svc } from "@/components/home/Info";
import { MOBILE_RE, cleanMobile, ymdLocal } from "@/lib/app/helpers";
import { BLOCKS, BLOCKS_FILTER, BRAND, BRAND_DEFAULT, BRAND_TAG, BRAND_TAG_DEFAULT, CATEGORIES, LANGS, LANG_NAME, UNITS, WHATSAPP_NUMBER, catName, fmtINR, waLink, MAP_URL } from "@/lib/app/constants";
import { DOCS, Err, Field, PURPOSES, STAGES } from "@/components/forms/Meeting";
import { Icon, WhatsAppIcon } from "@/components/core/media";
import { getDb, saveDb } from "@/lib/app/store";
import { T, tr } from "@/lib/i18n";
import { debounced } from "@/lib/app/backend";
import { PageHead } from "@/components/pages/PropertyPages";
import { importBackup } from "@/lib/app/store";
import { SEED_PROPERTIES, SEED_REVIEWS, SHAYARI, getFounder } from "@/lib/app/seed";
import { PickBtn, detailKind, detailLines } from "@/components/forms/FormKit";
import { MediaAdmin, hasExactMap, propVideos, realImages, safeUrl } from "@/components/property/PropertyMedia";
import { AdminLocations } from "@/components/admin/AdminLocations";
import { AdminPlacements } from "@/components/admin/AdminPlacements";
import { PROP_DESC } from "@/lib/app/content";
import { RvAvatar, rvRating } from "@/components/home/Reviews";
import { navigate } from "@/lib/app/nav";
import { guardWait } from "@/lib/adminGuard";
import { AdminRentListings } from "@/components/admin/AdminRent";
import { A } from "@/components/core/A";
import { PrivacyAdmin } from "@/components/admin/PrivacyAdmin";
import { allProps, allReviews } from "@/lib/app/live";
import { ImgDrop } from "@/components/admin/ImgDrop";
import { AdmSub } from "@/components/admin/AdminUi";
import { AdminTexts } from "@/components/admin/AdminTexts";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { ThemePicker } from "@/components/admin/ThemePicker";
import { themeClean } from "@/lib/app/theme";
import { HERO_DEFAULT, HERO_THEMES, heroList } from "@/components/home/HomeSections";



// ---------- ADMIN ----------
const ADMIN = null; // no credentials live in the front end: admin signs in with Supabase Auth

const csvCell = (v) => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';

function toCsv(rows) {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]);
  return [keys.join(",")].concat(rows.map((r) => keys.map((k) => csvCell(r[k])).join(","))).join("\n");
}

// ---------- OFFICE ADDRESS AND MAP: one place to change the address (3 languages) and the map pin, with a live map preview ----------
function AddressPanel({ f, set }) {
  const pin = f.mapPin.trim() || f.address.trim();
  const [q, setQ] = useState(pin);
  useEffect(() => { const h = setTimeout(() => setQ(pin), 600); return () => clearTimeout(h); }, [pin]);
  const src = "https://maps.google.com/maps?q=" + encodeURIComponent(q || "Saharsa Bihar") + "&z=16&output=embed";
  const link = /^https?:\/\//i.test(f.map.trim()) ? f.map.trim() : "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(pin);
  return (
    <div className="adr">
      <h4>Office address and map</h4>
      <p>Shown in the footer, Contact page, meeting pop-up, WhatsApp messages and search results. Fill the English address; Hindi and Urdu use the English one when left empty.</p>
      <Field id="st-address" label="Address (English)"><textarea id="st-address" className="inp" style={{ height: 76, padding: 12 }} value={f.address} onChange={set("address")} /></Field>
      <Field id="st-addressHi" label="Address (Hindi)"><textarea id="st-addressHi" className="inp" style={{ height: 76, padding: 12 }} value={f.addressHi} onChange={set("addressHi")} /></Field>
      <Field id="st-addressUr" label="Address (Urdu)"><textarea id="st-addressUr" className="inp" dir="rtl" style={{ height: 76, padding: 12 }} value={f.addressUr} onChange={set("addressUr")} /></Field>
      <Field id="st-mapPin" label="Map pin" hint="A Plus Code (like MJQV+9V2 Kusmhi) or a place name that Google Maps understands. Empty = the English address is used."><input id="st-mapPin" className="inp" dir="ltr" value={f.mapPin} onChange={set("mapPin")} /></Field>
      <Field id="st-map" label="Map link (optional)" hint="Paste a Google Maps share link only if you want Get Directions to open it instead of the pin."><input id="st-map" className="inp" dir="ltr" value={f.map} onChange={set("map")} placeholder="https://maps.app.goo.gl/..." /></Field>
      <div className="adr-prev"><iframe title="Map preview" src={src} loading="lazy" referrerPolicy="no-referrer-when-downgrade" /></div>
      <a className="btn btn-outline" href={link} target="_blank" rel="noopener noreferrer">Test in Google Maps ↗</a>
    </div>
  );
}

function SettingsForm({ settings, onSave }) {
  const [f, setF] = useState({ whatsapp: settings.whatsapp, phones: settings.phones.join(", "), hours: settings.hours[0], hoursHi: settings.hours[1], hoursUr: settings.hours[2], address: settings.address[0], addressHi: settings.address[1], addressUr: settings.address[2], email: settings.email, map: /maps\/search\/\?api=1&query=/.test(settings.map || "") ? "" : (settings.map || ""), mapPin: settings.mapPin || "", sqftPerKatha: settings.sqftPerKatha, commission: settings.commission, demoYoutubeUrl: settings.demoYoutubeUrl || "", facebook: settings.socials.facebook || "", instagram: settings.socials.instagram || "", youtube: settings.socials.youtube || "", x: settings.socials.x || "", linkedin: settings.socials.linkedin || "", telegram: settings.socials.telegram || "", theme: themeClean(settings.theme), sbEn: svc("badge", "en"), sbHi: svc("badge", "hi"), sbUr: svc("badge", "ur"), snEn: svc("note", "en"), snHi: svc("note", "hi"), snUr: svc("note", "ur") });
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const save = (e) => {
    e.preventDefault();
    const phones = f.phones.split(",").map((x) => x.trim()).filter((x) => MOBILE_RE.test(x));
    if (!phones.length) { onSave(null, "Enter at least one valid 10-digit phone."); return; }
    if (!(Number(f.sqftPerKatha) > 0)) { onSave(null, "Sq ft per Katha must be above 0."); return; }
    const mapLink = f.map.trim();
    if (mapLink && !/^https?:\/\//i.test(mapLink)) { onSave(null, "Map link must start with https://"); return; }
    const pinText = f.mapPin.trim() || f.address.trim();
    const mapOut = mapLink || (pinText ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(pinText) : MAP_URL);
    onSave({ whatsapp: f.whatsapp.replace(/\D/g, "") || WHATSAPP_NUMBER, phones, hours: [f.hours.trim(), f.hoursHi.trim() || f.hours.trim(), f.hoursUr.trim() || f.hours.trim()], address: [f.address.trim(), f.addressHi.trim() || f.address.trim(), f.addressUr.trim() || f.address.trim()], email: f.email, map: mapOut, mapPin: f.mapPin.trim(), sqftPerKatha: Number(f.sqftPerKatha), commission: Number(f.commission), demoYoutubeUrl: f.demoYoutubeUrl, theme: themeClean(f.theme), socials: { whatsapp: waLink(f.whatsapp.replace(/\D/g, "") || WHATSAPP_NUMBER), facebook: f.facebook, instagram: f.instagram, youtube: f.youtube, x: f.x, linkedin: f.linkedin, telegram: f.telegram }, service: { badge: [f.sbEn.trim(), f.sbHi.trim(), f.sbUr.trim()], note: [f.snEn.trim(), f.snHi.trim(), f.snUr.trim()] } });
  };
  const F = (k, label, extra) => <Field id={"st-" + k} label={label}><input id={"st-" + k} className="inp" value={f[k]} onChange={set(k)} {...(extra || {})} /></Field>;
  return (
    <form className="card" onSubmit={save} noValidate>
      <ThemePicker value={f.theme} onChange={(th) => setF((s) => ({ ...s, theme: th }))} />
      {F("whatsapp", "WhatsApp number (with 91)", { dir: "ltr" })}{F("phones", "Phones (comma separated)", { dir: "ltr" })}{F("hours", "Hours (English)")}{F("hoursHi", "Hours (Hindi)")}{F("hoursUr", "Hours (Urdu)", { dir: "rtl" })}<AddressPanel f={f} set={set} />{F("email", "Email", { dir: "ltr" })}
      {F("sqftPerKatha", "Sq ft per Katha (confirm with local amin)", { inputMode: "decimal", dir: "ltr" })}{F("commission", "Commission %", { inputMode: "decimal", dir: "ltr" })}{F("demoYoutubeUrl", "Demo YouTube URL", { dir: "ltr" })}{F("facebook", "Facebook URL", { dir: "ltr" })}{F("instagram", "Instagram URL", { dir: "ltr" })}{F("youtube", "YouTube URL", { dir: "ltr" })}{F("x", "X (Twitter) URL", { dir: "ltr" })}{F("linkedin", "LinkedIn URL", { dir: "ltr" })}{F("telegram", "Telegram URL", { dir: "ltr" })}
      <h3 className="ct" style={{ marginBottom: 4 }}>Service area message</h3>
      <p className="hint">Shown on the Home hero, Areas We Serve, FAQ and footer. Change it when you open a new district or state.</p>
      {[["sbEn", "Short badge (English)", false], ["sbHi", "Short badge (Hindi)", false], ["sbUr", "Short badge (Urdu)", false], ["snEn", "Message (English)", true], ["snHi", "Message (Hindi)", true], ["snUr", "Message (Urdu)", true]].map(([k, l, long]) => <Field key={k} id={"st-" + k} label={l}>{long ? <textarea id={"st-" + k} className="inp" style={{ height: 96, padding: 12 }} maxLength={260} value={f[k]} onChange={set(k)} /> : <input id={"st-" + k} className="inp" maxLength={48} value={f[k]} onChange={set(k)} />}</Field>)}
      <div className="adm-savebar"><button type="submit" className="btn btn-primary" style={{ width: "100%" }}>Save settings</button></div>
    </form>
  );
}

// ---------- ADMIN DASHBOARD HELPERS ----------
function AdminCountUp({ to }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const n = Number(to) || 0; let raf = 0, t0 = 0;
    const step = (t) => { if (!t0) t0 = t; const p = Math.min(1, (t - t0) / 700); setV(Math.round(n * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{v}</>;
}

const ADM_TAB_ICON = { ov: "layers", rq: "users", en: "mail", mt: "calendar", pr: "home", rv: "heart", br: "sparkle", fd: "shield", ct: "globe", pl: "layers", lc: "pin", ms: "phone", pv: "shield", st: "lock", bk: "arrow" };

const stageCls = (n) => "st" + Math.min(5, Math.max(0, Number(n) || 0));

const fmtAt = (at) => (at ? new Date(at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "");

function AdmEmpty({ icon, text }) {
  return <div className="adm-empty"><span className="tile adm-tile"><Icon name={icon} size={24} /></span><p>{text}</p></div>;
}

function AdmContact({ mobile, msg }) {
  if (!mobile) return null;
  return (
    <div className="adm-act">
      <A className="btn btn-wa" href={waLink("91" + mobile, msg)} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={16} />WhatsApp</A>
      <A className="btn btn-outline" href={"tel:+91" + mobile}><Icon name="phone" size={16} />Call</A>
    </div>
  );
}

function AdmList({ items, render, empty, icon, haystack, statusOf }) {
  const [q, setQ] = useState(""), [st, setSt] = useState("all");
  const stOf = statusOf || ((x) => Number(x.status) || 0);
  const needle = q.trim().toLowerCase();
  const list = items.filter((x) => (st === "all" || stOf(x) === Number(st)) && (!needle || haystack(x).toLowerCase().includes(needle)));
  const chips = [["all", "All", items.length]].concat(STAGES.map((s, k) => [String(k), s, items.filter((x) => stOf(x) === k).length]));
  return (
    <div>
      <div className="adm-filter">
        <input className="inp" type="search" placeholder="Search name, mobile, ID or place" aria-label="Search" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="adm-chips">{chips.map(([v, l, n]) => <button type="button" key={v} className={"adm-chip" + (st === v ? " on" : "")} aria-pressed={st === v} onClick={() => setSt(v)}>{l}<em>{n}</em></button>)}</div>
        <small className="adm-count">Showing {list.length} of {items.length}</small>
      </div>
      {list.length ? list.map((x, i) => render(x, Math.min(i, 8))) : <AdmEmpty icon={icon} text={items.length ? "Nothing matches this search or filter." : empty} />}
    </div>
  );
}

// While the admin page is open it hands its section list to the website menu (the burger), which then shows the admin sections instead of the website links.
function AdmPublish({ groups, tab, go }) {
  const ref = useRef(go); ref.current = go;
  useEffect(() => {
    window.__pmAdm = { groups, tab, go: (k) => ref.current(k) };
    try { window.dispatchEvent(new Event("pm-adm-sync")); } catch (e) { /* ignore */ }
  });
  useEffect(() => () => { window.__pmAdm = null; try { window.dispatchEvent(new Event("pm-adm-sync")); } catch (e) { /* ignore */ } }, []);
  return null;
}
// After the admin signs in, open the admin panel with a full page load: the server then sees the new sign-in cookie at once
// (a soft navigation could reuse an older cached answer and show the public website instead).
function goAdmin() {
  try { const l = window.location.pathname.split("/")[1]; window.location.replace("/" + (LANGS.indexOf(l) >= 0 ? l : "en") + "/admin"); }
  catch (e) { navigate("#/admin"); }
}
function AdminPage({ db, setDb, toast }) {
  const [tab, setTab0] = useState("ov");
  const setTab = (k) => { setTab0(k); try { window.scrollTo({ top: 0 }); } catch (e) { /* ignore */ } };
  const [m, setM] = useState(""), [pw, setPw] = useState(""), [otp, setOtp] = useState(""), [err, setErr] = useState("");
  const [bk, setBk] = useState("");
  const [em, setEm] = useState(""), [abusy, setAbusy] = useState(false);
  const [lockUntil, setLockUntil] = useState(0), [nowT, setNowT] = useState(Date.now()), [info, setInfo] = useState("");
  useEffect(() => {
    if (!lockUntil) return undefined;
    const id = setInterval(() => { const n = Date.now(); setNowT(n); if (n >= lockUntil) { setLockUntil(0); setInfo("Login is open again. You have 1 try."); } }, 1000);
    return () => clearInterval(id);
  }, [lockUntil]);
  const lockLeft = lockUntil ? Math.max(0, Math.ceil((lockUntil - nowT) / 1000)) : 0;
  const onEmail = () => { setErr(""); };   // the server keeps the count, so there is nothing to look up before Login is pressed
  const loaded = useRef(false);
  const isAdmin = !!(db.session && db.session.role === "admin");
  const commit = (fn) => {
    const d = getDb(); fn(d); const saved = saveDb(d).ok; if (!saved) toast(T.storageFull[0]); setDb({ ...d });
    // every change is sent to the server (also if the first load was slow); a failed send is retried and the reason is shown
    if (REMOTE) debounced("pub", () => { const send = (n) => pushPublicChanges().then((e) => { if (!e) { toast("Saved on the server ✓"); return; } if (n < 2) { setTimeout(() => send(n + 1), 1500); return; } toast("NOT saved on the server (" + (e.status ? e.status + " " : "") + String(e.message || "error").slice(0, 90) + "). Do not close this page; change something again to retry."); }); send(0); }, 300);
    return saved;
  };
  useEffect(() => {
    if (!REMOTE || !isAdmin) return undefined;
    const flush = () => { if (document.visibilityState === "hidden") pushPublicChanges(); };
    document.addEventListener("visibilitychange", flush);
    let dead = false;
    loadAdminData().then((d) => { if (!dead) { loaded.current = true; setDb({ ...d }); } }).catch(() => { if (!dead) toast("Could not load the latest data from the server."); });
    return () => { dead = true; document.removeEventListener("visibilitychange", flush); };
  }, [isAdmin]);
  if (!isAdmin) {
    const login = (e) => {
      e.preventDefault();
      if (lockLeft || abusy) return;
      if (!em.trim() || !pw) { setErr("Enter your admin email and password."); return; }
      setAbusy(true); setErr(""); setInfo("");
      sbAdminLogin(em.trim(), pw).then((u) => { setAbusy(false); commit((d) => { d.session = { role: "admin", email: (u && u.email) || em.trim(), at: Date.now() }; }); goAdmin(); }).catch((er) => {
        setAbusy(false); setPw("");
        if (er && (er.code === "locked" || er.code === "rate_limit")) { const n = Date.now(); setNowT(n); setLockUntil(n + Math.max(1, er.retryAfter || 60) * 1000); }
        else if (er && er.code === "invalid") setErr("Wrong email or password. " + (er.triesLeft === 1 ? "1 try left." : er.triesLeft + " tries left."));
        else setErr("Could not reach the server. Check your internet and try again.");
      });
    };
    return (
      <div className="wrap adm" style={{ maxWidth: 420, paddingBottom: 48 }}>
        <PageHead pill="Admin" plain="Admin " hl="login." />
          <form className="card adm-logincard" onSubmit={login} noValidate><div className="adm-lhead"><span className="tile adm-tile"><Icon name="lock" size={24} /></span><div><b>Admin sign in</b><small>Email and password. Only for authorised staff</small></div></div>
            {lockLeft ? <div className="adm-lock" role="alert" aria-live="polite"><b>Login locked</b><span>Too many wrong tries. Try again in</span><strong className="adm-lock-t">{guardWait(lockLeft)}</strong><small>This protects the admin account. After a lock you get 1 try; a wrong one makes the next lock longer (30 min, 1 hour, then 24 hours).</small></div> : (info ? <div className="adm-info" role="status">{info}</div> : null)}
            <Field id="a-email" label="Admin email"><input id="a-email" className="inp" dir="ltr" type="email" autoComplete="username" disabled={!!lockLeft} value={em} onChange={(e) => { setEm(e.target.value); onEmail(e.target.value); }} /></Field>
            <Field id="a-pw" label="Password"><input id="a-pw" className="inp" dir="ltr" type="password" autoComplete="current-password" disabled={!!lockLeft} value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
            <Err m={err} /><button type="submit" disabled={abusy || !!lockLeft} className="btn btn-primary" style={{ width: "100%", marginTop: 14 }}>{lockLeft ? "Locked · " + guardWait(lockLeft) : abusy ? "Signing in…" : "Login"}</button>
          </form>
      </div>
    );
  }
  const reqs = db.requests || [], mts = db.meetings || [], enqs = db.enquiries || [];
  const dupKey = (r) => r.mobile + r.category + r.block;
  const dupCount = {}; reqs.forEach((r) => { dupCount[dupKey(r)] = (dupCount[dupKey(r)] || 0) + 1; });
  const setReq = (id, patch) => {
    if (patch && patch.status != null) toast("Status updated");
    commit((d) => { d.requests = d.requests.map((r) => (r.id === id ? { ...r, ...patch } : r)); });
    if (REMOTE) debounced("rq:" + id, () => { const r = (getDb().requests || []).find((x) => x.id === id); if (r) adminPatch("requests", id, { status: Number(r.status) || 0, commission: r.commission === "" || r.commission == null || isNaN(Number(r.commission)) ? null : Number(r.commission), follow_up: r.followUp || null, admin_notes: r.adminNotes || "" }).catch(() => toast("Could not update the server.")); });
  };
  const setMt = (id, patch) => {
    if (patch && patch.status != null) toast("Status updated");
    commit((d) => { d.meetings = d.meetings.map((r) => (r.id === id ? { ...r, ...patch } : r)); });
    if (REMOTE) debounced("mt:" + id, () => { const r = (getDb().meetings || []).find((x) => x.id === id); if (r) adminPatch("meetings", id, { status: Number(r.status) || 0 }).catch(() => toast("Could not update the server.")); });
  };
  const setEn = (id, patch) => {
    if (patch && patch.status != null) toast("Status updated");
    commit((d) => { d.enquiries = (d.enquiries || []).map((r) => (r.id === id ? { ...r, ...patch } : r)); });
    if (REMOTE) debounced("en:" + id, () => { const r = (getDb().enquiries || []).find((x) => x.id === id); if (r) adminPatch("enquiries", id, { status: Number(r.status) || 0 }).catch(() => toast("Could not update the server.")); });
  };
  const exportJson = () => { const d = { ...getDb() }; delete d.session; const txt = JSON.stringify(d, null, 2); setBk(txt); try { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt], { type: "application/json" })); a.download = "earthix-property-backup.json"; a.click(); } catch (e) { /* copy from the box instead */ } };
  const exportCsv = () => { const txt = toCsv(reqs); setBk(txt || "No requests yet."); try { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt], { type: "text/csv" })); a.download = "requests.csv"; a.click(); } catch (e) { /* copy from the box instead */ } };
  const importJson = () => { try { const nd = importBackup(bk); if (!saveDb(nd).ok) { toast(T.storageFull[0]); return; } setDb({ ...nd }); toast("Backup imported. Please login again."); } catch (e) { toast("Invalid backup file."); } };
  const logout = () => { sbLogout(); commit((d) => { d.session = null; }); };
  const todayYmd = ymdLocal(new Date());
  const newReqs = reqs.filter((r) => !r.status).length, newEnqs = enqs.filter((r) => !r.status).length;
  const dueFollow = reqs.filter((r) => r.followUp && r.followUp <= todayYmd && (Number(r.status) || 0) < 5).length;
  const dupGroups = Object.keys(dupCount).filter((k) => dupCount[k] > 1).length;
  const propsAll = db.properties || SEED_PROPERTIES;
  const stageN = STAGES.map((s, k) => reqs.filter((r) => (Number(r.status) || 0) === k).length);
  const maxStage = Math.max(1, ...stageN);
  const buyN = reqs.filter((r) => r.type === "buy").length, sellN = reqs.length - buyN;
  const recent = [].concat(
    reqs.map((r) => ({ k: "Request", ic: "users", tab: "rq", id: r.id, name: r.name, mobile: r.mobile, at: r.at || 0 })),
    enqs.map((r) => ({ k: "Enquiry", ic: "mail", tab: "en", id: r.id, name: r.name, mobile: r.mobile, at: r.at || 0 })),
    mts.map((r) => ({ k: "Meeting", ic: "calendar", tab: "mt", id: r.id, name: r.name, mobile: r.mobile, at: r.at || 0 }))
  ).sort((a, b) => b.at - a.at).slice(0, 6);
  const badge = { rq: newReqs, en: newEnqs, pv: (db.privacyRequests || []).filter((x) => !x.status).length };
  const tabs = [["ov", "Overview"], ["rq", "Requests"], ["en", "Enquiries"], ["mt", "Meetings"], ["pr", "Properties"], ["rl", "Rent listings"], ["rv", "Reviews"], ["br", "Brand & Logo"], ["fd", "Founder"], ["ct", "Content"], ["pl", "Placements"], ["lc", "Locations"], ["ms", "Messages"], ["pv", "Privacy requests"], ["st", "Settings"], ["bk", "Backup"]];
  const GROUPS = [["Overview", ["ov"]], ["Leads", ["rq", "en", "mt"]], ["Catalogue", ["pr", "rl", "rv", "lc"]], ["Website", ["br", "fd", "ct", "pl", "ms"]], ["System", ["pv", "st", "bk"]]];
  const tabLabel = {}; tabs.forEach(([k, l]) => { tabLabel[k] = l; });
  const loc = (r) => [r.village, r.panchayat, r.block, r.district].filter(Boolean).join(", ") || r.block;
  const hello = (r, what) => "Hello " + r.name + ", this is " + BRAND[0] + " about your " + what + ".";
  return (
    <div className="wrap adm adm2" style={{ paddingBottom: 48 }}>
      <div className="adm-shell">
        <div className="adm-main">
          <AdmPublish tab={tab} go={setTab} groups={GROUPS.map(([g, keys]) => [g, keys.filter((k) => tabLabel[k]).map((k) => [k, tabLabel[k], ADM_TAB_ICON[k] || "layers", badge[k] || 0])])} />
          <header className="adm-top">
            <div className="adm-ttx"><h1>{tabLabel[tab]}</h1><p>{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</p></div>
          </header>
          <div className="adm-body" key={tab}>
      {tab === "ov" && <AdminDashboard db={db} reqs={reqs} enqs={enqs} mts={mts} propsAll={propsAll} newReqs={newReqs} newEnqs={newEnqs} dueFollow={dueFollow} dupGroups={dupGroups} todayYmd={todayYmd} recent={recent} setTab={setTab} />}
      {tab === "rq" && <AdmList items={reqs} icon="users" empty="No requests yet." statusOf={(r) => Number(r.status) || 0} haystack={(r) => [r.id, r.name, r.mobile, r.block, r.village, r.panchayat, catName(r.category, "en")].join(" ")} render={(r, i) => {
        const dup = dupCount[dupKey(r)] > 1, due = r.followUp && r.followUp <= todayYmd && (Number(r.status) || 0) < 5;
        return (
          <div className={"adm-item" + (dup ? " dup" : "")} key={r.id} style={{ "--n": i }}>
            <div className="adm-ihead">
              <span className={"adm-type " + (r.type === "buy" ? "buy" : "sell")}><Icon name={r.type === "buy" ? "shop" : "rupee"} size={14} />{r.rentFlag === "out" ? "Rent out" : r.rentFlag === "in" ? "Rent need" : r.type === "buy" ? "Buy" : "Sell"}</span>
              <b dir="ltr" className="adm-id">{r.id}</b>
              {dup && <span className="adm-flag">Duplicate</span>}
              {due && <span className="adm-flag due">Follow-up due</span>}
              <span className={"adm-stage " + stageCls(r.status)}>{STAGES[Number(r.status) || 0]}</span>
            </div>
            <div className="adm-who"><b>{r.name}</b><A dir="ltr" href={"tel:+91" + r.mobile}>{r.mobile}</A><small>{fmtAt(r.at)}</small></div>
            <div className="adm-facts">
              <span><Icon name="layers" size={14} />{catName(r.category, "en")}</span>
              <span><Icon name="pin" size={14} />{loc(r)}</span>
              <span>{r.area} {r.unit}</span>
              <span className="pc">{fmtINR(r.price)}{r.rentFlag ? "/mo" : ""}</span>
            </div>
            {r.details && Object.keys(r.details).length ? <p className="adm-det">{detailLines(r.category, r.details, detailKind(r), "en").join(" · ")}</p> : null}
            {(safeUrl(r.mapLink) || safeUrl(r.mediaLink)) && <div className="adm-links">{safeUrl(r.mapLink) ? <A href={r.mapLink} target="_blank" rel="noopener noreferrer">📍 Map</A> : null}{safeUrl(r.mediaLink) ? <A href={r.mediaLink} target="_blank" rel="noopener noreferrer">🖼️ Photos/video</A> : null}</div>}
            {Array.isArray(r.photos) && r.photos.length > 0 && <div className="gadm" style={{ marginTop: 8 }}>{r.photos.map((src, k) => <A key={k} className="gi" href={src} download={r.id + "-photo-" + (k + 1)} title="Download photo"><img src={src} alt={"Seller photo " + (k + 1)} loading="lazy" /></A>)}</div>}
            <AdmContact mobile={r.mobile} msg={hello(r, "request " + r.id)} />
            <div className="adm-fields">
              <div className="full"><label className="lbl" htmlFor={"rs-" + r.id}>Status</label><PickBtn noSearch id={"rs-" + r.id} title="Status" value={String(r.status || 0)} onChange={(v) => setReq(r.id, { status: Number(v) })} options={STAGES.map((s, k) => ({ v: String(k), l: s }))} /></div>
              <div><label className="lbl" htmlFor={"rc-" + r.id}>Commission %</label><input id={"rc-" + r.id} className="inp" dir="ltr" inputMode="decimal" value={r.commission == null ? settings0(db).commission : r.commission} onChange={(e) => setReq(r.id, { commission: e.target.value })} /></div>
              <div><label className={"lbl" + (due ? " due" : "")} htmlFor={"rf-" + r.id}>Follow-up date</label><input id={"rf-" + r.id} className="inp" type="date" dir="ltr" value={r.followUp || ""} onChange={(e) => setReq(r.id, { followUp: e.target.value })} /></div>
              <div className="full"><label className="lbl" htmlFor={"rn-" + r.id}>Admin notes</label><input id={"rn-" + r.id} className="inp" value={r.adminNotes || ""} onChange={(e) => setReq(r.id, { adminNotes: e.target.value })} /></div>
            </div>
          </div>
        );
      }} />}
      {tab === "en" && <AdmList items={enqs.slice().sort((a, b) => (b.at || 0) - (a.at || 0))} icon="mail" empty="No enquiries yet." statusOf={(r) => Number(r.status) || 0} haystack={(r) => [r.id, r.name, r.mobile, r.email, r.propertyTitle, r.message].join(" ")} render={(r, i) => (
        <div className={"adm-item" + (!r.status ? " fresh" : "")} key={r.id} style={{ "--n": i }}>
          <div className="adm-ihead">
            <span className="adm-type buy"><Icon name="mail" size={14} />Enquiry</span>
            <b dir="ltr" className="adm-id">{r.id}</b>
            {!r.status && <span className="adm-flag">New</span>}
            <span className={"adm-stage " + stageCls(r.status)}>{STAGES[Number(r.status) || 0]}</span>
          </div>
          <div className="adm-who"><b>{r.name}</b><A dir="ltr" href={"tel:+91" + r.mobile}>{r.mobile}</A><small>{fmtAt(r.at)}</small></div>
          <div className="adm-facts">
            {r.email ? <span><Icon name="mail" size={14} /><A href={"mailto:" + r.email} dir="ltr">{r.email}</A></span> : null}
            <span><Icon name="home" size={14} />{r.propertyId ? <A href={"#/property/" + r.propertyId}>{r.propertyTitle || r.propertyId}</A> : "General request"}</span>
          </div>
          {r.message ? <p className="adm-det">{r.message}</p> : null}
          <AdmContact mobile={r.mobile} msg={hello(r, "request" + (r.propertyTitle ? " for " + r.propertyTitle : ""))} />
          <div className="adm-fields"><div className="full"><label className="lbl" htmlFor={"es-" + r.id}>Status</label><PickBtn noSearch id={"es-" + r.id} title="Status" value={String(r.status || 0)} onChange={(v) => setEn(r.id, { status: Number(v) })} options={STAGES.map((st, k) => ({ v: String(k), l: st }))} /></div></div>
        </div>
      )} />}
      {tab === "mt" && <AdmList items={mts} icon="calendar" empty="No meetings yet." statusOf={(r) => Number(r.status || 2)} haystack={(r) => [r.id, r.name, r.mobile, r.date, r.slot, r.purpose].join(" ")} render={(r, i) => (
        <div className="adm-item" key={r.id} style={{ "--n": i }}>
          <div className="adm-ihead">
            <span className="adm-type buy"><Icon name="calendar" size={14} />Meeting</span>
            <b dir="ltr" className="adm-id">{r.id}</b>
            <span className={"adm-stage " + stageCls(r.status || 2)}>{STAGES[Number(r.status || 2)]}</span>
          </div>
          <div className="adm-who"><b>{r.name}</b><A dir="ltr" href={"tel:+91" + r.mobile}>{r.mobile}</A></div>
          <div className="adm-facts">
            <span><Icon name="calendar" size={14} />{r.date}</span>
            <span><Icon name="clock" size={14} />{r.slot}</span>
            {r.purpose ? <span>{r.purpose}</span> : null}
            {r.bringLater ? <span>Bring docs later</span> : null}
          </div>
          <AdmContact mobile={r.mobile} msg={hello(r, "meeting on " + r.date + " at " + r.slot)} />
          <div className="adm-fields"><div className="full"><label className="lbl" htmlFor={"ms-" + r.id}>Status</label><PickBtn noSearch id={"ms-" + r.id} title="Status" value={String(r.status || 2)} onChange={(v) => setMt(r.id, { status: Number(v) })} options={STAGES.map((s, k) => ({ v: String(k), l: s }))} /></div></div>
        </div>
      )} />}
      {tab === "pv" && <PrivacyAdmin db={db} setDb={setDb} toast={toast} />}
      {tab === "ms" && <div>
        {(db.messages || []).map((x, k) => <div className="adm-item" key={k} style={{ "--n": Math.min(k, 8) }}><div className="adm-ihead"><span className="adm-type buy"><Icon name="phone" size={14} />Message</span></div><div className="adm-who"><b>{x.name}</b><A dir="ltr" href={"tel:+91" + x.mobile}>{x.mobile}</A></div><p className="adm-det">{x.message}</p><AdmContact mobile={x.mobile} msg={hello(x, "message")} /></div>)}
        {(db.subscribers || []).length > 0 && <div className="adm-panel"><h3>Subscribers</h3><div className="adm-facts">{(db.subscribers || []).map((x, k) => <span key={"s" + k} dir="ltr"><Icon name="mail" size={14} />{x.email}</span>)}</div></div>}
        {!(db.messages || []).length && !(db.subscribers || []).length && <AdmEmpty icon="phone" text="Nothing yet." />}
      </div>}
      {tab === "pr" && <AdminProps db={db} commit={commit} toast={toast} />}
      {tab === "pl" && <AdminPlacements db={db} commit={commit} toast={toast} />}
      {tab === "rl" && <AdminRentListings db={db} setDb={setDb} toast={toast} />}
      {tab === "rv" && <AdminReviews db={db} commit={commit} toast={toast} />}
      {tab === "lc" && <AdminLocations db={db} commit={commit} toast={toast} />}
      {tab === "br" && <AdminBrand settings={db.settings} onSave={(x, msg) => { if (!x) { toast(msg); return; } commit((d) => { d.settings = { ...d.settings, ...x }; }); toast("Brand saved"); }} />}
      {tab === "fd" && <AdminFounder settings={db.settings} onSave={(x, msg) => { if (!x) { toast(msg); return; } commit((d) => { d.settings = { ...d.settings, ...x }; }); toast("Founder saved"); }} />}
      {tab === "ct" && <AdminContent settings={db.settings} onSave={(x, msg) => { if (!x) { toast(msg); return; } if (commit((d) => { d.settings = { ...d.settings, ...x }; })) toast("Content saved"); }} />}
      {tab === "st" && <SettingsForm settings={db.settings} onSave={(s, msg) => { if (!s) { toast(msg); return; } commit((d) => { d.settings = { ...d.settings, ...s }; }); toast("Settings saved"); }} />}
      {tab === "bk" && <div className="card"><div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button type="button" className="btn btn-outline" onClick={exportJson}>Export JSON</button><button type="button" className="btn btn-outline" onClick={exportCsv}>Export CSV</button><button type="button" className="btn btn-primary" onClick={importJson}>Import JSON</button></div><label className="lbl" htmlFor="bk-box">Backup data (paste here to import)</label><textarea id="bk-box" className="inp" dir="ltr" style={{ height: 200, padding: 12 }} value={bk} onChange={(e) => setBk(e.target.value)} /></div>}
          </div>
        </div>
      </div>
    </div>
  );
}

const settings0 = (db) => db.settings;

// ---------- LIVE DATA (admin edits show on the site) ----------

const blankProp = { id: "", category: "plots", block: BLOCKS[0], locality: "", area: "", unit: "Katha", price: "", verified: false, sample: false, featured: false, listingType: "sale", title: "", titleHi: "", titleUr: "", desc: "", image: "", gallery: [], videos: [], mapUrl: "", lat: "", lng: "" };


function AdminProps({ db, commit, toast }) {
  const list = db.properties || SEED_PROPERTIES;
  const [f, setF] = useState(blankProp), [err, setErr] = useState({});
  const [newImg, setNewImg] = useState(""), [newVid, setNewVid] = useState("");
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const edit = (p) => { setF({ id: p.id, category: p.category, block: p.block, locality: p.locality, area: p.area == null ? "" : String(p.area), unit: p.unit || "Katha", price: String(p.price), verified: !!p.verified, sample: isSample(p), featured: !!p.featured, listingType: p.listingType || "sale", title: p.title[0], titleHi: p.title[1] || "", titleUr: p.title[2] || "", desc: (p.desc || PROP_DESC[p.id] || [""])[0], image: p.image || "", gallery: (p.gallery || []).slice(), videos: [].concat(p.videos || [], p.video || []).filter((v, i, arr) => v && arr.indexOf(v) === i), mapUrl: p.mapUrl || "", lat: p.lat == null ? "" : String(p.lat), lng: p.lng == null ? "" : String(p.lng) }); window.scrollTo(0, 0); };
  const save = (e) => {
    e.preventDefault();
    const er = {};
    if (f.title.trim().length < 3) er.title = "Enter a title.";
    if (!f.locality.trim()) er.locality = "Enter a locality.";
    if (!(Number(f.price) > 0)) er.price = "Enter the price in rupees.";
    if (f.mapUrl.trim() && !safeUrl(f.mapUrl)) er.mapUrl = "Paste the full link starting with https://";
    const hasLa = f.lat.trim() !== "", hasLn = f.lng.trim() !== "";
    if (hasLa !== hasLn) er.lat = "Enter both latitude and longitude.";
    else if (hasLa && (!(Math.abs(Number(f.lat)) <= 90) || !(Math.abs(Number(f.lng)) <= 180))) er.lat = "Latitude must be -90 to 90 and longitude -180 to 180.";
    setErr(er); if (Object.keys(er).length) return;
    const p = { id: f.id || "p" + Date.now().toString(36), category: f.category, block: f.block, locality: f.locality.trim(), area: f.area === "" ? null : Number(f.area), unit: f.unit, price: Number(f.price), verified: f.verified, sample: !!f.sample, featured: !!f.featured, listingType: f.listingType, label: "Showcase property", title: [f.title.trim(), f.titleHi.trim() || f.title.trim(), f.titleUr.trim() || f.title.trim()], image: f.image, gallery: f.gallery.slice(0, 12), videos: f.videos.slice(0, 6), video: "", mapUrl: f.mapUrl.trim(), lat: f.lat.trim() === "" ? null : Number(f.lat), lng: f.lng.trim() === "" ? null : Number(f.lng) };
    if (f.desc.trim()) p.desc = [f.desc.trim(), f.desc.trim(), f.desc.trim()];
    commit((d) => { const cur = d.properties || SEED_PROPERTIES.map((x) => ({ ...x })); d.properties = f.id ? cur.map((x) => (x.id === f.id ? { ...x, ...p, visible: x.visible !== false } : x)) : cur.concat({ ...p, visible: true }); });
    toast("Property saved"); setF(blankProp);
  };
  const toggle = (id) => { commit((d) => { d.properties = (d.properties || SEED_PROPERTIES.map((x) => ({ ...x }))).map((x) => (x.id === id ? { ...x, visible: x.visible === false } : x)); }); toast("Property visibility changed"); };
  const feat = (id) => { commit((d) => { d.properties = (d.properties || SEED_PROPERTIES.map((x) => ({ ...x }))).map((x) => (x.id === id ? { ...x, featured: !x.featured } : x)); }); toast("Top strip updated"); };
  const del = (id) => { if (!window.confirm("Delete this property?")) return; commit((d) => { d.properties = (d.properties || SEED_PROPERTIES.map((x) => ({ ...x }))).filter((x) => x.id !== id); }); toast("Property deleted"); };
  const I = (k, label, extra) => <Field id={"ap-" + k} label={label} error={err[k]}><input id={"ap-" + k} className="inp" value={f[k]} onChange={set(k)} {...(extra || {})} /></Field>;
  return (
    <div>
      <form className="card" onSubmit={save} noValidate style={{ marginBottom: 16 }}>
        <h3 className="ct" style={{ marginTop: 0 }}>{f.id ? "Edit property" : "Add property"}</h3>
        <h4 className="adm-sec"><b>1</b>Basic details</h4>
        <Field id="ap-category" label="Category"><PickBtn id="ap-category" title="Category" value={f.category} onChange={(v) => set("category")({ target: { value: v } })} options={CATEGORIES.map((c) => ({ v: c.slug, l: c.name[0] }))} /></Field>
        <Field id="ap-block" label="Block"><PickBtn id="ap-block" title="Block" value={f.block} onChange={(v) => set("block")({ target: { value: v } })} options={BLOCKS_FILTER.map((b) => ({ v: b, l: b }))} /></Field>
        {I("locality", "Locality", { placeholder: "e.g. Bairiya" })}{I("title", "Title (English)", { placeholder: "e.g. Road-touch plot on Salkhua main road" })}{I("titleHi", "Title (Hindi, optional)")}{I("titleUr", "Title (Urdu, optional)")}
        <Field id="ap-desc" label="Description (optional)"><textarea id="ap-desc" className="inp" style={{ height: 80, padding: 12 }} value={f.desc} onChange={set("desc")} /></Field>
        {I("area", "Area (number, optional)", { dir: "ltr", inputMode: "decimal" })}
        <Field id="ap-unit" label="Unit"><PickBtn id="ap-unit" noSearch title="Unit" value={f.unit} onChange={(v) => set("unit")({ target: { value: v } })} options={UNITS.concat("rooms").map((u) => ({ v: u, l: u }))} /></Field>
        <h4 className="adm-sec"><b>2</b>Price and listing</h4>
        {I("price", "Price (₹)", { dir: "ltr", inputMode: "numeric", placeholder: "e.g. 2600000" })}
        <Field id="ap-type" label="Listing type"><PickBtn id="ap-type" noSearch title="Listing type" value={f.listingType} onChange={(v) => set("listingType")({ target: { value: v } })} options={[{ v: "sale", l: "Sale" }, { v: "rent", l: "Rent (shows /mo)" }]} /></Field>
        <label className="chk"><input id="ap-verified" type="checkbox" checked={f.verified} onChange={set("verified")} /> Admin-verified</label>
        <label className="chk"><input id="ap-sample" type="checkbox" checked={!!f.sample} onChange={set("sample")} /> Sample listing (not a real property: shown with a "Sample listing" tag and never as verified)</label>
        <label className="chk"><input id="ap-featured" type="checkbox" checked={!!f.featured} onChange={set("featured")} /> Show in the top product strip (home page)</label>
        <h4 className="adm-sec"><b>3</b>Main photo</h4>
        {f.image && f.image.indexOf("data:") === 0
          ? <div className="fld imgpick"><div className="lbl">Photo added</div><div className="ipwrap"><div className="imgpv"><img src={f.image} alt="" /></div><div className="ipside"><small className="hint">Saved and compressed (about {Math.round(f.image.length * 0.75 / 1024)} KB).</small><div className="ipbtns"><button type="button" className="ip-link rm" onClick={() => setF((s) => ({ ...s, image: "" }))}>Remove photo</button></div></div></div></div>
         
          : I("image", "Image link (optional, or upload below)", { dir: "ltr", placeholder: "https://… image link" })}
        <ImgDrop maxSide={1280} target={90 * 1024} label="Main photo" onDone={(u) => setF((s) => ({ ...s, image: u }))} />
        <h4 className="adm-sec"><b>4</b>More photos, videos and map</h4>
        <MediaAdmin f={f} setF={setF} toast={toast} newImg={newImg} setNewImg={setNewImg} newVid={newVid} setNewVid={setNewVid} err={err} />
        <div className="adm-savebar" style={{ display: "flex", gap: 10 }}><button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Save property</button>{f.id && <button type="button" className="btn btn-outline" onClick={() => setF(blankProp)}>Cancel</button>}</div>
      </form>
      {list.map((p) => (
        <div className="card" key={p.id} style={{ marginBottom: 12, opacity: p.visible === false ? 0.55 : 1 }}>
          <b>{p.title[0]}</b><p className="cb">{catName(p.category, "en")} · {p.block} · {fmtINR(p.price)}{p.verified ? " · Verified" : ""}{p.visible === false ? " · Hidden" : ""}{realImages(p).length > 1 ? " · " + realImages(p).length + " photos" : ""}{propVideos(p).length ? " · " + propVideos(p).length + " video" : ""}{hasExactMap(p) ? " · map pin" : ""}</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button type="button" className="btn btn-outline" style={{ height: 40 }} onClick={() => edit(p)}>Edit</button><button type="button" className="btn btn-outline" style={{ height: 40 }} onClick={() => toggle(p.id)}>{p.visible === false ? "Show" : "Hide"}</button><button type="button" className="btn btn-outline" style={{ height: 40, ...(p.featured ? { background: "hsl(calc(var(--hue) + 8) calc(100% * var(--sat)) 93.9%)", borderColor: "hsl(calc(var(--hue) + 1) calc(81.7% * var(--sat)) calc(50.6% * var(--lum)))", color: "hsl(calc(var(--hue) - 4) calc(90.2% * var(--sat)) calc(40% * var(--lum)))" } : {}) }} onClick={() => feat(p.id)}>{p.featured ? "★ In top strip" : "☆ Add to top strip"}</button><button type="button" className="btn btn-outline" style={{ height: 40, color: "var(--error)", borderColor: "var(--error)" }} onClick={() => del(p.id)}>Delete</button></div>
        </div>
      ))}
    </div>
  );
}

// ---------- ADMIN: BRAND (website name + logo) and FOUNDER (photo + message) ----------
function ImgPick({ id, label, hint, value, onChange, max, mime, round }) {
  const [link, setLink] = useState(false);
  const isData = value && value.indexOf("data:") === 0;
  return (
    <div className="fld imgpick">
      <div className="lbl">{label}</div>
      {hint ? <div className="hint">{hint}</div> : null}
      <div className="ipwrap">
        {value ? <div className={"imgpv" + (round ? " round" : "")}><img src={value} alt="" /></div> : null}
        <div className="ipside">
          <ImgDrop maxSide={max || 1000} target={110 * 1024} mime={mime} onDone={(u) => onChange(u)} />
          <div className="ipbtns">
            <button type="button" className="ip-link" onClick={() => setLink((v) => !v)}>{link ? "Hide image link" : "Use an image link instead"}</button>
            {value ? <button type="button" className="ip-link rm" onClick={() => onChange("")}>Remove</button> : null}
          </div>
          {link ? <input id={id} className="inp" dir="ltr" placeholder="https://… image link" value={isData ? "" : value} onChange={(e) => onChange(e.target.value.trim())} /> : null}
        </div>
      </div>
    </div>
  );
}
function AdminBrand({ settings, onSave }) {
  const b = settings.brand || {};
  const [names, setNames] = useState(() => [0, 1, 2].map((i) => (b.names && b.names[i]) || BRAND[i]));
  const [logo, setLogo] = useState(b.logo || "");
  const [tags, setTags] = useState(() => [0, 1, 2].map((i) => (b.tags && b.tags[i]) || BRAND_TAG[i]));
  const [err, setErr] = useState("");
  const save = (e) => {
    e.preventDefault();
    const n = names.map((x) => x.trim());
    if (n.some((x) => x.length < 2)) { setErr("Fill the website name in all three languages (at least 2 letters each)."); return; }
    setErr("");
    onSave({ brand: { names: n, logo, tags: tags.map((x) => x.trim()) } });
  };
  const reset = () => { setNames(BRAND_DEFAULT.slice()); setTags(BRAND_TAG_DEFAULT.slice()); setLogo(""); setErr(""); onSave({ brand: null }); };
  return (
    <form className="card" onSubmit={save} noValidate>
      <h3 className="ct" style={{ marginTop: 0 }}>Website name and logo</h3>
      <p className="hint">The name shows in the top bar, menu, footer, browser tab and WhatsApp messages. The logo replaces the orange badge everywhere.</p>
      <Field id="br-en" label="Website name (English)"><input id="br-en" className="inp" maxLength={40} value={names[0]} onChange={(e) => setNames((a) => [e.target.value, a[1], a[2]])} /></Field>
      <Field id="br-hi" label="Website name (हिन्दी)"><input id="br-hi" className="inp" maxLength={40} value={names[1]} onChange={(e) => setNames((a) => [a[0], e.target.value, a[2]])} /></Field>
      <Field id="br-ur" label="Website name (اردو)"><input id="br-ur" className="inp" dir="rtl" maxLength={40} value={names[2]} onChange={(e) => setNames((a) => [a[0], a[1], e.target.value])} /></Field>
      <Field id="bt-en" label="Line under the name (English)"><input id="bt-en" className="inp" maxLength={40} value={tags[0]} onChange={(e) => setTags((a) => [e.target.value, a[1], a[2]])} /></Field>
      <Field id="bt-hi" label="Line under the name (हिन्दी)"><input id="bt-hi" className="inp" maxLength={40} value={tags[1]} onChange={(e) => setTags((a) => [a[0], e.target.value, a[2]])} /></Field>
      <Field id="bt-ur" label="Line under the name (اردو)"><input id="bt-ur" className="inp" dir="rtl" maxLength={40} value={tags[2]} onChange={(e) => setTags((a) => [a[0], a[1], e.target.value])} /></Field>
      <ImgPick id="br-logo" label="Logo" hint="Square PNG with a transparent background works best (it is resized to 256 px)." value={logo} onChange={setLogo} max={256} mime="image/png" />
      <Err m={err} />
      <div className="adm-savebar"><button type="submit" className="btn btn-primary" style={{ width: "100%" }}>Save brand</button></div>
      <button type="button" className="btn btn-outline" style={{ width: "100%", marginTop: 10 }} onClick={reset}>Reset to original name and logo</button>
    </form>
  );
}

function AdminFounder({ settings, onSave }) {
  const F = getFounder(settings);
  const [name, setName] = useState(F.name.slice()), [role, setRole] = useState(F.role.slice()), [note, setNote] = useState(F.note.slice()), [photo, setPhoto] = useState(F.photo);
  const [err, setErr] = useState("");
  const up = (setter, i) => (e) => { const v = e.target.value; setter((a) => a.map((x, k) => (k === i ? v : x))); };
  const save = (e) => {
    e.preventDefault();
    if (name[0].trim().length < 2 || note[0].trim().length < 20) { setErr("Fill the English name and an English message (at least 20 letters). Empty Hindi/Urdu boxes will show the English text."); return; }
    setErr("");
    onSave({ founder: { name: name.map((x) => x.trim()), role: role.map((x) => x.trim()), note: note.map((x) => x.trim()), photo } });
  };
  const reset = () => { const d = getFounder(null); setName(d.name.slice()); setRole(d.role.slice()); setNote(d.note.slice()); setPhoto(""); setErr(""); onSave({ founder: null }); };
  const LN = [["English", 0], ["हिन्दी", 1], ["اردو", 2]];
  return (
    <form className="card" onSubmit={save} noValidate>
      <h3 className="ct" style={{ marginTop: 0 }}>Founder photo and message</h3>
      <p className="hint">Shown on the Home page and the About page.</p>
      <ImgPick id="fd-photo" label="Founder photo" hint="A clear portrait works best (it is resized to 900 px)." value={photo} onChange={setPhoto} max={900} mime="image/jpeg" round />
      {LN.map(([l, i]) => <Field key={"n" + i} id={"fd-n" + i} label={"Name (" + l + ")"}><input id={"fd-n" + i} className="inp" dir={i === 2 ? "rtl" : "ltr"} maxLength={60} value={name[i]} onChange={up(setName, i)} /></Field>)}
      {LN.map(([l, i]) => <Field key={"r" + i} id={"fd-r" + i} label={"Role (" + l + ")"}><input id={"fd-r" + i} className="inp" dir={i === 2 ? "rtl" : "ltr"} maxLength={80} value={role[i]} onChange={up(setRole, i)} /></Field>)}
      {LN.map(([l, i]) => <Field key={"m" + i} id={"fd-m" + i} label={"Message (" + l + ")"}><textarea id={"fd-m" + i} className="inp" style={{ height: 170, padding: 12 }} dir={i === 2 ? "rtl" : "ltr"} maxLength={900} value={note[i]} onChange={up(setNote, i)} /></Field>)}
      <Err m={err} />
      <div className="adm-savebar"><button type="submit" className="btn btn-primary" style={{ width: "100%" }}>Save founder</button></div>
      <button type="button" className="btn btn-outline" style={{ width: "100%", marginTop: 10 }} onClick={reset}>Reset to original text</button>
    </form>
  );
}


const HERO_LINKS = ["#/buy", "#/sell", "#/rent", "#/book-meeting", "#/buy?verified=1", "#/categories", "#/how-it-works", "#/tools", "#/track", "#/success-stories", "#/contact"];
const heroFix = (s) => ({ on: s.on !== false, icon: s.icon || "", theme: s.theme || "orange", img: s.img || "", title: [0, 1, 2].map((i) => (s.title && s.title[i]) || ""), sub: [0, 1, 2].map((i) => (s.sub && s.sub[i]) || ""), cta: [0, 1, 2].map((i) => (s.cta && s.cta[i]) || ""), href: s.href || "" });
const heroBlank = () => heroFix({ icon: "✨", theme: "orange", href: "#/buy" });
function HeroEditor({ slides, setSlides }) {
  const set = (k, patch) => setSlides((a) => a.map((s, j) => (j === k ? { ...s, ...patch } : s)));
  const setArr = (k, key, m, val) => setSlides((a) => a.map((s, j) => (j === k ? { ...s, [key]: s[key].map((x, q) => (q === m ? val : x)) } : s)));
  const move = (k, d) => setSlides((a) => { const b = a.slice(), t = k + d; if (t < 0 || t >= b.length) return a; const x = b[k]; b[k] = b[t]; b[t] = x; return b; });
  const del = (k) => { if (window.confirm("Delete slide " + (k + 1) + "?")) setSlides((a) => a.filter((_, j) => j !== k)); };
  return (
    <div className="hsl-list">
      <datalist id="ac-hlinks">{HERO_LINKS.map((l) => <option key={l} value={l} />)}</datalist>
      {slides.map((s, k) => {
        const g = HERO_THEMES[s.theme] || HERO_THEMES.orange;
        return (
          <details className="hsl" key={k} open={slides.length === 1}>
            <summary>
              <span className="hsl-sw" style={{ background: s.img ? "#333" : "linear-gradient(135deg," + g[0] + "," + g[1] + ")" }}>{s.icon}</span>
              <b>{k + 1}. {s.title[0] || (s.img ? "Photo slide" : "Untitled slide")}</b>
              {!s.on && <em>hidden</em>}
            </summary>
            <div className="hsl-body">
              <div className="hsl-tools">
                <label className="chk"><input type="checkbox" checked={s.on} onChange={(e) => set(k, { on: e.target.checked })} /> Show on website</label>
                <button type="button" className="btn btn-outline" style={{ height: 38 }} onClick={() => move(k, -1)} disabled={k === 0}>↑ Up</button>
                <button type="button" className="btn btn-outline" style={{ height: 38 }} onClick={() => move(k, 1)} disabled={k === slides.length - 1}>↓ Down</button>
                <button type="button" className="btn btn-outline" style={{ height: 38, color: "var(--error)" }} onClick={() => del(k)}>Delete</button>
              </div>
              <Field id={"ac-h-th" + k} label="Colour">
                <select id={"ac-h-th" + k} className="inp" value={s.theme} onChange={(e) => set(k, { theme: e.target.value })}>{Object.keys(HERO_THEMES).map((t) => <option key={t} value={t}>{t}</option>)}</select>
              </Field>
              <Field id={"ac-h-ic" + k} label="Icon (one emoji, optional)"><input id={"ac-h-ic" + k} className="inp" maxLength={4} value={s.icon} onChange={(e) => set(k, { icon: e.target.value })} /></Field>
              <ImgPick id={"ac-s" + k} label="Background photo (optional)" hint="Leave empty for the colour banner. A photo gets a dark overlay so the text stays readable." value={s.img} max={1100} onChange={(u) => set(k, { img: u })} />
              {[["title", "Title"], ["sub", "Small text"], ["cta", "Button text"]].map(([key, lab]) => LANGS.map((l, m) => (
                <Field key={key + l} id={"ac-h-" + key + k + l} label={lab + " (" + LANG_NAME[l] + ")"}><input id={"ac-h-" + key + k + l} className="inp" dir={l === "ur" ? "rtl" : "ltr"} value={s[key][m]} onChange={(e) => setArr(k, key, m, e.target.value)} /></Field>
              )))}
              <Field id={"ac-h-hr" + k} label="Button opens (page link)"><input id={"ac-h-hr" + k} className="inp" dir="ltr" list="ac-hlinks" placeholder="#/buy" value={s.href} onChange={(e) => set(k, { href: e.target.value.trim() })} /></Field>
            </div>
          </details>
        );
      })}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button type="button" className="btn btn-primary" style={{ height: 44 }} onClick={() => setSlides((a) => a.concat(heroBlank()))}>+ Add slide</button>
        <button type="button" className="btn btn-outline" style={{ height: 44 }} onClick={() => { if (window.confirm("Replace all slides with the 8 original ones?")) setSlides(HERO_DEFAULT.map(heroFix)); }}>Reset to the 8 original slides</button>
      </div>
    </div>
  );
}
function HeroCardEditor({ hc, setHc }) {
  const items = hc.items;
  const setItems = (fn) => setHc((h) => ({ ...h, items: fn(h.items) }));
  const set = (k, patch) => setItems((a) => a.map((s, j) => (j === k ? { ...s, ...patch } : s)));
  const move = (k, d) => setItems((a) => { const b = a.slice(), t2 = k + d; if (t2 < 0 || t2 >= b.length) return a; const x = b[k]; b[k] = b[t2]; b[t2] = x; return b; });
  return (
    <div className="hsl-list">
      {items.map((s, k) => (
        <details className="hsl" key={k} open={items.length === 1}>
          <summary><span className="hsl-sw" style={{ background: "#333" }}>{s.type === "video" ? "▶" : "🖼"}</span><b>{k + 1}. {s.type === "video" ? "Video" : "Photo"}</b>{s.on === false && <em>hidden</em>}</summary>
          <div className="hsl-body">
            <div className="hsl-tools">
              <label className="chk"><input type="checkbox" checked={s.on !== false} onChange={(e) => set(k, { on: e.target.checked })} /> Show on website</label>
              <button type="button" className="btn btn-outline" style={{ height: 38 }} onClick={() => move(k, -1)} disabled={k === 0}>↑ Up</button>
              <button type="button" className="btn btn-outline" style={{ height: 38 }} onClick={() => move(k, 1)} disabled={k === items.length - 1}>↓ Down</button>
              <button type="button" className="btn btn-outline" style={{ height: 38, color: "var(--error)" }} onClick={() => setItems((a) => a.filter((_, j) => j !== k))}>Delete</button>
            </div>
            {s.type === "video"
              ? <Field id={"ac-hcv" + k} label="Video link (direct .mp4 or .webm, https://)"><input id={"ac-hcv" + k} className="inp" dir="ltr" placeholder="https://…/clip.mp4" value={s.src} onChange={(e) => set(k, { src: e.target.value.trim() })} /></Field>
              : <ImgPick id={"ac-hcp" + k} label="Photo" hint="Wide photos look best. It is resized automatically." value={s.src} max={1100} onChange={(u) => set(k, { src: u })} />}
          </div>
        </details>
      ))}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button type="button" className="btn btn-primary" style={{ height: 44 }} disabled={items.length >= 8} onClick={() => setItems((a) => a.concat({ type: "image", src: "", on: true }))}>+ Add photo</button>
        <button type="button" className="btn btn-outline" style={{ height: 44 }} disabled={items.length >= 8} onClick={() => setItems((a) => a.concat({ type: "video", src: "", on: true }))}>+ Add video</button>
      </div>
      <Field id="ac-hc-dim" label="Picture brightness (a darker layer keeps the text readable)">
        <select id="ac-hc-dim" className="inp" value={hc.dim} onChange={(e) => setHc((h) => ({ ...h, dim: e.target.value }))}><option value="bright">Very bright (almost no dark layer)</option><option value="light">Bright</option><option value="medium">Medium</option><option value="dark">Dark</option></select>
      </Field>
      <Field id="ac-hc-h" label={"Card height: " + hc.h + "% of the screen"}>
        <input id="ac-hc-h" type="range" min="30" max="80" step="5" value={hc.h} onChange={(e) => setHc((h) => ({ ...h, h: Number(e.target.value) }))} style={{ width: "100%" }} />
      </Field>
      <Field id="ac-hc-t" label="Headline size">
        <select id="ac-hc-t" className="inp" value={hc.tsize} onChange={(e) => setHc((h) => ({ ...h, tsize: e.target.value }))}><option value="s">Small</option><option value="m">Normal</option><option value="l">Large</option></select>
      </Field>
      <Field id="ac-hc-m" label={"Meeting button size: " + hc.mbtn + "%"}>
        <input id="ac-hc-m" type="range" min="70" max="120" step="5" value={hc.mbtn} onChange={(e) => setHc((h) => ({ ...h, mbtn: Number(e.target.value) }))} style={{ width: "100%" }} />
      </Field>
      <Field id="ac-hc-secs" label="Seconds each photo or video stays (when you add more than one)">
        <input id="ac-hc-secs" className="inp" type="number" min="3" max="12" value={hc.secs} onChange={(e) => setHc((h) => ({ ...h, secs: e.target.value }))} />
      </Field>
      <p className="hint">Photos are stored in the site. Videos play from a link, because large video files cannot be stored in the browser: upload the clip to Supabase Storage, Cloudinary or similar and paste the direct .mp4 link. Keep each clip short (5 to 10 seconds, under 3 MB) so the home page stays fast. Videos play muted and loop. With nothing added, the card uses a default photo.</p>
    </div>
  );
}
function AdminContent({ settings, onSave }) {
  const [hc, setHc] = useState(() => { const r = settings.heroCard || {}; return { items: (Array.isArray(r.items) ? r.items : []).map((x) => ({ type: x.type === "video" ? "video" : "image", src: x.src || "", on: x.on !== false })), dim: r.dim || "light", secs: r.secs || 6, h: r.h || 50, mbtn: r.mbtn || 100, tsize: r.tsize || "m" }; });
  const [slides, setSlides] = useState(() => heroList(settings.heroSlides).map(heroFix));
  const [cats, setCats] = useState(() => ({ ...(settings.catImages || {}) }));
  const [sec, setSec] = useState(() => { let v = "hero"; try { if (window.__pmContentSec) { v = window.__pmContentSec; window.__pmContentSec = null; } } catch (e) { /* ignore */ } return v; });
  const flat = (l) => ((settings.shayari && settings.shayari[l]) || SHAYARI[l]).map((pr) => pr.join("\n")).join("\n");
  const [shay, setShay] = useState(() => ({ en: flat("en"), hi: flat("hi"), ur: flat("ur") }));
  const [docs, setDocs] = useState(() => { const o = {}; Object.keys(DOCS).forEach((k) => { o[k] = ((settings.docLists && settings.docLists[k]) || DOCS[k]).join("\n"); }); return o; });
  const save = (e) => {
    e.preventDefault();
    const sh = {};
    for (const l of LANGS) {
      const lines = shay[l].split("\n").map((x) => x.trim()).filter(Boolean);
      if (lines.length !== 6) { onSave(null, "Shayari (" + LANG_NAME[l] + ") needs exactly 6 lines: 3 pairs of 2 lines."); return; }
      sh[l] = [[lines[0], lines[1]], [lines[2], lines[3]], [lines[4], lines[5]]];
    }
    const dl = {};
    Object.keys(docs).forEach((k) => { dl[k] = docs[k].split("\n").map((x) => x.trim()).filter(Boolean); });
    const hs = slides.filter((x) => x.img || x.title.some((y) => y.trim())).map((x) => ({ ...x, icon: x.icon.trim(), title: x.title.map((y) => y.trim()), sub: x.sub.map((y) => y.trim()), cta: x.cta.map((y) => y.trim()) }));
    if (hs.some((x) => x.href && !/^(#\/|https?:\/\/)/.test(x.href))) { onSave(null, "A slide link must start with #/ (page) or https:// (website)."); return; }
    const bad = hc.items.find((x) => x.src && (x.type === "video" ? !/^https:\/\//i.test(x.src) || !/\.(mp4|webm|ogg|mov|m4v)(\?|#|$)/i.test(x.src) : false));
    if (bad) { onSave(null, "A hero card video must be a direct https:// link ending in .mp4 or .webm."); return; }
    const heroCard = { items: hc.items.filter((x) => x.src), dim: hc.dim, secs: Math.min(12, Math.max(3, Number(hc.secs) || 6)), h: hc.h, mbtn: hc.mbtn, tsize: hc.tsize };
    onSave({ heroSlides: hs, heroCard, catImages: cats, shayari: sh, docLists: dl });
  };
  return (
    <form className="card" onSubmit={save} noValidate>
      <AdmSub val={sec} set={setSec} items={[["hero", "Hero card", hc.items.length], ["slides", "Banner slides", slides.length], ["cats", "Category photos"], ["shayari", "Shayari"], ["docs", "Meeting lists"], ["txt", "Website text"]]} />
      {sec === "hero" && <div className="admsec"><h3 className="ct">Hero card background ({hc.items.length})</h3>
      <p className="hint">The first card under the header holds the Buy, Sell and Rent buttons. Add photos or short videos here and they play behind the buttons.</p>
      <HeroCardEditor hc={hc} setHc={setHc} /></div>}
      {sec === "slides" && <div className="admsec"><h3 className="ct">Hero banner slides ({slides.length})</h3>
      <p className="hint">These slides sit right under the header. Add as many as you like, change the order, hide or delete them. Photos are resized automatically.</p>
      <HeroEditor slides={slides} setSlides={setSlides} /></div>}
      {sec === "cats" && <div className="admsec"><h3 className="ct">Category photos</h3>
      <p className="hint">One picture for each property type, shown on the home page tiles.</p>
      <div className="adm-grid2">{CATEGORIES.map((c) => <ImgPick key={c.slug} id={"ac-c-" + c.slug} label={c.name[0]} value={cats[c.slug] || ""} max={600} onChange={(u) => setCats((o) => ({ ...o, [c.slug]: u }))} />)}</div></div>}
      {sec === "shayari" && <div className="admsec"><h3 className="ct">Shayari (6 lines per language)</h3>
<p className="hint">Exactly 6 lines in each language: 3 pairs of 2 lines.</p>
      {LANGS.map((l) => <Field key={l} id={"ac-sh-" + l} label={LANG_NAME[l]}><textarea id={"ac-sh-" + l} className="inp" style={{ height: 150, padding: 12 }} dir={l === "ur" ? "rtl" : "ltr"} value={shay[l]} onChange={(e) => setShay((o) => ({ ...o, [l]: e.target.value }))} /></Field>)}</div>}
      {sec === "docs" && <div className="admsec"><h3 className="ct">Meeting document lists (one per line)</h3>
<p className="hint">Shown to the visitor when they book a meeting: what to bring.</p>
      {Object.keys(docs).map((k) => <Field key={k} id={"ac-d-" + k} label={PURPOSES.find((x) => x[0] === k)[1]}><textarea id={"ac-d-" + k} className="inp" style={{ height: 110, padding: 12 }} value={docs[k]} onChange={(e) => setDocs((o) => ({ ...o, [k]: e.target.value }))} /></Field>)}</div>}
      {sec === "txt" && <AdminTexts settings={settings} onSave={onSave} />}
      {sec !== "txt" && <div className="adm-savebar"><button type="submit" className="btn btn-primary" style={{ width: "100%" }}>Save changes</button></div>}
    </form>
  );
}
function AdminReviews({ db, commit, toast }) {
  const list = db.reviews || SEED_REVIEWS;
  const [f, setF] = useState({ name: "", role: "", text: "", rating: 5, photo: "" }), [err, setErr] = useState("");
  const [replyFor, setReplyFor] = useState(null), [rp, setRp] = useState(["", "", ""]);
  const add = (e) => {
    e.preventDefault();
    if (f.name.trim().length < 2 || f.role.trim().length < 2 || f.text.trim().length < 10) { setErr("Fill name, role and a review of at least 10 characters."); return; }
    setErr("");
    commit((d) => { d.reviews = (d.reviews || SEED_REVIEWS.map((x) => ({ ...x }))).concat({ id: Date.now(), name: f.name.trim(), role: [f.role.trim()], text: [f.text.trim()], rating: Number(f.rating) || 5, at: Date.now(), helpful: 0, visible: true, ...(f.photo ? { photo: f.photo } : {}) }); });
    toast("Review added"); setF({ name: "", role: "", text: "", rating: 5, photo: "" });
  };
  const upd = (fn) => commit((d) => { d.reviews = fn(d.reviews || SEED_REVIEWS.map((x) => ({ ...x }))); });
  const patch = (id, p) => upd((a) => a.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const openReply = (r) => { setReplyFor(r.id); setRp([0, 1, 2].map((i) => (r.reply && r.reply[i]) || "")); };
  const saveReply = (id) => { const arr = rp.map((x) => x.trim()); patch(id, { reply: arr.some(Boolean) ? [arr[0] || arr[1] || arr[2], arr[1] || arr[0] || arr[2], arr[2] || arr[0] || arr[1]] : null }); setReplyFor(null); toast("Reply saved"); };
  const pend = list.filter((r) => r.pending).length;
  return (
    <div>
      {pend > 0 && <div className="card" style={{ background: "#fff8e6", marginBottom: 12, padding: 14 }}><b>{pend} new review{pend > 1 ? "s" : ""} waiting for approval.</b> Tap Approve to show it on the website.</div>}
      <form className="card" onSubmit={add} noValidate style={{ marginBottom: 16 }}>
        <h3 className="ct" style={{ marginTop: 0 }}>Add review</h3>
        <ImgPick id="ar-photo" label="Photo (optional)" hint="Shown as a round picture on the review card." value={f.photo} onChange={(u) => setF((s) => ({ ...s, photo: u }))} max={200} round />
        <Field id="ar-name" label="Name"><input id="ar-name" placeholder="e.g. Rahul Kumar" className="inp" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field id="ar-role" label="Role, place"><input id="ar-role" placeholder="e.g. Farmer, Salkhua" className="inp" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} /></Field>
        <Field id="ar-rate" label="Rating"><PickBtn id="ar-rate" noSearch title="Rating" value={String(f.rating)} onChange={(v) => setF({ ...f, rating: v })} options={[5, 4, 3, 2, 1].map((n) => ({ v: String(n), l: n + " ★" }))} /></Field>
        <Field id="ar-text" label="Review"><textarea id="ar-text" placeholder="e.g. They explained everything before we met." className="inp" style={{ height: 90, padding: 12 }} value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} /></Field>
        <Err m={err} /><button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: 14 }}>Add review</button>
      </form>
      {list.map((r) => (
        <div className="card" key={r.id} style={{ marginBottom: 12, opacity: r.visible === false && !r.pending ? 0.55 : 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}><RvAvatar r={r} />{r.photo ? <button type="button" className="rv-clear" style={{ margin: 0 }} onClick={() => patch(r.id, { photo: "" })}>Remove photo</button> : null}</div>
          <b>{r.name}</b> · {(r.role && r.role[0]) || ""} · <span style={{ color: "var(--gold)" }}>{"★".repeat(rvRating(r))}</span>{r.pending && <span className="mini" style={{ marginInlineStart: 8, background: "#fff1cf", color: "#7A4B00" }}>Pending</span>}
          <p className="cb">{r.text[0]}</p>
          {r.reply && <p className="cb" style={{ background: "var(--teal-soft)", borderRadius: 10, padding: 10 }}><b>Owner reply:</b> {r.reply[0]}</p>}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {r.pending && <button type="button" className="btn btn-primary" style={{ height: 40 }} onClick={() => patch(r.id, { pending: false, visible: true })}>Approve</button>}
            {!r.pending && <button type="button" className="btn btn-outline" style={{ height: 40 }} onClick={() => patch(r.id, { visible: r.visible === false })}>{r.visible === false ? "Show" : "Hide"}</button>}
            <PickBtn noSearch title="Rating" style={{ height: 40, width: 92 }} value={String(rvRating(r))} onChange={(v) => patch(r.id, { rating: Number(v) })} options={[5, 4, 3, 2, 1].map((n) => ({ v: String(n), l: n + " ★" }))} />
            <button type="button" className="btn btn-outline" style={{ height: 40 }} onClick={() => (replyFor === r.id ? setReplyFor(null) : openReply(r))}>{r.reply ? "Edit reply" : "Reply"}</button>
            <button type="button" className="btn btn-outline" style={{ height: 40, color: "var(--error)", borderColor: "var(--error)" }} onClick={() => { if (window.confirm("Delete this review?")) upd((a) => a.filter((x) => x.id !== r.id)); }}>Delete</button>
          </div>
          {replyFor === r.id && (
            <div style={{ marginTop: 12 }}>
              {[["English", 0], ["हिन्दी", 1], ["اردو", 2]].map(([l, i]) => <Field key={i} id={"rp-" + r.id + i} label={"Reply (" + l + ")"}><textarea id={"rp-" + r.id + i} className="inp" style={{ height: 70, padding: 12 }} dir={i === 2 ? "rtl" : "ltr"} value={rp[i]} onChange={(e) => setRp((a) => a.map((x, k) => (k === i ? e.target.value : x)))} /></Field>)}
              <button type="button" className="btn btn-primary" style={{ width: "100%" }} onClick={() => saveReply(r.id)}>Save reply</button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}



export { ADMIN, ADM_TAB_ICON, AdmContact, AdmEmpty, AdmList, AdminBrand, AdminContent, AdminCountUp, AdminFounder, AdminPage, AdminProps, AdminReviews, ImgPick, SettingsForm, allProps, allReviews, blankProp, csvCell, fmtAt, settings0, stageCls, toCsv };
