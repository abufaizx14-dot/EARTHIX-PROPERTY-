"use client";
import React, { useEffect, useLayoutEffect, useRef } from "react";
import { OTP_LENGTH } from "@/lib/otp";

// ---------- One box per digit. Wrong code: red, shake, red cross. Right code: green, the boxes slide together and become a green circle with a tick. ----------
// status: "idle" | "checking" | "error" | "success". The parent owns the status and the code; this component only draws and handles typing.
// ERROR_MS is how long the red state is shown before the boxes are cleared (the parent then gets onChange("")).
const ERROR_MS = 1500;

function OtpBoxes({ value, onChange, onComplete, status = "idle", length = OTP_LENGTH, label, autoFocus = true, disabled = false }) {
  const refs = useRef([]);
  const rowRef = useRef(null);
  const vref = useRef(value); // latest code, so focus moves right after a keystroke never read a stale value
  vref.current = value;
  const setV = (v) => { vref.current = v; onChange(v); };
  const digits = Array.from({ length }, (_, i) => value[i] || "");
  const locked = disabled || status === "success" || status === "checking";
  const focusAt = (i) => { const el = refs.current[Math.max(0, Math.min(length - 1, i))]; if (el) el.focus(); };
  useEffect(() => { if (autoFocus) focusAt(0); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // wrong code: show the red state, then clear the boxes and start again from the first one
  useEffect(() => {
    if (status !== "error") return undefined;
    const id = setTimeout(() => { onChange(""); focusAt(0); }, ERROR_MS);
    return () => clearTimeout(id);
  }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  // right code: tell every box how far it must slide to reach the middle of the row
  useLayoutEffect(() => {
    if (status !== "success" || !rowRef.current) return;
    const mid = rowRef.current.offsetWidth / 2;
    refs.current.forEach((el) => { if (el) el.style.setProperty("--dx", mid - (el.offsetLeft + el.offsetWidth / 2) + "px"); });
  }, [status]);

  const commit = (str) => {
    const s = str.replace(/\D/g, "").slice(0, length);
    setV(s);
    if (s.length === length && onComplete) onComplete(s);
    return s;
  };
  const onInput = (i, e) => {
    const raw = e.target.value.replace(/\D/g, "");
    if (!raw) { const d = digits.slice(); d[i] = ""; setV(d.join("")); return; }
    if (raw.length > 1) { const s = commit((vref.current.slice(0, i) + raw).slice(0, length)); focusAt(s.length >= length ? length - 1 : s.length); return; } // autofill / fast typing
    const d = digits.slice(); d[i] = raw; const s = commit(d.join(""));
    if (i < length - 1) focusAt(i + 1); else if (s.length < length) focusAt(s.length);
  };
  const onKey = (i, e) => {
    if (e.key === "Backspace") {
      if (!digits[i] && i > 0) { e.preventDefault(); setV(value.slice(0, i - 1)); focusAt(i - 1); }
    } else if (e.key === "ArrowLeft") { e.preventDefault(); focusAt(i - 1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); focusAt(i + 1); }
    else if (e.key === "Home") { e.preventDefault(); focusAt(0); }
    else if (e.key === "End") { e.preventDefault(); focusAt(length - 1); }
  };
  const onPaste = (e) => {
    const t = (e.clipboardData.getData("text") || "").replace(/\D/g, "").slice(0, length);
    if (!t) return;
    e.preventDefault();
    const s = commit(t); focusAt(s.length >= length ? length - 1 : s.length);
  };
  // never leave a gap: a tap on a later box moves to the first empty one
  const onFocus = (i, e) => { if (i > vref.current.length) focusAt(vref.current.length); else e.target.select(); };

  return (
    <div className={"otpx " + status} dir="ltr" onPaste={onPaste}>
      <div className="otpx-row" ref={rowRef} role="group" aria-label={label || "One-time code"}>
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => { refs.current[i] = el; }}
            className={"otpx-b" + (d ? " on" : "")}
            style={{ "--i": i }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            autoCorrect="off"
            spellCheck={false}
            maxLength={i === 0 ? length : 1}
            value={d}
            disabled={disabled}
            readOnly={locked}
            aria-label={(label || "Digit") + " " + (i + 1) + " / " + length}
            aria-invalid={status === "error" ? "true" : undefined}
            onChange={(e) => onInput(i, e)}
            onKeyDown={(e) => onKey(i, e)}
            onFocus={(e) => onFocus(i, e)}
          />
        ))}
        <svg className="otpx-ok" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="28" /><path d="M16 29.5l8.5 8.5L40.5 20" /></svg>
        <svg className="otpx-no" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="28" /><path d="M19 19l18 18M37 19L19 37" /></svg>
      </div>
      <span className="sr-only" role="status" aria-live="polite">{status === "success" ? "Code verified" : status === "error" ? "Wrong code" : ""}</span>
    </div>
  );
}

export { OtpBoxes };
