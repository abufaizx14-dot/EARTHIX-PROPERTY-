"use client";
import { useEffect } from "react";
import { reportError } from "@/lib/app/report";
import { looksStale, reloadOnce } from "@/lib/app/reload";
// Shown instead of a blank page if a page crashes. Keeps the header/footer, offers a retry and the phone number path via Contact.
export default function PageError({ error, reset }) {
  useEffect(() => { if (looksStale(error) && reloadOnce()) return; reportError(error, "page"); }, [error]);
  return (
    <div className="wrap" style={{ maxWidth: 520, textAlign: "center", padding: "64px 20px" }}>
      <h1 className="h2">Something went wrong · कुछ गड़बड़ हो गई</h1>
      <p className="sub">Please try again. If it keeps happening, call or WhatsApp us from the Contact page.<br />दोबारा कोशिश करें। फिर भी न चले तो Contact पेज से कॉल या WhatsApp करें।</p>
      <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap", marginTop: 18 }}>
        <button type="button" className="btn btn-primary" onClick={() => reset()}>Try again · दोबारा</button>
        <a className="btn btn-outline" href="/">Home · होम</a>
      </div>
    </div>
  );
}
