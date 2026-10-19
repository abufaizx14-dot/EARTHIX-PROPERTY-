"use client";
import React, { useState } from "react";
import { LOCATION_DATA } from "@/components/forms/FormKit";


function AdminLocations({ db, commit, toast }) {
  const [txt, setTxt] = useState(""), [msg, setMsg] = useState("");
  const loc = db.locations || {};
  const villageCount = (dist) => Object.keys(loc[dist] || {}).reduce((n, bl) => n + Object.keys(loc[dist][bl]).reduce((m, pa) => m + loc[dist][bl][pa].length, 0), 0);
  const doImport = () => {
    const rows = txt.split("\n").map((l) => l.split(/[\t,]/).map((x) => x.trim())).filter((r) => r.some(Boolean));
    if (rows.length && /^district$/i.test(rows[0][0])) rows.shift();
    const next = JSON.parse(JSON.stringify(loc)); let ok = 0; const bad = [];
    rows.forEach((r, k) => {
      const dKey = Object.keys(LOCATION_DATA).find((x) => x.toLowerCase() === (r[0] || "").toLowerCase());
      const bKey = dKey && LOCATION_DATA[dKey].find((x) => x.toLowerCase() === (r[1] || "").toLowerCase());
      if (!dKey || !bKey || r.length < 4 || !r[2] || !r[3]) { bad.push(k + 1); return; }
      next[dKey] = next[dKey] || {}; next[dKey][bKey] = next[dKey][bKey] || {};
      const arr = (next[dKey][bKey][r[2]] = next[dKey][bKey][r[2]] || []);
      if (!arr.includes(r[3])) { arr.push(r[3]); ok++; }
    });
    const skipped = bad.length ? " Skipped rows: " + bad.slice(0, 8).join(", ") + (bad.length > 8 ? "…" : "") + "." : "";
    if (!ok) { setMsg("Nothing imported. Each row must be: District, Block, Panchayat, Village, and District/Block must match the verified list." + skipped); return; }
    commit((d) => { d.locations = next; });
    setMsg("Imported " + ok + " villages." + skipped); setTxt(""); toast("Locations saved");
  };
  return (
    <div className="card">
      <h3 className="ct" style={{ marginTop: 0 }}>Panchayat & Village lists</h3>
      <p className="cb" style={{ fontSize: 13 }}>No dummy data is bundled. Paste official rows (from the Local Government Directory or Bihar land records): <b>District, Block, Panchayat, Village</b>, one per line. Rows whose District or Block is not in the verified list are skipped.</p>
      {Object.keys(LOCATION_DATA).map((x) => <div key={x} style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}><span>{x}</span><b>{villageCount(x)} villages</b></div>)}
      <label className="lbl" htmlFor="lc-box">Paste rows</label>
      <textarea id="lc-box" className="inp" dir="ltr" style={{ height: 160, padding: 12 }} placeholder="Saharsa, Kahara, <Panchayat>, <Village>" value={txt} onChange={(e) => setTxt(e.target.value)} />
      {msg && <p className="cb" style={{ fontSize: 13 }}>{msg}</p>}
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={doImport}>Import</button>
        <button type="button" className="btn btn-outline" onClick={() => { if (window.confirm("Remove all loaded Panchayat and Village data?")) commit((d) => { d.locations = null; }); }}>Clear</button>
      </div>
    </div>
  );
}

export { AdminLocations };
