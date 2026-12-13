"use client";
import React, { useEffect, useState } from "react";
import { getDb, saveDb } from "@/lib/app/store";
import { NAV, navigate } from "@/lib/app/nav";
import { EMAIL_RE } from "@/lib/app/helpers";
import { REMOTE, rest, sbSendOtp, sbVerifyOtp } from "@/lib/app/backend";
import { OtpBoxes } from "@/components/forms/OtpBoxes";
import { OTP_LENGTH } from "@/lib/otp";
import { friendlyAuth, fromMeeting, fromReq } from "@/lib/app/backend";
import { T, tr } from "@/lib/i18n";
import { PageHead } from "@/components/pages/PropertyPages";
import { Err, Field, STAGES } from "@/components/forms/Meeting";
import { ex } from "@/components/forms/hints";
import { useLang } from "@/components/core/lang";
import { detailKind, detailLines } from "@/components/forms/FormKit";
import { catName, fmtINR, waLink } from "@/lib/app/constants";
import { waText } from "@/components/layout/Misc";
import { WhatsAppIcon } from "@/components/core/media";
import { allProps } from "@/lib/app/live";
import { PropertyCard } from "@/components/property/PropertyCard";
import { A } from "@/components/core/A";


const maskEmail = (e) => { const [u, d] = String(e).split("@"); return (u.length <= 2 ? u.slice(0, 1) + "*" : u.slice(0, 2) + "***") + "@" + (d || ""); };

function LoginPage({ onLogin, toast }) {
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState(""), [name, setName] = useState(""), [otp, setOtp] = useState(""), [err, setErr] = useState(""), [ost, setOst] = useState("idle"); // ost drives the OTP box animation
  const [left, setLeft] = useState(0), [tries, setTries] = useState(0), [lock, setLock] = useState(0), [busy, setBusy] = useState(false);
  const em = email.trim().toLowerCase();
  useEffect(() => { const s = getDb().session; if (s && s.role === "user") { NAV.stack.pop(); navigate("#/"); } else if (s && s.role === "admin") { NAV.stack.pop(); navigate("#/admin"); } }, []);
  useEffect(() => {
    if (left <= 0) return undefined;
    const id = setTimeout(() => setLeft((v) => v - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);
  const send = (e) => {
    if (e) e.preventDefault();
    if (!EMAIL_RE.test(em)) { setErr("Enter a valid email address."); return; }
    setErr(""); setOtp(""); setOst("idle");
    setBusy(true);
    sbSendOtp(em).then(() => { setBusy(false); setStep(1); setLeft(60); toast("OTP sent to " + maskEmail(em)); }).catch((er) => { setBusy(false); setErr(friendlyAuth(er)); });
  };
  const wrong = (msg) => {
    const n = tries + 1; setTries(n);
    if (n >= 5) { setLock(Date.now() + 300000); setTries(0); setErr("Too many wrong attempts. Locked for 5 minutes."); } else setErr(msg(n));
  };
  const check = (code) => {
    if (busy || ost === "success") return;
    if (Date.now() < lock) { setErr("Too many wrong attempts. Please wait a few minutes."); return; }
    if (code.length < OTP_LENGTH) { setErr("Enter the " + OTP_LENGTH + "-digit OTP from your email."); return; }
    setBusy(true); setErr(""); setOst("checking");
    sbVerifyOtp(em, code).then(() => { setBusy(false); setOst("success"); setTimeout(complete, 1800); }) // the green tick plays first, then the login completes
      .catch((er) => { setBusy(false); setOst("error"); wrong(() => friendlyAuth(er)); });
  };
  const verify = (e) => { e.preventDefault(); check(otp); };
  const complete = () => {
    const db = getDb();
    const nm = name.trim();
    const users = db.users || [];
    const known = users.find((u) => u.email === em);
    db.users = known ? users.map((u) => (u.email === em ? { ...u, name: nm || u.name, lastLogin: Date.now() } : u)) : users.concat({ email: em, name: nm, createdAt: Date.now(), lastLogin: Date.now() });
    db.session = { email: em, role: "user", name: nm || (known && known.name) || "", at: Date.now() };
    if (!saveDb(db).ok) toast(T.storageFull[0]);
    onLogin(); toast("Logged in"); navigate("#/");
  };
  return (
    <div className="wrap" style={{ maxWidth: 420, paddingBottom: 48 }}>
      <PageHead pill="Login" plain="" hl="Welcome back." sub="Login with your email and a one-time code to see your buy and sell requests, meetings and saved properties." />
      {step === 0 ? (
        <form className="card" onSubmit={send} noValidate>
          <Field id="l-email" label={tr("Email address")}><input id="l-email" className="inp" type="email" dir="ltr" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck="false" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field id="l-name" label={tr("Your name (optional)")}><input id="l-name" placeholder={ex("name")} className="inp" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <p className="lg-note">{tr("By continuing you agree to the")} <A href="#/legal?tab=terms">{tr("Terms")}</A> {tr("and")} <A href="#/legal?tab=privacy">{tr("Privacy notice")}</A>. {tr("We use your email only to log you in.")}</p>
          <Err m={err} />
          <button type="submit" disabled={busy} className="btn btn-primary" style={{ width: "100%", marginTop: 14 }}>{busy ? "Sending..." : "Send OTP to email"}</button>
        </form>
      ) : (
        <form className="card" onSubmit={verify} noValidate>
          <p className="cb" style={{ marginTop: 0 }}>{tr("We sent a one-time code to")} <b dir="ltr">{maskEmail(em)}</b>. {tr("Check your Inbox and Spam folder.")}</p>
          <div className="fld"><span className="lbl" id="l-otp-lbl">{tr("OTP")}</span><OtpBoxes value={otp} status={ost} label={tr("OTP")} onChange={(v) => { setOtp(v); if (ost !== "checking" && ost !== "success") setOst("idle"); if (v) setErr(""); }} onComplete={check} /></div>
          <Err m={err} />
          <button type="submit" disabled={busy || otp.length < OTP_LENGTH || ost === "success"} className="btn btn-primary" style={{ width: "100%", marginTop: 14 }}>{ost === "success" ? "Verified" : busy ? "Checking..." : "Verify & login"}</button>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14 }}>
            <button type="button" className="btn btn-link" style={{ height: 44 }} onClick={() => { setStep(0); setErr(""); setOtp(""); setOst("idle"); }}>{tr("Change email")}</button>
            <button type="button" className="btn btn-link" style={{ height: 44 }} disabled={left > 0 || busy} onClick={() => send()}>{left > 0 ? "Resend in " + left + "s" : "Resend OTP"}</button>
          </div>
        </form>
      )}
      <p style={{ textAlign: "center", fontSize: 13 }}>{tr("Staff?")} <A href="#/admin" style={{ color: "var(--teal)", fontWeight: 600 }}>{tr("Admin login")}</A></p>
    </div>
  );
}


function RequestHistoryCard({ r }) {
  const { lang } = useLang();
  const buy = r.type === "buy";
  const place = [r.village, r.panchayat, r.block, r.district].filter(Boolean).join(", ");
  const st = Math.min(Math.max(Number(r.status) || 0, 0), STAGES.length - 1);
  const lines = detailLines(r.category, r.details, detailKind(r), "en");
  const when = r.at ? new Date(r.at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";
  const lo = Number(r.budgetMin) > 0 ? fmtINR(Number(r.budgetMin)) : "", hi = Number(r.budgetMax) > 0 ? fmtINR(Number(r.budgetMax)) : "";
  const money = buy ? (lo && hi ? lo + " to " + hi : hi ? "Up to " + hi : lo ? "From " + lo : "") : (Number(r.price) > 0 ? fmtINR(Number(r.price)) : "");
  const size = buy ? [r.areaMin, r.areaMax].filter(Boolean).join(" to ") : (r.area || "");
  const facts = [size ? "Size: " + size + " " + (r.unit || "") : "", money ? (r.rentFlag ? (buy ? "Max rent: " : "Expected rent: ") : buy ? "Budget: " : "Expected price: ") + money + (r.rentFlag ? "/mo" : "") : "", buy && r.purpose ? "For: " + r.purpose : "", buy && r.timeline ? "Timeline: " + r.timeline : "", buy && r.funding ? "Payment: " + r.funding : ""].filter(Boolean);
  return (
    <div className="card reqh">
      <div className="reqh-top"><span className={"rtype " + (buy ? "b" : "s")}>{r.rentFlag ? "RENT" : buy ? "BUY" : "SELL"}</span><b dir="ltr">{r.id}</b><span className="rdate">{when}</span></div>
      <h3 className="ct" style={{ margin: "10px 0 4px" }}>{catName(r.category, "en")}</h3>
      {place && <p className="cb" style={{ margin: "0 0 8px" }}>{place}</p>}
      {facts.length > 0 && <div className="rrow">{facts.map((x) => <span key={x}>{x}</span>)}</div>}
      <div className="rprog" role="img" aria-label={"Status: " + STAGES[st]}>{STAGES.map((s, k) => <i key={s} className={k <= st ? "on" : ""} />)}</div>
      <p className="rstage">{tr("Status:")} <b>{tr(STAGES[st])}</b></p>
      {lines.length > 0 && <details className="rdet"><summary>{buy ? "Your preferences" : "Property details"} ({lines.length})</summary><ul>{lines.map((x) => <li key={x}>{x}</li>)}</ul></details>}
      {r.notes ? <p className="cb" style={{ fontStyle: "italic" }}>“{r.notes}”</p> : null}
      <div className="stack"><A className="btn btn-outline" href="#/track">{tr("Track request")}</A><A className="btn btn-wa" href={waLink(getDb().settings.whatsapp, waText(r.rentFlag ? "rent" : buy ? "buy" : "sell", r, lang))} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={18} />{tr("WhatsApp")}</A></div>
    </div>
  );
}


function DashboardPage({ db, saved, toggle, onLogout }) {
  const [tab, setTab] = useState("req");
  const [mine, setMine] = useState(null);
  const s = db.session;
  const who = s ? (s.email || s.mobile || "") : "";
  useEffect(() => {
    if (!REMOTE || !who) return undefined;
    let dead = false;
    Promise.all([rest("requests", "select=*&order=created_at.desc"), rest("meetings", "select=*&order=created_at.desc")]).then(([a, b]) => { if (!dead) setMine({ requests: a.map(fromReq), meetings: b.map(fromMeeting) }); }).catch(() => {});
    return () => { dead = true; };
  }, [who]);
  if (!s) return <LoginRedirect />;
  const mail = (s.email || "").toLowerCase(), mob = s.mobile || "";
  const isMine = (r) => (mail && ((r.acct || "").toLowerCase() === mail || String(r.email || "").toLowerCase() === mail)) || (mob && r.mobile === mob);
  const byNew = (a, b) => (b.at || 0) - (a.at || 0);
  const reqs = (mine ? mine.requests : (db.requests || []).filter(isMine)).slice().sort(byNew);
  const mts = (mine ? mine.meetings : (db.meetings || []).filter(isMine)).slice().sort(byNew);
  const buys = reqs.filter((r) => r.type === "buy"), sells = reqs.filter((r) => r.type !== "buy");
  const list = allProps().filter((p) => saved.includes(p.id));
  const profile = (db.users || []).find((u) => (mail && u.email === mail) || (mob && u.mobile === mob)) || {};
  const tabs = [["req", "All requests (" + reqs.length + ")"], ["buy", "Buy history (" + buys.length + ")"], ["sell", "Sell history (" + sells.length + ")"], ["mt", "Meetings (" + mts.length + ")"], ["sv", "Saved (" + list.length + ")"], ["pf", "Profile"]];
  const empty = (txt, links) => <div className="card">{txt}<div className="stack" style={{ marginTop: 12 }}>{links}</div></div>;
  const showReqs = (arr, txt) => (arr.length ? arr.map((r) => <RequestHistoryCard key={r.id} r={r} />) : empty(txt, <><A className="btn btn-primary" href="#/buy-request">{tr("Share a buy requirement")}</A><A className="btn btn-outline" href="#/sell">{tr("Submit a sell request")}</A></>));
  return (
    <div className="wrap" style={{ paddingBottom: 48 }}>
      <PageHead pill="Dashboard" plain="Your " hl="dashboard." sub={tr("Signed in as") + " " + (s.email || s.mobile || "")} />
      <div className="dstats">{[["buy", buys.length, "Buy requests"], ["sell", sells.length, "Sell requests"], ["mt", mts.length, "Meetings"]].map(([k, n, l]) => <button key={k} type="button" className="dstat" onClick={() => setTab(k)}><b>{n}</b><span>{l}</span></button>)}</div>
      <div className="chiprow" style={{ marginBottom: 16 }}>{tabs.map(([k, l]) => <button key={k} type="button" className="areachip" aria-pressed={tab === k} style={tab === k ? { background: "var(--teal-soft)", cursor: "pointer", fontWeight: 700 } : { cursor: "pointer" }} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === "req" && showReqs(reqs, "No requests yet.")}
      {tab === "buy" && showReqs(buys, "No buy requests yet. Tell us what you want to buy and we will match it privately.")}
      {tab === "sell" && showReqs(sells, "No sell requests yet.")}
      {tab === "mt" && (mts.length ? mts.map((r) => <div className="card" key={r.id} style={{ marginBottom: 12 }}><b dir="ltr">{r.id}</b><p className="cb">{r.date} · {r.slot} · {r.purpose}</p></div>) : <div className="card">{tr("No meetings yet.")}</div>)}
      {tab === "sv" && (list.length ? <div className="grid pgrid">{list.map((p) => <PropertyCard key={p.id} p={p} saved onToggleSave={toggle} />)}</div> : <div className="card">{tr("Nothing saved yet.")}</div>)}
      {tab === "pf" && <div className="card"><p className="cb" dir="ltr" style={{ marginTop: 0 }}>Email: {s.email || "-"}</p>{(s.name || profile.name) && <p className="cb">Name: {s.name || profile.name}</p>}{mob && <p className="cb" dir="ltr">Mobile: {mob}</p>}{profile.createdAt && <p className="cb">Member since: {new Date(profile.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>}<button type="button" className="btn btn-outline" onClick={onLogout}>Logout</button></div>}
    </div>
  );
}


function LoginRedirect() { useEffect(() => { NAV.stack.pop(); navigate("#/login"); }, []); return null; }

function EmiCard() {
  const [amt, setAmt] = useState("2500000"), [rate, setRate] = useState("9"), [yrs, setYrs] = useState("15");
  const P0 = Number(amt), r = Number(rate) / 1200, n = Number(yrs) * 12;
  const emi = P0 > 0 && n > 0 ? (r > 0 ? (P0 * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : P0 / n) : null;
  return (
    <form className="card" style={{ marginTop: 16 }} onSubmit={(e) => e.preventDefault()}>
      <h3 className="ct">{tr("EMI Calculator")}</h3>
      <Field id="emi-amt" label={tr("Loan amount (₹)")}><input id="emi-amt" placeholder={ex("amt")} className="inp" dir="ltr" inputMode="numeric" value={amt} onChange={(e) => setAmt(e.target.value)} /></Field>
      <Field id="emi-rate" label={tr("Interest rate (% per year)")}><input id="emi-rate" placeholder={ex("rate")} className="inp" dir="ltr" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} /></Field>
      <Field id="emi-yrs" label={tr("Tenure (years)")}><input id="emi-yrs" placeholder={ex("yrs")} className="inp" dir="ltr" inputMode="numeric" value={yrs} onChange={(e) => setYrs(e.target.value)} /></Field>
      <p className="price" style={{ marginTop: 14 }}>{emi ? fmtINR(Math.round(emi)) + " / month" : "–"}</p>
    </form>
  );
}

const COOKIE_SECONDS = 6;

function CookieBanner() {
  // Shows at the very bottom on EVERY visit and closes itself after COOKIE_SECONDS (OK also closes it).
  const [show, setShow] = useState(true);
  useEffect(() => {
    const id = setTimeout(() => setShow(false), COOKIE_SECONDS * 1000);
    return () => clearTimeout(id);
  }, []);
  if (!show) return null;
  const ok = () => { try { window.localStorage.setItem("pm_cookie", "1"); } catch (e) { /* memory only */ } setShow(false); window.dispatchEvent(new Event("pm-cookie")); };
  return <div className="cookie" role="region" aria-label={tr("Cookies")}><span>{tr("We store your language and saved items in your browser.")} <A href="#/legal?tab=cookies" style={{ textDecoration: "underline" }}>{tr("Cookies")}</A></span><button type="button" className="btn btn-primary" style={{ height: 40 }} onClick={ok}>{tr("OK")}</button><i className="cookie-bar" style={{ animationDuration: COOKIE_SECONDS + "s" }} aria-hidden="true" /></div>;
}

export { COOKIE_SECONDS, CookieBanner, DashboardPage, EmiCard, LoginPage, LoginRedirect, RequestHistoryCard, maskEmail };
