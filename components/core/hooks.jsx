"use client";
import React, { useEffect, useRef } from "react";



// ---------- SHARED HOOKS ----------
const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function useSwipe(onLeft, onRight) {
  const x0 = useRef(null);
  return {
    onTouchStart: (e) => { x0.current = e.touches[0].clientX; },
    onTouchEnd: (e) => {
      if (x0.current === null) return;
      const dx = e.changedTouches[0].clientX - x0.current;
      x0.current = null;
      if (Math.abs(dx) > 40) (dx < 0 ? onLeft : onRight)();
    },
  };
}

function useFocusTrap(active, ref, onEsc) {
  useEffect(() => {
    if (!active || !ref.current) return undefined;
    const node = ref.current;
    const prev = document.activeElement;
    const sel = 'a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])';
    const first = node.querySelector(sel);
    if (first) first.focus();
    const onKey = (e) => {
      if (e.key === "Escape") { onEsc(); return; }
      if (e.key !== "Tab") return;
      const items = Array.from(node.querySelectorAll(sel));
      if (!items.length) return;
      const a = items[0], z = items[items.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); if (prev && prev.focus) prev.focus(); };
  }, [active, ref, onEsc]);
}

export { prefersReducedMotion, useFocusTrap, useSwipe };
