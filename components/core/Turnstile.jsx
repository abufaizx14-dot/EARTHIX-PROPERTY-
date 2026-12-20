"use client";
import React, { useEffect, useRef } from "react";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";
let scriptPromise = null;
function loadScript() {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!scriptPromise) scriptPromise = new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true; s.defer = true;
    s.onload = () => res(window.turnstile); s.onerror = () => { scriptPromise = null; rej(new Error("turnstile_load_failed")); };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

// Cloudflare Turnstile widget. `token` is "" until solved; set it back to "" to reset the widget after a failed submit.
export function Turnstile({ token, onToken }) {
  const box = useRef(null), widget = useRef(null), had = useRef(false);
  useEffect(() => {
    let dead = false, io = null;
    const start = () => loadScript().then((ts) => {
      if (dead || !box.current || widget.current !== null) return;
      widget.current = ts.render(box.current, { sitekey: SITE_KEY, callback: (t) => onToken(t), "expired-callback": () => onToken(""), "error-callback": () => onToken("") });
    }).catch(() => { /* shown as an error by the form: the token stays empty */ });
    // The ~600 KiB Cloudflare script is fetched only when the check is about to be seen (or touched), not on page load.
    if (typeof IntersectionObserver === "undefined") start();
    else { io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); io = null; start(); } }, { rootMargin: "300px" }); io.observe(box.current); }
    return () => { dead = true; if (io) io.disconnect(); try { if (widget.current !== null && window.turnstile) window.turnstile.remove(widget.current); } catch (e) { /* ignore */ } widget.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (token) { had.current = true; return; }
    if (had.current && widget.current !== null && window.turnstile) { had.current = false; try { window.turnstile.reset(widget.current); } catch (e) { /* ignore */ } }
  }, [token]);
  return <div ref={box} className="cf-turnstile" style={{ minHeight: 65 }} />;
}
