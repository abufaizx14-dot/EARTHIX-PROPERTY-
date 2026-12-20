"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Heading, pick, useLang } from "@/components/core/lang";
import { BRAND, CATEGORIES, IMG, LANG_IDX } from "@/lib/app/constants";
import { CatCard, HOME_CATS } from "@/components/home/CatCard";
import { HeroCard } from "@/components/home/HeroCard";
import { prefersReducedMotion, useSwipe } from "@/components/core/hooks";
import { HOME_ACTIVE } from "@/components/forms/hints";
import { Icon, SafeImg } from "@/components/core/media";
import { navigate } from "@/lib/app/nav";
import { HERO_CATS } from "@/components/core/Logo";
import { openInfo, svc } from "@/components/home/Info";
import { HeroExtras } from "@/components/home/DealStrip";
import { SHAYARI } from "@/lib/app/seed";
import { getDb } from "@/lib/app/store";
import { isRtl } from "@/lib/i18n";
import { A } from "@/components/core/A";



// ---------- HERO PHOTO SLIDER ----------
function HeroSlider({ slides, idxRef }) {
  const { t } = useLang();
  const list = slides && slides.length ? slides : IMG.hero;
  const [i, setI] = useState(0);
  const paused = useRef(false);
  const n = list.length;
  useEffect(() => { if (idxRef) idxRef.current = i; }, [i, idxRef]);
  const go = useCallback((d) => setI((v) => (v + d + n) % n), [n]);
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const id = setInterval(() => { if (!paused.current && HOME_ACTIVE.v && !document.hidden) go(1); }, 4500);
    return () => clearInterval(id);
  }, [go]);
  const sw = useSwipe(() => go(1), () => go(-1));
  const cats = ["farmland", "plots", "roadtouch", "house", "shop"];
  return (
    <div className="slider" onTouchStart={(e) => { paused.current = true; sw.onTouchStart(e); }} onTouchEnd={(e) => { sw.onTouchEnd(e); paused.current = false; }}>
      <div className="track" style={{ transform: "translateX(" + (isRtl() ? i : -i) * 100 + "%)" }}>
        {list.map((src, k) => <div className="slide" key={k}><SafeImg src={src} category={cats[k % 5]} alt={"Saharsa property " + (k + 1)} width={900} height={675} eager={k === 0} /></div>)}
      </div>
      <button type="button" className="arrow l" aria-label={t("prev")} onClick={() => go(-1)}><Icon name="chevL" /></button>
      <button type="button" className="arrow r" aria-label={t("next")} onClick={() => go(1)}><Icon name="chevR" /></button>
      <div className="dots">{list.map((_, k) => <button key={k} type="button" className={k === i ? "on" : ""} aria-label={"Slide " + (k + 1)} aria-pressed={k === i} onClick={() => setI(k)} />)}</div>
    </div>
  );
}


// ---------- HERO BANNER SLIDER (sits right under the header; admin can add unlimited slides) ----------
const HERO_THEMES = {
  orange: ["hsl(calc(var(--hue) + 4) calc(100% * var(--sat)) calc(61.8% * var(--lum)))", "hsl(calc(var(--hue) + 1) calc(81.7% * var(--sat)) calc(50.6% * var(--lum)))"], sunset: ["hsl(calc(var(--hue) - 7) calc(88.4% * var(--sat)) calc(55.9% * var(--lum)))", "hsl(calc(var(--hue) - 12) calc(85.9% * var(--sat)) calc(38.8% * var(--lum)))"], green: ["#2E9E5B", "#14683A"], teal: ["#1FA3A3", "#0E6B78"],
  navy: ["#3A5BC7", "#1B2F7A"], maroon: ["#B8324F", "#6E1230"], gold: ["#F2B31E", "#C47A0A"], plum: ["#8A4FD0", "#4B2487"],
};
const HERO_DEFAULT = [
  { icon: "🏡", theme: "orange", title: ["Verified land, plots & houses in Saharsa", "सहरसा में सत्यापित ज़मीन, प्लॉट और मकान", "سہرسہ میں تصدیق شدہ زمین، پلاٹ اور مکان"], sub: ["Farmland, road-touch plots, houses and shops, each checked by our admin.", "खेत, रोड-टच प्लॉट, मकान और दुकानें, हर एक हमारे एडमिन द्वारा जाँची हुई।", "کھیت، روڈ ٹچ پلاٹ، مکان اور دکانیں، ہر ایک ہمارے ایڈمن سے جانچی ہوئی۔"], cta: ["Browse properties", "प्रॉपर्टी देखें", "پراپرٹیاں دیکھیں"], href: "#/buy" },
  { icon: "🤝", theme: "sunset", title: ["Sell privately, never publicly", "निजी तौर पर बेचें, सार्वजनिक नहीं", "نجی طور پر بیچیں، عوامی نہیں"], sub: ["Your name, number and papers never go on a public board.", "आपका नाम, नंबर और काग़ज़ात कभी सार्वजनिक नहीं होते।", "آپ کا نام، نمبر اور کاغذات کبھی عوامی نہیں ہوتے۔"], cta: ["Sell property", "प्रॉपर्टी बेचें", "پراپرٹی بیچیں"], href: "#/sell" },
  { icon: "🔑", theme: "teal", title: ["Rent a home, shop or hostel", "किराए पर घर, दुकान या हॉस्टल", "کرائے پر گھر، دکان یا ہاسٹل"], sub: ["Tell us what you need. We match it privately.", "बताइए आपको क्या चाहिए। हम निजी तौर पर मिलान करेंगे।", "بتائیں آپ کو کیا چاہیے۔ ہم نجی طور پر ملاپ کریں گے۔"], cta: ["Rent property", "किराए की प्रॉपर्टी", "کرائے کی پراپرٹی"], href: "#/rent" },
  { icon: "💰", theme: "gold", title: ["Commission told upfront", "कमीशन पहले ही बताया जाता है", "کمیشن پہلے ہی بتایا جاتا ہے"], sub: ["No hidden charge. You hear the figure before any talk begins.", "कोई छिपा शुल्क नहीं। बात शुरू होने से पहले रकम बता दी जाती है।", "کوئی چھپا چارج نہیں۔ بات شروع ہونے سے پہلے رقم بتا دی جاتی ہے۔"], cta: ["How it works", "यह कैसे काम करता है", "یہ کیسے کام کرتا ہے"], href: "#/how-it-works" },
  { icon: "📅", theme: "navy", title: ["Book a free meeting", "मुफ़्त मीटिंग बुक करें", "مفت میٹنگ بک کریں"], sub: ["Come with copies of your papers. No advance money, ever.", "काग़ज़ों की कॉपी लेकर आइए। कभी कोई एडवांस नहीं।", "کاغذات کی کاپی لے کر آئیں۔ کبھی کوئی ایڈوانس نہیں۔"], cta: ["Book a meeting", "मीटिंग बुक करें", "میٹنگ بک کریں"], href: "#/book-meeting" },
  { icon: "🛡️", theme: "green", title: ["Admin-verified listings", "एडमिन द्वारा सत्यापित लिस्टिंग", "ایڈمن سے تصدیق شدہ لسٹنگ"], sub: ["Every listing is checked for documents before it is shown.", "हर लिस्टिंग दिखाने से पहले उसके काग़ज़ जाँचे जाते हैं।", "ہر لسٹنگ دکھانے سے پہلے اس کے کاغذات جانچے جاتے ہیں۔"], cta: ["See verified listings", "सत्यापित लिस्टिंग देखें", "تصدیق شدہ لسٹنگ دیکھیں"], href: "#/buy?verified=1" },
  { icon: "🔒", theme: "plum", title: ["Your details stay private", "आपकी जानकारी निजी रहती है", "آپ کی تفصیلات نجی رہتی ہیں"], sub: ["Introductions happen only after both sides say yes.", "परिचय तभी होता है जब दोनों पक्ष हाँ कहें।", "تعارف تبھی ہوتا ہے جب دونوں فریق ہاں کہیں۔"], cta: ["Track my request", "मेरा अनुरोध ट्रैक करें", "میری درخواست ٹریک کریں"], href: "#/track" },
  { icon: "🧮", theme: "maroon", title: ["Free EMI & unit tools", "मुफ़्त EMI और यूनिट टूल्स", "مفت EMI اور یونٹ ٹولز"], sub: ["Convert katha, bigha and sq ft, and plan your loan in seconds.", "कट्ठा, बीघा और वर्ग फ़ुट बदलें, और लोन का हिसाब सेकंडों में लगाएँ।", "کٹھا، بیگھا اور مربع فٹ بدلیں، اور لون کا حساب سیکنڈوں میں لگائیں۔"], cta: ["Open tools", "टूल्स खोलें", "ٹولز کھولیں"], href: "#/tools" },
];
// Admin slides (objects) win; old photo-only settings (strings) and missing data fall back to the 8 defaults.
function heroList(raw) {
  const out = (Array.isArray(raw) ? raw : []).filter((x) => x && typeof x === "object" && x.on !== false && (x.img || (x.title && x.title.some && x.title.some(Boolean))));
  return out.length ? out : HERO_DEFAULT;
}
function HeroBanner({ slides, onBook }) {
  const { lang } = useLang();
  const list = heroList(slides);
  const n = list.length;
  const rtl = typeof document !== "undefined" && isRtl();
  const [i, setI] = useState(0);
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);
  const paused = useRef(false), st = useRef(null), box = useRef(null);
  const cur = i >= n ? 0 : i;
  const go = useCallback((d) => setI((v) => ((v >= n ? 0 : v) + d + n) % n), [n]);
  // Slide pictures other than the first are downloaded only after the page has loaded and the browser is idle (or when the visitor swipes),
  // and then only the visible slide and its two neighbours. Before, all pictures were requested together with the first screen.
  const [warm, setWarm] = useState(false);
  const [seen, setSeen] = useState([0]);
  useEffect(() => {
    if (n < 2) return undefined;
    let t = 0;
    const fire = () => { t = window.setTimeout(() => setWarm(true), 1200); };
    const idle = () => { if ("requestIdleCallback" in window) window.requestIdleCallback(fire, { timeout: 5000 }); else fire(); };
    if (document.readyState === "complete") idle(); else window.addEventListener("load", idle, { once: true });
    return () => { window.clearTimeout(t); window.removeEventListener("load", idle); };
  }, [n]);
  useEffect(() => {
    if (n < 2 || (!warm && cur === 0)) return;
    setSeen((v) => { const add = [cur, (cur + 1) % n, (cur - 1 + n) % n].filter((k) => v.indexOf(k) < 0); return add.length ? v.concat(add) : v; });
  }, [warm, cur, n]);
  useEffect(() => {
    if (n < 2 || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return undefined;
    const id = setInterval(() => { if (warm && !paused.current && HOME_ACTIVE.v && !document.hidden) go(1); }, 5200);
    return () => clearInterval(id);
  }, [go, n, warm]);
  const down = (e) => { if (e.pointerType === "mouse" && e.button !== 0) return; st.current = { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId, on: false }; paused.current = true; };
  const move = (e) => {
    const s = st.current; if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (!s.on && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { s.on = true; setDragging(true); try { box.current.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } }
    if (s.on) setDrag(n > 1 ? dx : dx * 0.2);
  };
  const end = (e) => {
    const s = st.current; st.current = null; paused.current = false;
    if (!s || !s.on) return;
    const dx = e.clientX - s.x, fast = Math.abs(dx) / Math.max(1, Date.now() - s.t) > 0.45;
    setDragging(false); setDrag(0);
    if (n > 1 && (Math.abs(dx) > 55 || (fast && Math.abs(dx) > 24))) go(((dx < 0) !== rtl) ? 1 : -1);
  };
  const open = (e, href) => { if (href === "#/book-meeting" && onBook) { e.preventDefault(); onBook(); } };
  const cta = (s) => { const v = pick(s.cta, lang); return v || ""; };
  return (
    <section className="hbn" aria-roledescription="carousel" aria-label="Highlights" onMouseEnter={() => { paused.current = true; }} onMouseLeave={() => { paused.current = false; }}>
      <div className="hbn-view" ref={box} onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
        <div className="hbn-track" style={{ transform: "translateX(calc(" + (rtl ? cur : -cur) * 100 + "% + " + drag + "px))", transition: dragging ? "none" : undefined }}>
          {list.map((s, k) => {
            const g = HERO_THEMES[s.theme] || HERO_THEMES.orange;
            return (
              <div className={"hbn-slide" + (s.img ? " ph" : "")} key={k} role="group" aria-roledescription="slide" aria-label={(k + 1) + " / " + n} aria-hidden={k !== cur} style={s.img ? undefined : { background: "linear-gradient(135deg," + g[0] + "," + g[1] + ")" }}>
                {s.img ? <>{(k === 0 || seen.indexOf(k) >= 0) && <SafeImg src={s.img} category="plots" alt="" width={800} height={470} eager={k === 0} />}<i className="hbn-ov" /></> : <><i className="hbn-c1" /><i className="hbn-c2" /></>}
                <div className="hbn-body">
                  {s.icon ? <span className="hbn-ic" aria-hidden="true">{s.icon}</span> : null}
                  <div className="hbn-tx">
                    <h2 className="hbn-t">{pick(s.title, lang)}</h2>
                    {pick(s.sub, lang) ? <p className="hbn-s">{pick(s.sub, lang)}</p> : null}
                  </div>
                </div>
                {cta(s) && s.href ? <A className="hbn-cta" href={s.href} aria-label={cta(s) + (pick(s.title, lang) ? " – " + pick(s.title, lang) : "")} tabIndex={k === cur ? 0 : -1} onClick={(e) => open(e, s.href)}>{cta(s)} <span aria-hidden="true">›</span></A> : null}
              </div>
            );
          })}
        </div>
      </div>
      <span className="hbn-count" aria-live="off">{cur + 1}/{n}</span>
      {n > 1 && <button type="button" className="hbn-arr l" aria-label="Previous" onClick={() => go(rtl ? 1 : -1)}>{rtl ? "›" : "‹"}</button>}
      {n > 1 && <button type="button" className="hbn-arr r" aria-label="Next" onClick={() => go(rtl ? -1 : 1)}>{rtl ? "‹" : "›"}</button>}
      {n > 1 && n <= 12 && <div className="hbn-dots"><span className="hbn-n" aria-hidden="true">{String(cur + 1).padStart(2, "0")}</span><div className="hbn-segs">{list.map((s, k) => <button type="button" key={k} className={k === cur ? "on" : k < cur ? "past" : ""} aria-label={"Slide " + (k + 1) + " / " + n} aria-current={k === cur ? "true" : undefined} onClick={() => setI(k)} />)}</div><span className="hbn-n end" aria-hidden="true">{String(n).padStart(2, "0")}</span></div>}
    </section>
  );
}


// ---------- HERO (banner slider first, then pill, H1, subtitle, buttons, meeting link, gold line, chips) ----------

// ---------- HERO ACTIONS: the Buy / Sell / Rent / Book-a-meeting choices, shown right under the hero slides ----------
function HeroActions({ onBook }) {
  const { lang, t } = useLang();
  const L = (en, hi, ur) => [en, hi, ur][LANG_IDX[lang] ?? 0];
  const cards = [
    ["#/buy", "home", t("buyProperty"), L("Browse verified land, plots and houses, or tell us what you need.", "सत्यापित ज़मीन, प्लॉट और मकान देखें, या अपनी ज़रूरत बताएँ।", "تصدیق شدہ زمین، پلاٹ اور مکان دیکھیں، یا اپنی ضرورت بتائیں۔")],
    ["#/sell", "rupee", t("sellProperty"), L("Share a few details and we find buyers privately.", "कुछ जानकारी दें, हम निजी तौर पर ख़रीदार ढूँढेंगे।", "کچھ معلومات دیں، ہم نجی طور پر خریدار ڈھونڈیں گے۔")],
    ["#/rent", "users", t("rentProperty"), L("Give a property on rent, or find one to rent.", "किराये पर प्रॉपर्टी दें या किराये के लिए ढूँढें।", "کرائے پر پراپرٹی دیں یا کرائے کے لیے ڈھونڈیں۔")],
  ];
  return (
    <section className="hact wrap" aria-label={L("Get started", "शुरू करें", "شروع کریں")}>
      <div className="hact-head">
        <span className="hact-kicker">{L("Get started", "शुरू करें", "شروع کریں")}</span>
        <h2>{L("What would you like to do?", "आप क्या करना चाहते हैं?", "آپ کیا کرنا چاہتے ہیں؟")}</h2>
        <p>{L("Pick one. It takes about a minute and nothing is published.", "एक चुनें। करीब एक मिनट लगता है और कुछ भी सार्वजनिक नहीं होता।", "ایک چنیں۔ تقریباً ایک منٹ لگتا ہے اور کچھ بھی عام نہیں ہوتا۔")}</p>
      </div>
      <div className="hact-grid">
        {cards.map(([href, ic, title, sub]) => <A key={href} className="hact-card" href={href}><span className="hact-ic" aria-hidden="true"><Icon name={ic} size={24} /></span><span className="hact-tx"><b>{title}</b><small>{sub}</small></span><span className="hact-go" aria-hidden="true">›</span></A>)}
        <button type="button" className="hact-card meet" onClick={onBook}><span className="hact-ic" aria-hidden="true"><Icon name="calendar" size={24} /></span><span className="hact-tx"><b>{t("bookMeeting")}</b><small>{L("Free first meeting · No advance money", "पहली मीटिंग मुफ़्त · कोई एडवांस नहीं", "پہلی ملاقات مفت · کوئی ایڈوانس نہیں")}</small></span><span className="hact-go" aria-hidden="true">›</span></button>
      </div>
    </section>
  );
}

function Hero({ settings, onBook }) {
  const { t } = useLang();
  // The empty hero area no longer opens the Buy page when tapped: touching the screen while scrolling used to open it by accident. Only real buttons and links navigate.
  return (
    <div className="hero-click" role="group" aria-label={t("browse")}>
      <HeroCard settings={settings} onBook={onBook} />
      <HeroBanner slides={settings.heroSlides} onBook={onBook} />
      <HeroActions onBook={onBook} />
      <section className="hero-x"><HeroExtras /></section>
    </div>
  );
}


// ---------- A. SHAYARI BAND ----------
const SH_BUBS = [[8, 9, 8, 0], [24, 14, 10, 1.8], [46, 8, 7, 3.4], [66, 16, 11, 0.9], [84, 10, 9, 2.6], [94, 7, 8, 4.4]];

const shWords = (text, base) => String(text || "").split(/\s+/).filter(Boolean).map((w, k) => <React.Fragment key={k}>{k ? " " : null}<span className="sw" style={{ "--d": (base + k * 0.09).toFixed(2) + "s" }}>{w}</span></React.Fragment>);

function ShayariBand({ settings }) {
  const { lang } = useLang();
  const lines = (settings.shayari && settings.shayari[lang]) || SHAYARI[lang];
  const [i, setI] = useState(0);
  const paused = useRef(false);
  const n = lines.length;
  const go = useCallback((d) => setI((v) => (v + d + n) % n), [n]);
  useEffect(() => { setI(0); }, [lang]);
  useEffect(() => {
    const id = setInterval(() => { if (!paused.current && HOME_ACTIVE.v && !document.hidden) go(1); }, 6000);
    return () => clearInterval(id);
  }, [go]);
  const sw = useSwipe(() => go(1), () => go(-1));
  const pair = lines[i % n];
  return (
    <section className="shayari" aria-label="Shayari" onTouchStart={(e) => { paused.current = true; sw.onTouchStart(e); }} onTouchEnd={(e) => { sw.onTouchEnd(e); paused.current = false; }}>
      <div className="shcard">
        <div className="bubwrap" aria-hidden="true">{SH_BUBS.map((b, k) => <span key={k} className="bub" style={{ "--l": b[0] + "%", "--s": b[1] + "px", "--d": b[2] + "s", "--dl": b[3] + "s" }} />)}</div>
        <span className="shq" aria-hidden="true">“</span><span className="shq r" aria-hidden="true">“</span>
        <div className="orn" aria-hidden="true">✦ ✦ ✦</div>
        <div key={lang + "-" + i} aria-live="polite">
          <p className="l1">{shWords(pair[0], 0)}</p>
          <i className="shdiv" aria-hidden="true" />
          <p className="l2">{shWords(pair[1], 0.35 + String(pair[0]).split(/\s+/).length * 0.09)}</p>
        </div>
        <div className="shsign">
          <div className="sig">{"— " + BRAND[LANG_IDX[lang] ?? 0]}</div>
          <b className="shrole">{pick(["Founder", "संस्थापक", "بانی"], lang)}</b>
          <b className="shname">ABUZAR GAFFARI</b>
        </div>
        <div className="orn" aria-hidden="true" style={{ marginTop: 12 }}>✦ ✦ ✦</div>
        <div className="sdots">{lines.map((_, k) => <button key={k} type="button" className={k === i ? "on" : ""} aria-label={"Shayari " + (k + 1)} aria-pressed={k === i} onClick={() => setI(k)} />)}</div>
      </div>
    </section>
  );
}


// ---------- B. CATEGORIES ----------
function SectionHead({ pill, id, sub }) {
  return (
    <div className="sec-head">
      <span className="pill">{pill}</span>
      <Heading id={id} />
      {sub ? <p className="sub">{sub}</p> : null}
    </div>
  );
}

function CategoriesSection() {
  const { lang, t } = useLang();
  const i = LANG_IDX[lang] ?? 0;
  const more = CATEGORIES.length - HOME_CATS.length;
  return (
    <section className="sec" id="sec-categories">
      <div className="wrap">
        <SectionHead pill={t("pillCats")} id="cats" />
        <div className="cgrid">
          {HOME_CATS.map((s) => <CatCard key={s} slug={s} />)}
        </div>
        <A className="cc-all" href="#/categories">
          <span className="cc-all-t"><b>{t("viewAllCats")}</b><small>{["+" + more + " more categories — land, homes, shops, hostels and more", "+" + more + " और श्रेणियाँ — ज़मीन, मकान, दुकान, हॉस्टल और बहुत कुछ", "+" + more + " مزید زمرے — زمین، مکان، دکان، ہوسٹل اور بہت کچھ"][i]}</small></span>
          <span className="cc-all-go" aria-hidden="true">›</span>
        </A>
        <div className="cc-ctas">
          <A className="cc-cta" href="#/sell"><span className="tile"><Icon name="rupee" /></span><b>{t("wantSell")}</b><i aria-hidden="true">›</i></A>
          <A className="cc-cta" href="#/rent"><span className="tile"><Icon name="home" /></span><b>{t("wantRent")}</b><i aria-hidden="true">›</i></A>
        </div>
      </div>
    </section>
  );
}

export { CategoriesSection, HERO_DEFAULT, HERO_THEMES, Hero, HeroBanner, HeroSlider, SH_BUBS, SectionHead, heroList, ShayariBand, shWords };
