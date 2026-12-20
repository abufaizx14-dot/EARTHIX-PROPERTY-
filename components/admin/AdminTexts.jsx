"use client";
import React, { useMemo, useState } from "react";
import { H, T } from "@/lib/i18n";
import { HEAD_LABEL, TEXT_GROUPS, baseText, keyLabel } from "@/lib/app/texts";

const LN = ["English", "हिन्दी", "اردو"];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---------- ADMIN: WEBSITE TEXT ----------
export function AdminTexts({ settings, onSave }) {
  const base = useMemo(() => baseText(), []);
  const [tt, setTt] = useState(() => ({ ...(settings.textT || {}) }));
  const [hh, setHh] = useState(() => ({ ...(settings.textH || {}) }));
  const [q, setQ] = useState("");
  const [grp, setGrp] = useState(TEXT_GROUPS[0][0]);
  const cur = (k) => tt[k] || base.T[k];
  const curH = (k) => hh[k] || base.H[k];
  const setT = (k, i, v) => setTt((o) => ({ ...o, [k]: (o[k] || base.T[k]).map((x, j) => (j === i ? v : x)) }));
  const setH = (k, i, j, v) => setHh((o) => { const c = (o[k] || base.H[k]).map((p) => p.slice()); c[i][j] = v; return { ...o, [k]: c }; });
  const resetT = (k) => setTt((o) => { const n = { ...o }; delete n[k]; return n; });
  const resetH = (k) => setHh((o) => { const n = { ...o }; delete n[k]; return n; });
  const edited = (k) => tt[k] && !same(tt[k], base.T[k]);
  const editedH = (k) => hh[k] && !same(hh[k], base.H[k]);
  const total = Object.keys(tt).filter(edited).length + Object.keys(hh).filter(editedH).length;
  const needle = q.trim().toLowerCase();
  const match = (k) => !needle || (k + " " + (base.T[k] || []).join(" ") + " " + (cur(k) || []).join(" ")).toLowerCase().includes(needle);
  const keys = (TEXT_GROUPS.find((g) => g[0] === grp) || [0, []])[1].filter((k) => base.T[k]);
  const showHeads = grp === "Headings";
  const save = () => {
    const outT = {}, outH = {};
    Object.keys(tt).forEach((k) => { if (edited(k) && base.T[k]) outT[k] = tt[k].map((v, i) => (String(v).trim() || base.T[k][i])); });
    Object.keys(hh).forEach((k) => { if (editedH(k) && base.H[k]) outH[k] = hh[k].map((p, i) => p.map((v, j) => (String(v).trim() || base.H[k][i][j]))); });
    onSave({ textT: outT, textH: outH }, "Website text saved");
  };
  const groups = TEXT_GROUPS.map((g) => g[0]).concat("Headings");
  return (
    <div className="admsec">
      <h3 className="ct">Website text ({total} changed)</h3>
      <p className="hint">Change the words visitors read, in all three languages. Blank boxes use the original text. Long pages (FAQ, About, How it works) are not here.</p>
      <div className="fld"><label htmlFor="tx-q" className="lbl">Search text</label><input id="tx-q" className="inp" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a word to find it" /></div>
      {!needle && <div className="plad-chips" role="group" aria-label="Text groups" style={{ marginBottom: 12 }}>{groups.map((g) => <button key={g} type="button" aria-pressed={grp === g} className={grp === g ? "on" : ""} onClick={() => setGrp(g)}>{g}</button>)}</div>}
      {(needle ? TEXT_GROUPS.flatMap((g) => g[1]).filter((k) => base.T[k] && match(k)) : (showHeads ? [] : keys)).map((k) => (
        <div className="tx-item" key={k}>
          <div className="tx-top"><b>{keyLabel(k)}</b>{edited(k) && <><span className="tx-badge">Edited</span><button type="button" className="tx-reset" onClick={() => resetT(k)}>Reset</button></>}</div>
          {[0, 1, 2].map((i) => <div className="fld" key={i}><label htmlFor={"tx-" + k + i} className="lbl">{LN[i]}</label>
            <textarea id={"tx-" + k + i} className="inp tx-ta" rows={cur(k)[i].length > 70 ? 3 : 2} dir={i === 2 ? "rtl" : "ltr"} maxLength={400} value={cur(k)[i]} onChange={(e) => setT(k, i, e.target.value)} /></div>)}
        </div>
      ))}
      {(needle || showHeads) && Object.keys(base.H).filter((k) => !needle || (HEAD_LABEL[k] + " " + base.H[k].flat().join(" ")).toLowerCase().includes(needle)).map((k) => (
        <div className="tx-item" key={"h" + k}>
          <div className="tx-top"><b>{HEAD_LABEL[k] || k}</b>{editedH(k) && <><span className="tx-badge">Edited</span><button type="button" className="tx-reset" onClick={() => resetH(k)}>Reset</button></>}</div>
          <p className="hint" style={{ margin: "0 0 8px" }}>Each heading has a normal part and a coloured part.</p>
          {[0, 1, 2].map((i) => <div className="tx-pair" key={i}><span className="lbl">{LN[i]}</span>
            <input aria-label={LN[i] + " normal part"} className="inp" dir={i === 2 ? "rtl" : "ltr"} maxLength={200} value={curH(k)[i][0]} onChange={(e) => setH(k, i, 0, e.target.value)} />
            <input aria-label={LN[i] + " coloured part"} className="inp tx-hl" dir={i === 2 ? "rtl" : "ltr"} maxLength={200} value={curH(k)[i][1]} onChange={(e) => setH(k, i, 1, e.target.value)} /></div>)}
        </div>
      ))}
      <div className="adm-savebar"><button type="button" className="btn btn-primary" style={{ width: "100%" }} onClick={save}>Save website text</button></div>
    </div>
  );
}
