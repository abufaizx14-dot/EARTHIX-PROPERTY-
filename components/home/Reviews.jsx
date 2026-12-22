"use client";
import React, { useEffect, useRef, useState } from "react";
import { LANG_IDX } from "@/lib/app/constants";
import { Heading, pick, useLang } from "@/components/core/lang";
import { SEED_REVIEWS, rvInitial } from "@/lib/app/seed";
import { getDb, saveDb } from "@/lib/app/store";
import { EMAIL_RE, makeId } from "@/lib/app/helpers";
import { Icon } from "@/components/core/media";
import { allReviews } from "@/lib/app/live";
import { Section } from "@/components/pages/MorePages2";
import { SectionHead } from "@/components/home/HomeSections";
import { PickBtn } from "@/components/forms/FormKit";
import { REMOTE, submitRemote } from "@/lib/app/backend";
import { consentProof, optGet, optSet } from "@/lib/app/consent";
import { useConsentGate } from "@/components/forms/ConsentBox";
import { QUEUED_MSG } from "@/lib/app/backend";
import { L3 } from "@/lib/app/content";
import { tr } from "@/lib/i18n";


// ---------- REVIEWS: same layout as Google Maps (rating summary, star bars, sort, helpful, owner reply, write a review) ----------
const RV_COLORS = ["#C2490A", "#1A73E8", "#188038", "#9334E6", "#D93025", "#B06000", "#007B83", "#5F6368"];

const rvRating = (r) => { const n = Math.round(Number(r.rating)); return n >= 1 && n <= 5 ? n : 5; };

const rvColor = (name) => { let h = 0; String(name || "").split("").forEach((c) => { h = (h * 31 + c.charCodeAt(0)) >>> 0; }); return RV_COLORS[h % RV_COLORS.length]; };

// the "3 weeks ago" text depends on the clock, so it is written after the page has loaded (server and browser would never agree on it)
function RvAgo({ at, lang }) {
  const [s, setS] = useState("");
  useEffect(() => { setS(rvAgo(at, lang)); }, [at, lang]);
  return <span className="rv-ago">{s}</span>;
}
function rvAgo(at, lang) {
  const t0 = Number(at);
  if (!t0) return "";
  const days = Math.max(0, Math.floor((Date.now() - t0) / 86400000));
  try {
    const f = new Intl.RelativeTimeFormat(lang === "hi" ? "hi" : lang === "ur" ? "ur" : "en", { numeric: "auto" });
    if (days < 1) return f.format(0, "day");
    if (days < 7) return f.format(-days, "day");
    if (days < 30) return f.format(-Math.floor(days / 7), "week");
    if (days < 365) return f.format(-Math.floor(days / 30), "month");
    return f.format(-Math.floor(days / 365), "year");
  } catch (e) { return ""; }
}

// Reviewer photo: centre-crop to a small square so it stays light (about 10 KB).
function rvAvatar(file, size = 160) {
  return new Promise((res, rej) => {
    if (!file || !/^image\//.test(file.type) || file.size > 10 * 1024 * 1024) { rej(new Error("bad")); return; }
    const fr = new FileReader();
    fr.onerror = rej;
    fr.onload = () => {
      const im = new Image();
      im.onerror = rej;
      im.onload = () => {
        const s = Math.min(im.width, im.height);
        const c = document.createElement("canvas");
        c.width = size; c.height = size;
        c.getContext("2d").drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, size, size);
        res(c.toDataURL("image/jpeg", 0.8));
      };
      im.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

function rvVoted() { try { return JSON.parse((optGet("earthix_property_helpful") || "[]") || "[]"); } catch (e) { return []; } }

const Stars = ({ value, size = 16 }) => (
  <span className="rv-stars" style={{ fontSize: size }} role="img" aria-label={Number(value).toFixed(1) + " / 5"}>
    <span className="rv-sb" aria-hidden="true">★★★★★</span>
    <span className="rv-sf" aria-hidden="true" style={{ width: Math.max(0, Math.min(5, value)) * 20 + "%" }}>★★★★★</span>
  </span>
);

function RvAvatar({ r }) {
  const [bad, setBad] = useState(false);
  if (r.photo && !bad) return <img className="rv-av rv-ph" src={r.photo} alt={r.name} width="48" height="48" loading="lazy" onError={() => setBad(true)} />;
  return <span className="rv-av" style={{ background: rvColor(r.name) }} aria-hidden="true">{rvInitial(r.name)}</span>;
}

function ReviewItem({ r, lang, voted, onHelpful }) {
  const [more, setMore] = useState(false);
  const L = (en, hi, ur) => [en, hi, ur][LANG_IDX[lang] ?? 0];
  const txt = pick(r.text, lang) || "";
  const role = pick(r.role, lang) || "";
  const reply = r.reply ? pick(r.reply, lang) : "";
  const long = txt.length > 170;
  return (
    <article className="rv-item">
      <div className="rv-top">
        <RvAvatar r={r} />
        <div className="rv-who"><b>{r.name}</b>{role ? <small>{role}</small> : null}</div>
      </div>
      <div className="rv-meta"><Stars value={rvRating(r)} size={15} />{r.at ? <RvAgo at={r.at} lang={lang} /> : null}</div>
      <p className={"rv-text" + (more ? " open" : "")}>{txt}</p>
      {long && <button type="button" className="rv-more" onClick={() => setMore((v) => !v)}>{more ? L("Less", "कम दिखाएँ", "کم دکھائیں") : L("More", "और पढ़ें", "مزید پڑھیں")}</button>}
      {reply ? <div className="rv-reply"><b>{L("Response from the owner", "मालिक का जवाब", "مالک کا جواب")}</b><p>{reply}</p></div> : null}
      <div className="rv-act">
        <button type="button" className={"rv-help" + (voted ? " on" : "")} aria-pressed={voted} onClick={() => onHelpful(r.id)}>
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z" /></svg>
          {L("Helpful", "उपयोगी", "مفید")}{r.helpful ? " · " + r.helpful : ""}
        </button>
      </div>
    </article>
  );
}

function ReviewForm({ onClose, onDone }) {
  const { lang } = useLang();
  const L = (en, hi, ur) => [en, hi, ur][LANG_IDX[lang] ?? 0];
  const [name, setName] = useState(""), [place, setPlace] = useState(""), [text, setText] = useState("");
  const [rate, setRate] = useState(0), [hov, setHov] = useState(0), [err, setErr] = useState(""), [photo, setPhoto] = useState(""), [pb, setPb] = useState(false);
  useEffect(() => {
    const k = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, [onClose]);
  const pickPhoto = (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    setPb(true); setErr("");
    rvAvatar(f).then((u) => { setPhoto(u); setPb(false); }).catch(() => { setPb(false); setErr(L("Could not read this photo. Try a JPG or PNG under 10 MB.", "यह फ़ोटो नहीं खुल सकी। 10 MB से छोटी JPG या PNG आज़माएँ।", "یہ تصویر نہیں کھل سکی۔ 10 MB سے چھوٹی JPG یا PNG آزمائیں۔")); });
  };
  const submit = (e) => {
    e.preventDefault();
    if (name.trim().length < 2) { setErr(L("Enter your name.", "अपना नाम डालें।", "اپنا نام درج کریں۔")); return; }
    if (!rate) { setErr(L("Tap the stars to give a rating.", "रेटिंग देने के लिए सितारों पर टैप करें।", "ریٹنگ دینے کے لیے ستاروں پر ٹیپ کریں۔")); return; }
    if (text.trim().length < 10) { setErr(L("Write at least 10 characters.", "कम से कम 10 अक्षर लिखें।", "کم از کم 10 حروف لکھیں۔")); return; }
    let last = 0; try { last = Number(optGet("earthix_property_rv_last") || 0); } catch (x) { last = 0; }
    if (Date.now() - last < 60000) { setErr(L("Please wait a minute before posting another review.", "दूसरी समीक्षा डालने से पहले कृपया एक मिनट रुकें।", "دوسرا جائزہ ڈالنے سے پہلے براہِ کرم ایک منٹ رکیں۔")); return; }
    const d = getDb();
    d.reviews = (d.reviews || SEED_REVIEWS.map((x) => ({ ...x }))).concat({ id: makeId("RV"), name: name.trim(), role: [place.trim()], text: [text.trim()], rating: rate, at: Date.now(), helpful: 0, visible: false, pending: true, ...(photo ? { photo } : {}) });
    saveDb(d);
    optSet("earthix_property_rv_last", String(Date.now()));
    window.dispatchEvent(new Event("pm-db"));
    onDone();
  };
  const shown = hov || rate;
  return (
    <div>
      <div className="rv-bg" onPointerDown={onClose} aria-hidden="true" />
      <form className="rv-modal" role="dialog" aria-modal="true" aria-label={L("Write a review", "समीक्षा लिखें", "جائزہ لکھیں")} onSubmit={submit} noValidate>
        <div className="rv-mh"><b>{L("Write a review", "समीक्षा लिखें", "جائزہ لکھیں")}</b><button type="button" className="xbtn" style={{ width: 40, height: 40 }} aria-label={L("Close", "बंद करें", "بند کریں")} onClick={onClose}><Icon name="close" size={20} /></button></div>
        <div className="rv-pick" role="radiogroup" aria-label={L("Your rating", "आपकी रेटिंग", "آپ کی ریٹنگ")} onMouseLeave={() => setHov(0)}>
          {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={rate === n} aria-label={n + " / 5"} className={shown >= n ? "on" : ""} onMouseEnter={() => setHov(n)} onClick={() => setRate(n)}>★</button>)}
        </div>
        <div className="rv-phw">
          {photo ? <img className="rv-ph rv-phbig" src={photo} alt="" width="72" height="72" /> : <span className="rv-av rv-phbig rv-phempty" aria-hidden="true">{name.trim() ? rvInitial(name) : "+"}</span>}
          <div className="rv-phb">
            <label className="btn btn-outline" style={{ height: 40, padding: "0 16px", cursor: "pointer" }}>{pb ? L("Please wait…", "रुकिए…", "رکیے…") : photo ? L("Change photo", "फ़ोटो बदलें", "تصویر بدلیں") : L("Add your photo", "अपनी फ़ोटो जोड़ें", "اپنی تصویر لگائیں")}<input type="file" accept="image/*" hidden onChange={pickPhoto} /></label>
            {photo ? <button type="button" className="rv-clear" style={{ margin: 0 }} onClick={() => setPhoto("")}>{L("Remove", "हटाएँ", "ہٹائیں")}</button> : <small>{L("Optional", "वैकल्पिक", "اختیاری")}</small>}
          </div>
        </div>
        <label className="lbl" htmlFor="rv-name">{L("Your name", "आपका नाम", "آپ کا نام")}</label>
        <input id="rv-name" className="inp" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        <label className="lbl" htmlFor="rv-place" style={{ marginTop: 12 }}>{L("Work and place (optional)", "काम और जगह (वैकल्पिक)", "کام اور جگہ (اختیاری)")}</label>
        <input id="rv-place" className="inp" maxLength={60} placeholder={L("e.g. Farmer, Salkhua", "जैसे: किसान, सालखुआ", "مثلاً: کسان، سالتھوا")} value={place} onChange={(e) => setPlace(e.target.value)} />
        <label className="lbl" htmlFor="rv-text" style={{ marginTop: 12 }}>{L("Your experience", "आपका अनुभव", "آپ کا تجربہ")}</label>
        <textarea id="rv-text" className="inp" style={{ height: 110, padding: 12 }} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} placeholder={L("Tell others what it was like to work with us.", "दूसरों को बताइए कि हमारे साथ काम कैसा रहा।", "دوسروں کو بتائیں کہ ہمارے ساتھ کام کیسا رہا۔")} />
        {err ? <div className="err" role="alert">{err}</div> : null}
        <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: 14 }}>{L("Post review", "समीक्षा भेजें", "جائزہ بھیجیں")}</button>
        <p className="rv-note">{L("Your review appears after our team checks it.", "आपकी समीक्षा हमारी टीम की जाँच के बाद दिखेगी।", "آپ کا جائزہ ہماری ٹیم کی جانچ کے بعد دکھایا جائے گا۔")}</p>
      </form>
    </div>
  );
}

function Reviews() {
  const { lang, t } = useLang();
  const L = (en, hi, ur) => [en, hi, ur][LANG_IDX[lang] ?? 0];
  const [sort, setSort] = useState("rel"), [star, setStar] = useState(0), [pos, setPos] = useState({ s: true, e: false });
  const row = useRef(null);
  const [form, setForm] = useState(false), [thanks, setThanks] = useState(false), [voted, setVoted] = useState(rvVoted), [, bump] = useState(0);
  const all = allReviews();
  const n = all.length;
  const counts = [0, 0, 0, 0, 0, 0];
  all.forEach((r) => { counts[rvRating(r)] += 1; });
  const avg = n ? all.reduce((a, r) => a + rvRating(r), 0) / n : 0;
  const list = (star ? all.filter((r) => rvRating(r) === star) : all.slice());
  const at = (r) => Number(r.at) || 0;
  if (sort === "new") list.sort((a, b) => at(b) - at(a));
  else if (sort === "hi") list.sort((a, b) => rvRating(b) - rvRating(a) || (b.helpful || 0) - (a.helpful || 0));
  else if (sort === "lo") list.sort((a, b) => rvRating(a) - rvRating(b));
  else list.sort((a, b) => (b.helpful || 0) - (a.helpful || 0));
  const rtl = () => typeof document !== "undefined" && document.documentElement.dir === "rtl";
  const measure = () => {
    const el = row.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth - 2, x = Math.abs(el.scrollLeft);
    setPos((p) => (p.s === (x <= 2) && p.e === (x >= max) ? p : { s: x <= 2, e: x >= max }));
  };
  const go = (d) => { const el = row.current; if (el) el.scrollBy({ left: d * (rtl() ? -1 : 1) * el.clientWidth * 0.85, behavior: "smooth" }); };
  useEffect(() => {
    const el = row.current;
    if (el) el.scrollTo({ left: 0 });
    const raf = requestAnimationFrame(measure);   // read layout after paint, not during the first render (avoids a forced reflow)
    window.addEventListener("resize", measure);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", measure); };
  }, [star, sort, n]);
  const helpful = (id) => {
    if (voted.includes(id)) return;
    const d = getDb();
    d.reviews = (d.reviews || SEED_REVIEWS.map((x) => ({ ...x }))).map((r) => (r.id === id ? { ...r, helpful: (r.helpful || 0) + 1 } : r));
    saveDb(d);
    const v = voted.concat(id);
    setVoted(v);
    optSet("earthix_property_helpful", JSON.stringify(v));
    bump((x) => x + 1);
  };
  return (
    <Section alt id="sec-reviews">
      <SectionHead pill={t("pillRev")} id="reviews" sub={t("subRev")} />
      <div className="rv">
        <div className="rv-sum">
          <div className="rv-big">
            <div className="rv-num" dir="ltr">{n ? avg.toFixed(1) : "–"}</div>
            <Stars value={avg} size={20} />
            <div className="rv-cnt">{L(n + " reviews", n + " समीक्षाएँ", n + " جائزے")}</div>
          </div>
          <div className="rv-bars">
            {[5, 4, 3, 2, 1].map((k) => (
              <button key={k} type="button" className={"rv-bar" + (star === k ? " on" : "")} aria-pressed={star === k} onClick={() => { setStar(star === k ? 0 : k); }}>
                <span className="rv-k" dir="ltr">{k}</span>
                <span className="rv-track"><span className="rv-fill" style={{ width: (n ? (counts[k] / n) * 100 : 0) + "%" }} /></span>
                <span className="rv-c" dir="ltr">{counts[k]}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="rv-tools">
          <button type="button" className="btn btn-primary rv-write" onClick={() => { setThanks(false); setForm(true); }}>{L("Write a review", "समीक्षा लिखें", "جائزہ لکھیں")}</button>
          <label className="rv-sortl"><span>{L("Sort by", "क्रम", "ترتیب")}</span>
            <PickBtn className="rv-pick" noSearch title={L("Sort by", "क्रमबद्ध करें", "ترتیب")} value={sort} onChange={setSort} options={[{ v: "rel", l: L("Most relevant", "सबसे प्रासंगिक", "سب سے متعلقہ") }, { v: "new", l: L("Newest", "सबसे नया", "سب سے نیا") }, { v: "hi", l: L("Highest rating", "सबसे ऊँची रेटिंग", "سب سے اونچی ریٹنگ") }, { v: "lo", l: L("Lowest rating", "सबसे कम रेटिंग", "سب سے کم ریٹنگ") }]} />
          </label>
        </div>
        {thanks && <div className="rv-thanks" role="status">{L("Thank you! Your review will appear after our team checks it.", "धन्यवाद! आपकी समीक्षा हमारी टीम की जाँच के बाद दिखेगी।", "شکریہ! آپ کا جائزہ ہماری ٹیم کی جانچ کے بعد دکھایا جائے گا۔")}</div>}
        {star > 0 && <button type="button" className="rv-clear" onClick={() => setStar(0)}>{"★ " + star + " · " + L("Clear filter", "फ़िल्टर हटाएँ", "فلٹر ہٹائیں")}</button>}
        {list.length > 0 && (
          <div className="rv-car">
            <button type="button" className="rv-nav rv-prev" aria-label={L("Previous reviews", "पिछली समीक्षाएँ", "پچھلے جائزے")} disabled={pos.s} onClick={() => go(-1)}>‹</button>
            <div className="rv-row" ref={row} onScroll={measure} tabIndex={0} aria-label={L("Customer reviews, swipe sideways", "ग्राहक समीक्षाएँ, बगल में स्वाइप करें", "گاہکوں کے جائزے، سائیڈ میں سوائپ کریں")}>
              {list.map((r) => <ReviewItem key={r.id} r={r} lang={lang} voted={voted.includes(r.id)} onHelpful={helpful} />)}
            </div>
            <button type="button" className="rv-nav rv-next" aria-label={L("Next reviews", "अगली समीक्षाएँ", "اگلے جائزے")} disabled={pos.e} onClick={() => go(1)}>›</button>
          </div>
        )}
        {!list.length && <div className="card" style={{ textAlign: "center" }}>{L("No reviews yet. Be the first to write one.", "अभी कोई समीक्षा नहीं। पहली समीक्षा आप लिखें।", "ابھی کوئی جائزہ نہیں۔ پہلا جائزہ آپ لکھیں۔")}</div>}
      </div>
      {form && <ReviewForm onClose={() => setForm(false)} onDone={() => { setForm(false); setThanks(true); }} />}
    </Section>
  );
}


function Newsletter({ toast }) {
  const { t, lang } = useLang();
  const [email, setEmail] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false), [okMsg, setOkMsg] = useState("");
  const cg = useConsentGate("news");
  const submit = (e) => {
    e.preventDefault();
    if (busy) return;
    setOkMsg("");
    if (!EMAIL_RE.test(email.trim())) { setErr("Enter a valid email."); return; }
    setErr("");
    cg.ask(() => {
      setBusy(true);
      submitRemote("subscribe", { p_email: email.trim(), consent: consentProof(lang) }).then((res) => {
        setBusy(false);
        if (!res.ok) { setErr(res.error); return; }
        const m = res.queued ? QUEUED_MSG : L3(lang, "Thank you! You are subscribed.", "धन्यवाद! आप सब्सक्राइब हो गए।", "شکریہ! آپ سبسکرائب ہو گئے۔");
        setOkMsg(m); toast(m); setEmail(""); setErr("");
      }).catch((x) => { setBusy(false); setErr("Could not send. Please try again. (code " + String((x && x.message) || "js").replace(/[^\w .:-]/g, "").slice(0, 40) + ")"); });
    });
  };
  return (
    <Section id="sec-news">
      <form onSubmit={submit} noValidate onChange={cg.watch} style={{ maxWidth: 420, margin: "0 auto", textAlign: "center" }}>
        <span className="tile" style={{ width: 56, height: 56, borderRadius: 16, margin: "0 auto 16px" }}><Icon name="mail" size={26} /></span>
        <Heading id="news" /><p className="sub">{t("newsLine")}</p>
        <input id="news-email" className="inp" type="email" dir="ltr" autoComplete="email" inputMode="email" placeholder={t("emailPh")} aria-label={tr("Email")} value={email} onChange={(e) => { setEmail(e.target.value); setOkMsg(""); }} />
        {err && <div role="alert" style={{ color: "var(--error)", fontSize: 12.8, textAlign: "start" }}>{err}</div>}
        {okMsg && <div role="status" style={{ color: "#0b6b3a", fontWeight: 700, fontSize: 14, margin: "10px 0" }}>{"\u2713 " + okMsg}</div>}
        {cg.on ? <div style={{ textAlign: "start" }}>{cg.render(busy, email)}</div> : <button type="submit" disabled={busy} className="btn" style={{ background: "var(--a11y-d)", color: "#fff", height: 44, padding: "0 28px", marginTop: 12 }}>{t("subscribe")}</button>}
        <p style={{ fontSize: 14, color: "var(--muted)" }}>{t("noSpam")}</p>
      </form>
    </Section>
  );
}

export { Newsletter, RV_COLORS, RvAvatar, rvAvatar, ReviewForm, ReviewItem, Reviews, Stars, rvAgo, rvColor, rvRating, rvVoted };
