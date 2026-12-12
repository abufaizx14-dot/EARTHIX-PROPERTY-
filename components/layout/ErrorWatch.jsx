"use client";
import { useEffect } from "react";
import { reportError } from "@/lib/app/report";

// Catches errors nobody handled and sends a tiny report to /api/log (so you get an alert instead of hearing from a customer).
export function ErrorWatch() {
  useEffect(() => {
    const onErr = (e) => reportError(e.error || e.message, "window");
    const onRej = (e) => reportError(e.reason, "promise");
    window.addEventListener("error", onErr);
    window.addEventListener("unhandledrejection", onRej);
    return () => { window.removeEventListener("error", onErr); window.removeEventListener("unhandledrejection", onRej); };
  }, []);
  return null;
}
