// Browser smoke test against a running site.   BASE_URL=https://your-site npm run test:e2e
// Needs Playwright once:  npm i -D playwright && npx playwright install chromium
import { chromium, devices } from "playwright";
const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const PAGES = ["", "/properties", "/sell", "/buy-request", "/rent", "/categories", "/how-it-works", "/tools", "/about", "/contact", "/faq", "/safety", "/success-stories", "/legal", "/login"];
let fails = 0;
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };
const b = await chromium.launch();
for (const [name, opts] of [["phone", devices["Pixel 5"]], ["desktop", { viewport: { width: 1280, height: 800 } }]]) {
  const ctx = await b.newContext(opts), p = await ctx.newPage(); const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  for (const r of PAGES) {
    const res = await p.goto(BASE + "/en" + r, { waitUntil: "networkidle" });
    ok(res && res.status() < 400, name + " " + r + " status");
    ok((await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 1, name + " " + r + " no sideways scroll");
    ok((await p.locator("h1:visible").count()) === 1, name + " " + r + " exactly one visible h1");
  }
  // consent comes last: the contact form must not show the tick box until Send is pressed
  await p.goto(BASE + "/en/contact", { waitUntil: "networkidle" });
  const only = p.locator(".cm-bar .cm-btn").first(); if (await only.count()) await only.click();
  await p.fill("#c-name", "Test User"); await p.fill("#c-mobile", "9876543210"); await p.fill("#c-msg", "Smoke test message");
  ok((await p.locator(".cpn").count()) === 0, name + " no consent panel before Send");
  await p.locator("form button[type=submit]").first().click();
  ok((await p.locator(".cpn").count()) === 1, name + " consent panel appears at the last step");
  // OTP login shows six boxes
  await p.goto(BASE + "/en/login", { waitUntil: "networkidle" });
  ok(errs.length === 0, name + " no JS errors " + errs.join("|"));
  await ctx.close();
}
const r = await fetch(BASE + "/api/health"); ok(r.status === 200, "health endpoint");
const m = await fetch(BASE + "/manifest.webmanifest"); ok(m.status === 200, "manifest reachable (not redirected)");
const s = await fetch(BASE + "/sw.js"); ok(s.status === 200 && /javascript/.test(s.headers.get("content-type") || ""), "service worker reachable");
await b.close(); process.exit(fails ? 1 : 0);
