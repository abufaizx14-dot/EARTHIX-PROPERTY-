"use client";
import { useEffect } from "react";
import { looksStale, reloadOnce } from "@/lib/app/reload";
// Last safety net: if the whole page crashes (even the layout), try one quiet reload, otherwise show a simple retry screen.
export default function GlobalError({ error, reset }) {
  useEffect(() => { if (looksStale(error)) reloadOnce(); }, [error]);
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#fff", color: "#1b1b2b" }}>
        <div style={{ maxWidth: 440, margin: "0 auto", padding: "72px 20px", textAlign: "center" }}>
          <h1 style={{ fontSize: 24 }}>Earthix Property</h1>
          <p style={{ color: "#555", lineHeight: 1.6 }}>The page could not open just now. Please try once more.<br />पेज अभी नहीं खुल पाया। कृपया एक बार फिर कोशिश करें।</p>
          <button type="button" onClick={() => { try { reset(); } catch (e) { window.location.reload(); } }} style={{ padding: "12px 22px", borderRadius: 12, border: 0, background: "#6d28d9", color: "#fff", fontSize: 16 }}>Try again · दोबारा</button>
          <p style={{ marginTop: 18 }}><a href="/" style={{ color: "#6d28d9" }}>Home · होम</a></p>
        </div>
      </body>
    </html>
  );
}
