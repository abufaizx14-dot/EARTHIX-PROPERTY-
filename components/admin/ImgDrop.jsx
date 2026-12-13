"use client";
import React, { useEffect, useRef, useState } from "react";
import { useLang } from "@/components/core/lang";
import { Icon } from "@/components/core/media";
import { L3 } from "@/lib/app/content";
import { IMG_MAX_INPUT, kbText, smartImage } from "@/lib/app/image";

// Drag-and-drop photo box: pick or drop, press Save, watch the 3-step pipeline, see "Done".
function ImgDrop({ multiple, maxFiles, maxSide, target, mime, onDone, label }) {
  const { lang } = useLang();
  const T = (en, hi, ur) => L3(lang, en, hi, ur);
  const [staged, setStaged] = useState([]), [phase, setPhase] = useState("idle"), [pct, setPct] = useState(0), [step, setStep] = useState(0), [msg, setMsg] = useState(""), [over, setOver] = useState(false), [res, setRes] = useState(null);
  const inp = useRef(null), timer = useRef(0);
  useEffect(() => () => { clearTimeout(timer.current); }, []);
  useEffect(() => () => { staged.forEach((x) => { try { URL.revokeObjectURL(x.pv); } catch (e) { /* ignore */ } }); }, [staged]);
  const take = (list) => {
    const arr = Array.from(list || []).filter((f) => /^image\//.test(f.type)).slice(0, multiple ? (maxFiles || 10) : 1);
    if (!arr.length) { setMsg(T("Please choose a photo (JPG, PNG or WebP).", "कृपया फोटो चुनें (JPG, PNG या WebP)।", "براہ کرم تصویر چنیں (JPG، PNG یا WebP)۔")); return; }
    setMsg(""); setRes(null); setPhase("staged");
    setStaged(arr.map((file) => ({ file, pv: URL.createObjectURL(file), big: file.size > IMG_MAX_INPUT })));
  };
  const clear = () => { setStaged([]); setPhase("idle"); setPct(0); setStep(0); setMsg(""); };
  const save = async () => {
    const ok = staged.filter((x) => !x.big);
    if (!ok.length) { setMsg(T("Every selected photo is above 2 MB. Please choose smaller photos.", "सभी फोटो 2 MB से बड़ी हैं। छोटी फोटो चुनें।", "تمام تصاویر 2 MB سے بڑی ہیں۔ چھوٹی تصاویر چنیں۔")); return; }
    setPhase("saving"); setPct(4); setStep(0);
    const out = []; let before = 0, after = 0;
    for (let k = 0; k < ok.length; k++) {
      const base = (k / ok.length) * 100, part = 100 / ok.length;
      setStep(0); setPct(Math.round(base + part * 0.15));
      await new Promise((r) => setTimeout(r, 120));
      setStep(1); setPct(Math.round(base + part * 0.45));
      try {
        const png = mime === "image/png";
        const r = await smartImage(ok[k].file, { maxSide: maxSide || 1280, target: png ? 1e9 : target || 60 * 1024, mime: png ? "image/png" : "auto" });
        out.push(r.url); before += ok[k].file.size; after += r.bytes;
      } catch (x) { /* skip unreadable file */ }
      setStep(2); setPct(Math.round(base + part * 0.9));
      await new Promise((r) => setTimeout(r, 120));
    }
    if (!out.length) { setPhase("staged"); setPct(0); setMsg(T("Could not read these photos. Try JPG or PNG.", "ये फोटो पढ़ी नहीं जा सकीं। JPG या PNG आज़माएँ।", "یہ تصاویر پڑھی نہ جا سکیں۔ JPG یا PNG آزمائیں۔")); return; }
    onDone(multiple ? out : out[0], { before, after, n: out.length });
    setPct(100); setStep(3); setRes({ before, after, n: out.length, skipped: staged.length - ok.length }); setPhase("done");
    timer.current = setTimeout(() => { setStaged([]); setPhase("idle"); setPct(0); setStep(0); }, 4200);
  };
  const steps = [T("Reading", "पढ़ रहे हैं", "پڑھ رہے ہیں"), T("Compressing", "छोटा कर रहे हैं", "چھوٹا کر رہے ہیں"), T("Saving", "सेव हो रही है", "محفوظ ہو رہی ہے")];
  const drop = (e) => { e.preventDefault(); setOver(false); if (phase === "saving") return; take(e.dataTransfer && e.dataTransfer.files); };
  return (
    <div className={"idrop" + (over ? " over" : "") + " " + phase}>
      {label ? <div className="lbl">{label}</div> : null}
      {(phase === "idle" || phase === "staged") && (
        <div className="idz" role="button" tabIndex={0} onClick={() => inp.current && inp.current.click()} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); inp.current && inp.current.click(); } }} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
          <Icon name="upload" size={22} />
          <b>{multiple ? T("Drag photos here or tap to choose", "फोटो यहाँ खींचें या चुनने के लिए टैप करें", "تصاویر یہاں کھینچیں یا چننے کے لیے ٹیپ کریں") : T("Drag a photo here or tap to choose", "फोटो यहाँ खींचें या चुनने के लिए टैप करें", "تصویر یہاں کھینچیں یا چننے کے لیے ٹیپ کریں")}</b>
          <small>{T("Max 2 MB each. Auto-compressed to a few KB.", "हर फोटो अधिकतम 2 MB। अपने आप छोटी हो जाती है।", "ہر تصویر زیادہ سے زیادہ 2 MB۔ خود بخود چھوٹی ہو جاتی ہے۔")}</small>
        </div>
      )}
      <input ref={inp} type="file" accept="image/*" multiple={!!multiple} hidden onChange={(e) => { take(e.target.files); e.target.value = ""; }} />
      {phase === "staged" && (
        <div className="idst">
          <div className="idthumbs">{staged.map((x, k) => <figure key={k} className={x.big ? "bad" : ""}><img src={x.pv} alt="" /><figcaption>{x.big ? T("Above 2 MB", "2 MB से बड़ी", "2 MB سے بڑی") : kbText(x.file.size)}</figcaption></figure>)}</div>
          <div className="idact"><button type="button" className="btn btn-glass" onClick={save}>{T("Save", "सेव करें", "محفوظ کریں")}{staged.length > 1 ? " (" + staged.filter((x) => !x.big).length + ")" : ""}</button><button type="button" className="btn btn-outline" onClick={clear}>{T("Cancel", "रद्द करें", "منسوخ")}</button></div>
        </div>
      )}
      {(phase === "saving" || phase === "done") && (
        <div className="idpipe" role="status" aria-live="polite">
          <div className="idbar"><i style={{ width: pct + "%" }} /></div>
          <ol>{steps.map((t, k) => <li key={k} className={step > k ? "on" : step === k && phase === "saving" ? "cur" : ""}><b>{step > k ? "✓" : k + 1}</b><span>{t}</span></li>)}</ol>
          {phase === "done" && res ? <div className="iddone"><span className="idtick">✓</span><div><b>{T("Done", "हो गया", "ہو گیا")}</b><small>{res.n + " " + T("photo(s)", "फोटो", "تصاویر") + ": " + kbText(res.before) + " → " + kbText(res.after)}{res.skipped ? " · " + res.skipped + " " + T("skipped (above 2 MB)", "छोड़ी (2 MB से बड़ी)", "چھوڑی (2 MB سے بڑی)") : ""}</small></div></div> : <div className="idnow">{steps[Math.min(step, 2)]}… {pct}%</div>}
        </div>
      )}
      {msg ? <div className="err" role="alert">{msg}</div> : null}
    </div>
  );
}

export { ImgDrop };
