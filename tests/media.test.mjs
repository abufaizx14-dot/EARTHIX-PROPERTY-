import test from "node:test";
import assert from "node:assert/strict";
import { stripMedia, mediaFile } from "../lib/mediaStrip.js";

const big = "data:image/webp;base64," + "QUJD".repeat(600);
test("uploaded pictures leave the data and are served by name", () => {
  const src = { settings: { heroCard: { items: [{ src: big }, { src: "https://x.test/a.jpg" }] }, logo: big }, n: 1 };
  const out = stripMedia(src);
  const u = out.settings.heroCard.items[0].src;
  assert.match(u, /^\/api\/media\/[a-z0-9]+\.webp$/);
  assert.equal(out.settings.logo, u);
  assert.equal(out.settings.heroCard.items[1].src, "https://x.test/a.jpg");
  assert.equal(mediaFile(u.split("/").pop()).type, "image/webp");
  assert.equal(src.settings.logo, big, "the original is not changed");
  assert.equal(stripMedia(src), out, "same input is only processed once");
});
test("short data strings stay as they are", () => {
  assert.equal(stripMedia({ a: "data:image/png;base64,AAAA" }).a, "data:image/png;base64,AAAA");
});
