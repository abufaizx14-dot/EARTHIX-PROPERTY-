"use client";
import React, { useEffect, useState } from "react";
import { tr } from "@/lib/i18n";

export function OfflineBanner() {
  const [on, setOn] = useState(true);
  useEffect(() => { if (typeof navigator !== "undefined" && navigator.onLine === false) setOn(false); const u = () => setOn(true), d = () => setOn(false); window.addEventListener("online", u); window.addEventListener("offline", d); return () => { window.removeEventListener("online", u); window.removeEventListener("offline", d); }; }, []);
  return on ? null : <div className="offline" role="status">{tr("You are offline. Saved data still works; sending WhatsApp needs internet.")}</div>;
}

