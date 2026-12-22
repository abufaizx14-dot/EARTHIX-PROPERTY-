// Run: npm test   (uses Node's built-in test runner, nothing to install)
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { MOBILE_RE, EMAIL_RE, str, consentOf, cleanReport } from "../lib/validate.js";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const walk = (d, out = []) => { for (const f of fs.readdirSync(path.join(root, d), { withFileTypes: true })) { if (["node_modules", ".next", ".open-next"].includes(f.name)) continue; const p = d + "/" + f.name; f.isDirectory() ? walk(p, out) : out.push(p); } return out; };

test("mobile numbers: Indian 10 digits starting 6-9", () => {
  for (const ok of ["9876543210", "6000000000", "7999999999"]) assert.ok(MOBILE_RE.test(ok), ok);
  for (const bad of ["5876543210", "987654321", "98765432100", "98765 43210", "abcdefghij", ""]) assert.ok(!MOBILE_RE.test(bad), bad);
});
test("email check", () => {
  assert.ok(EMAIL_RE.test("a@b.com")); assert.ok(!EMAIL_RE.test("a@b")); assert.ok(!EMAIL_RE.test("a b@c.com"));
});
test("str trims and cuts", () => { assert.equal(str("  hi  ", 10), "hi"); assert.equal(str("abcdef", 3), "abc"); assert.equal(str(null, 5), ""); });

test("DPDP: no consent, no save", () => {
  assert.equal(consentOf({}), null);
  assert.equal(consentOf({ consent: { accepted: false } }), null);
  assert.equal(consentOf({ consent: { accepted: "true" } }), null);   // must be the real boolean
  assert.equal(consentOf(null), null);
});
test("DPDP: consent proof keeps version, language and OUR clock", () => {
  const fixed = () => new Date("2026-12-12T10:00:00Z");
  const c = consentOf({ consent: { accepted: true, version: "2026-12-11<script>", lang: "xx", at: "1999-01-01" } }, fixed);
  assert.equal(c.version, "2026-12-11script");   // junk characters removed
  assert.equal(c.lang, "en");                     // unknown language falls back
  assert.equal(c.at, "2026-12-12T10:00:00.000Z"); // browser time is ignored
});
test("error reports: path only, no query, no hash, nothing empty", () => {
  assert.equal(cleanReport({}), null);
  assert.equal(cleanReport("x"), null);
  const r = cleanReport({ m: "boom", u: "/en/sell?name=Ramesh&mobile=9876543210#x", s: "stack", w: "page!!" });
  assert.equal(r.u, "/en/sell"); assert.equal(r.w, "page"); assert.equal(r.m, "boom");
  assert.equal(cleanReport({ m: "x", u: "javascript:alert(1)" }).u, "/");
});

test("PWA: manifest is valid and every icon exists with the stated size", () => {
  const m = JSON.parse(read("public/manifest.webmanifest"));
  for (const k of ["name", "short_name", "start_url", "display", "background_color", "theme_color", "icons"]) assert.ok(m[k], k);
  assert.equal(m.display, "standalone");
  assert.ok(m.icons.some((i) => i.sizes === "512x512" && i.purpose === "maskable"));
  for (const i of m.icons) {
    const b = fs.readFileSync(path.join(root, "public", i.src));
    assert.equal(b.readUInt32BE(16) + "x" + b.readUInt32BE(20), i.sizes, i.src);  // PNG width x height
  }
});
test("PWA: service worker never touches API, admin or form posts", () => {
  const sw = read("public/sw.js");
  assert.match(sw, /method !== "GET"/); assert.match(sw, /\/api\//); assert.match(sw, /admin/);
  assert.match(sw, /offline\.html/);
});
test("performance: logo stays small", () => { assert.ok(fs.statSync(path.join(root, "public/logo.webp")).size < 60000); });
test("SEO: brand spellings are in the structured data and files exist", () => {
  const seo = read("lib/seo.js");
  for (const v of ["Earthix", "EarthixProperty", "Earthix Property"]) assert.ok(seo.includes('"' + v + '"'), v);
  assert.ok(fs.existsSync(path.join(root, "public/og.jpg")));
  assert.ok(fs.existsSync(path.join(root, "public/og-earthix.jpg")));
  assert.match(read("app/robots.js"), /sitemap/);
});

test("security: the service_role key is never read in browser code", () => {
  for (const f of walk("components").concat(walk("lib/app"), ["app/globals.css"])) {
    if (!/\.(jsx?|mjs)$/.test(f)) continue;
    assert.ok(!/SERVICE_ROLE|service_role/.test(read(f)), f);
  }
});
test("brand: the old name is gone from the source", () => {
  for (const f of walk("components").concat(walk("lib"), walk("app"))) {
    if (!/\.(jsx?|mjs)$/.test(f) || f === "lib/app/consent.js") continue;   // consent.js moves the old storage names across once, so it names them
    const t = read(f).replace(/hello@propertymilan\.in/g, "");   // old e-mail kept only so saved settings can be upgraded
    assert.ok(!/Property ?Milan|propertymilan|\bpm_(consent|lang|saved)/i.test(t), f);
  }
});
test("DPDP: the consent tick is asked at the last step, not inside the forms' first step", () => {
  for (const f of ["Sell", "BuyRequest", "Rent", "Enquiry", "Meeting"]) {
    const t = read("components/forms/" + f + ".jsx");
    assert.ok(t.includes("useConsentGate"), f);
    assert.ok(!/<ConsentBox/.test(t), f + " still shows the box inside the form");
  }
});
test("OTP: six boxes", () => { assert.match(read("lib/otp/index.js"), /OTP_LENGTH = 6/); assert.ok(read("components/pages/Account.jsx").includes("<OtpBoxes")); });

// ---- Admin login lock: 3 tries -> 30 min -> 1 try -> 1 hour -> 1 try -> 24 hours -> 1 try -> 24 hours ----
import { guardFresh, guardAttempt, guardStatus, guardWait } from "../lib/adminGuard.js";
test("admin lock: exactly the rule asked for", () => {
  const MIN = 60e3; let t = 1e12, st = guardFresh();
  const bad = () => { st = guardAttempt(st, false, t); return guardStatus(st, t); };
  assert.equal(guardStatus(st, t).triesLeft, 3);
  assert.equal(bad().triesLeft, 2); assert.equal(bad().triesLeft, 1);
  let s = bad(); assert.equal(s.lockedFor, 30 * 60);                       // 3rd wrong try -> 30 min
  st = guardAttempt(st, true, t); assert.equal(guardStatus(st, t).lockedFor, 30 * 60);   // correct password while locked: still locked
  t += 29 * MIN; assert.ok(guardStatus(st, t).lockedFor > 0);
  t += 2 * MIN; assert.equal(guardStatus(st, t).lockedFor, 0); assert.equal(guardStatus(st, t).triesLeft, 1);   // 1 try after 30 min
  s = bad(); assert.equal(s.lockedFor, 3600);                                // wrong -> 1 hour
  t += 61 * MIN; assert.equal(guardStatus(st, t).triesLeft, 1);
  s = bad(); assert.equal(s.lockedFor, 24 * 3600);                           // wrong -> 24 hours
  t += 24 * 3600e3 + 1000; assert.equal(guardStatus(st, t).triesLeft, 1);
  s = bad(); assert.equal(s.lockedFor, 24 * 3600);                           // and 24 hours again, every time
});
test("admin lock: a correct login clears the count", () => {
  let st = guardFresh(); const t = 1e12;
  st = guardAttempt(st, false, t); st = guardAttempt(st, false, t); st = guardAttempt(st, true, t);
  assert.deepEqual(guardStatus(st, t), { lockedFor: 0, triesLeft: 3, stage: 0 });
});
test("admin lock: countdown text", () => { assert.equal(guardWait(1781), "29 min 41 s"); assert.equal(guardWait(86399), "23 h 59 min"); assert.equal(guardWait(9), "9 s"); });
test("admin lock: database patch has the same numbers", () => {
  const sql = read("supabase/patch-2026-12-12-admin-guard.sql");
  assert.match(sql, /then 3 else 1/); assert.match(sql, /interval '30 minutes'/); assert.match(sql, /interval '1 hour'/); assert.match(sql, /interval '24 hours'/);
  assert.match(sql, /hook_password_verification_attempt/);
});
test("admin login: the browser never calls the password endpoint itself", () => {
  assert.ok(!/signInWithPassword/.test(read("lib/app/backend.js")));
  assert.match(read("app/api/admin/login/route.js"), /admin_guard_status/);
});

test("close buttons: none uses the menu-button class (it is hidden on desktop)", () => {
  for (const f of walk("components")) { if (!f.endsWith(".jsx")) continue; assert.ok(!/className="burger"[^>]*>\s*<Icon name="close"/.test(read(f)), f); }
});
test("login: no tick box, only a notice", () => { const t = read("components/pages/Account.jsx"); assert.ok(!t.includes('id="l-consent"')); assert.ok(t.includes("lg-note")); });

test("round 25: image limit and one-page forms", async () => {
  const fs = await import("node:fs");
  const img = fs.readFileSync(new URL("../lib/app/image.js", import.meta.url), "utf8");
  assert.match(img, /IMG_MAX_INPUT = 2 \* 1024 \* 1024/);
  assert.match(img, /image\/webp/);
  for (const f of ["Sell", "BuyRequest", "Rent"]) {
    const s = fs.readFileSync(new URL("../components/forms/" + f + ".jsx", import.meta.url), "utf8");
    assert.match(s, /<FormProgress /, f + " shows the progress pipeline");
    assert.doesNotMatch(s, /step === 0|setStep\(/, f + " has no steps left");
  }
});

test("round 28: install name, splash colour, image drop", () => {
  const m = JSON.parse(fs.readFileSync(path.join(root, "public/manifest.webmanifest"), "utf8"));
  assert.equal(m.name, "Earthix Property");
  assert.equal(m.short_name, "Earthix Property");
  assert.equal(m.background_color, "#ffffff");
  assert.ok(fs.existsSync(path.join(root, "components/admin/ImgDrop.jsx")));
  const adm = fs.readFileSync(path.join(root, "components/admin/Admin.jsx"), "utf8");
  assert.match(adm, /AdmPublish/);
});

test("round 29: centre Done card, categories and admin redirect", () => {
  assert.ok(fs.existsSync(path.join(root, "components/admin/AdminUi.jsx")));
  const shell = fs.readFileSync(path.join(root, "components/AppShell.jsx"), "utf8");
  assert.match(shell, /<DoneCard /);
  const adm = fs.readFileSync(path.join(root, "components/admin/Admin.jsx"), "utf8");
  assert.match(adm, /<AdmSub /);
  assert.match(adm, /adm-savebar/);
  const acc = fs.readFileSync(path.join(root, "components/pages/Account.jsx"), "utf8");
  assert.match(acc, /s\.role === "admin"/);
});

test("round 30: cookie card, welcome once, Urdu keeps layout", () => {
  const cm = fs.readFileSync(path.join(root, "components/layout/ConsentManager.jsx"), "utf8");
  assert.match(cm, /Reject all/);
  assert.match(cm, /"timeout"/);
  assert.doesNotMatch(cm, /Accept preferences/);
  const pp = fs.readFileSync(path.join(root, "components/pages/PropertyPages.jsx"), "utf8");
  assert.match(pp, /earthix_property_welcome_seen/);
  const lay = fs.readFileSync(path.join(root, "app/[locale]/layout.js"), "utf8");
  assert.doesNotMatch(lay, /"rtl"/);
});

test("round 31: the website menu shows admin sections inside the admin", () => {
  const h = fs.readFileSync(path.join(root, "components/layout/Header.jsx"), "utf8");
  assert.match(h, /__pmAdm/);
  assert.match(h, /View Website/); // Round 44: the old "Back to website" button became the View Website card
  const adm = fs.readFileSync(path.join(root, "components/admin/Admin.jsx"), "utf8");
  assert.doesNotMatch(adm, /adm-menubtn/);
});

test("round 34: fonts do not block, unused font gone, real counters, no public admin link, headers", () => {
  const head = read("lib/app/head.js"), layout = read("app/[locale]/layout.js");
  assert.ok(!/Cormorant/.test(head), "unused Cormorant font removed");
  assert.ok(/fontBootScript\(locale\)/.test(layout) && /<noscript><link rel="stylesheet"/.test(layout), "fonts are added by a script, plain link only inside noscript");
  assert.ok(/return <span>\{to\}<\/span>/.test(read("components/home/Info.jsx")), "counter renders the real number");
  assert.ok(!/#\/admin/.test(read("components/layout/Footer.jsx")), "no admin link in the footer");
  const cfg = read("next.config.js");
  assert.ok(/Strict-Transport-Security/.test(cfg) && /Cross-Origin-Opener-Policy/.test(cfg));
  const llms = read("public/llms.txt");
  assert.ok(/^# /.test(llms) && /^> /m.test(llms) && /\]\(https:\/\/earthixproperty\.in/.test(llms), "llms.txt follows the format");
  assert.ok(/seen\.indexOf\(k\) >= 0/.test(read("components/home/HeroCard.jsx")), "hero slides after the first are mounted lazily");
});

test("round 35: no invented availability, no guessed social links, sample listings never verified", () => {
  const m = read("components/forms/Meeting.jsx");
  assert.ok(!/Filling fast|Few left|free slots/.test(m), "calendar shows no invented fill state");
  assert.ok(!/search\/top|explore\/search/.test(read("components/layout/SocialMap.jsx")), "no search-page stand-in for social icons");
  const s = read("lib/app/sample.js");
  assert.ok(/SEED_ID/.test(s) && /verified: false/.test(s), "sample helper clears the verified flag");
  // Round 43: the owner asked to remove the "Sample listing" / "Illustrative image" tags from cards. Sample listings are still never shown as verified (checked above).
  assert.ok(!/showcaseTag|"illustrative"/.test(read("components/property/PropertyCard.jsx")), "sample tags were removed on request");
});

test("round 36: hero trust strip is a direct child of the card, tools page uses the studio", () => {
  const h = read("components/home/HeroCard.jsx");
  assert.ok(h.indexOf('className="hc-chips"') > h.indexOf('</div>', h.indexOf('className="hc-body"')), "chips are outside hc-body");
  assert.ok(/ToolsStudio/.test(read("components/pages/PropertyPages.jsx")));
  const ts = read("components/tools/ToolsStudio.jsx");
  assert.ok(/id="emi-amt"/.test(ts) && /id="cv-val"/.test(ts) && /type="range"/.test(ts));
});

test("round 37: english branded home title, nosnippet footer, correct domain fallback", () => {
  const seo = fs.readFileSync(path.join(root, "lib/seo.js"), "utf8");
  assert.ok(seo.includes("Premium Land, Plots & Homes in Saharsa"));
  assert.ok(!seo.includes("Zameen, Plot, Ghar, Dukan"));
  assert.ok(seo.includes("OG_IMAGE_PATH"));
  assert.ok(fs.readFileSync(path.join(root, "components/layout/Footer.jsx"), "utf8").includes("data-nosnippet"));
  assert.ok(!fs.readFileSync(path.join(root, "lib/app/constants.js"), "utf8").includes("eartixproperty"));
});

test("round 39: placements choose pages, slots, layout and size", async () => {
  const m = await import("../lib/app/placements.js");
  const all = [{ id: "a" }, { id: "b", featured: true }, { id: "c", visible: false }, { id: "d" }];
  const pl = m.cleanPlacement({ id: "x", pages: ["buy", "nope"], slot: "top", layout: "grid", size: "l", ids: ["d", "c", "zz", "a"] });
  assert.deepEqual(pl.pages, ["buy"]);
  assert.deepEqual(m.placementItems(pl, all).map((p) => p.id), ["d", "a"]);   // order kept, hidden and missing skipped
  assert.deepEqual(m.placementItems({ ...pl, source: "featured", count: 3 }, all).map((p) => p.id), ["b"]);
  assert.deepEqual(m.placementItems({ ...pl, source: "latest", count: 2 }, all).map((p) => p.id), ["d", "b"]);
  const s = { placements: [pl, { ...pl, id: "y", on: false }, { id: "z", slot: "home:after-reviews", pages: [], ids: ["a"] }] };
  assert.equal(m.placementsFor(s, "buy", "top").length, 1);
  assert.equal(m.placementsFor(s, "sell", "top").length, 0);
  assert.equal(m.placementsFor(s, "home", "home:after-reviews").length, 1);   // home slots always belong to home
  assert.equal(m.cleanPlacement({ layout: "x", size: "q" }).layout, "slider");
});

test("round 48: hero card accepts the short /api/media/ pictures the server sends", () => {
  const src = fs.readFileSync(new URL("../components/home/HeroCard.jsx", import.meta.url), "utf8");
  assert.ok(/const hcOk = .*\\\/api\\\/media\\\//.test(src));
});

test("round 50: CSP uses a nonce instead of unsafe-inline for scripts", async () => {
  const { buildCsp, makeNonce } = await import("../lib/csp.js");
  const n = makeNonce();
  assert.ok(/^[A-Za-z0-9+/=]{20,}$/.test(n) && n !== makeNonce());
  const strict = buildCsp(n, false);
  const scriptSrc = strict.split("; ").find((x) => x.startsWith("script-src"));
  assert.ok(scriptSrc.includes("'nonce-" + n + "'") && !scriptSrc.includes("unsafe-inline"));
  assert.ok(/frame-src [^;]*challenges\.cloudflare\.com/.test(strict) && /upgrade-insecure-requests/.test(strict));
  assert.ok(buildCsp("", true).includes("script-src 'self' 'unsafe-inline'"), "emergency switch");
  assert.ok(/nonce=\{nonce\}/.test(read("app/[locale]/layout.js")) && /x-nonce/.test(read("middleware.js")));
});

test("round 52: Newsletter success message can use L3 (was 'L3 is not defined')", () => {
  const src = read("components/home/Reviews.jsx");
  assert.ok(/import \{ L3 \} from "@\/lib\/app\/content"/.test(src) && /L3\(lang, "Thank you! You are subscribed\./.test(src));
});
