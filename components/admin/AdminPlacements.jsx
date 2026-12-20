"use client";
import React, { useMemo, useState } from "react";
import { catName, fmtINR } from "@/lib/app/constants";
import { publicProp } from "@/lib/app/sample";
import { SEED_PROPERTIES } from "@/lib/app/seed";
import { Shelf } from "@/components/home/Placements";
import { PL_LAYOUTS, PL_PAGES, PL_SIZES, PL_SLOTS, PL_SOURCES, blankPlacement, cleanPlacement, describePlacement, placementItems, placementsOf } from "@/lib/app/placements";

function Seg({ label, value, onChange, options, id }) {
  return (
    <div className="fld"><div className="lbl" id={id}>{label}</div>
      <div className="plad-seg" role="radiogroup" aria-labelledby={id}>
        {options.map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={value === v} className={value === v ? "on" : ""} onClick={() => onChange(v)}>{l}</button>)}
      </div>
    </div>
  );
}

function Editor({ draft, setDraft, props, onSave, onCancel }) {
  const [q, setQ] = useState("");
  const [view, setView] = useState("phone");
  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }));
  const homeSlot = draft.slot.indexOf("home:") === 0;
  const togglePage = (k) => set("pages", draft.pages.includes(k) ? draft.pages.filter((x) => x !== k) : draft.pages.concat(k));
  const chosen = draft.ids.map((id) => props.find((p) => String(p.id) === id)).filter(Boolean);
  const move = (i, d) => { const a = draft.ids.slice(); const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; set("ids", a); };
  const toggleId = (id) => set("ids", draft.ids.includes(String(id)) ? draft.ids.filter((x) => x !== String(id)) : draft.ids.concat(String(id)));
  const shown = useMemo(() => props.filter((p) => !q.trim() || (p.title.join(" ") + " " + p.locality + " " + p.block + " " + catName(p.category, "en")).toLowerCase().includes(q.trim().toLowerCase())), [props, q]);
  const clean = cleanPlacement(draft);
  const preview = placementItems(clean, props.map(publicProp));
  const problem = !homeSlot && !draft.pages.length ? "Pick at least one page." : draft.source === "pick" && !draft.ids.length ? "Pick at least one property." : "";
  return (
    <div className="card plad-ed">
      <h3 className="ct" style={{ marginTop: 0 }}>{draft._new ? "New placement" : "Edit placement"}</h3>
      <h4 className="adm-sec"><b>1</b>Name (optional)</h4>
      <div className="fld"><label htmlFor="pl-title" className="lbl">Heading shown above the properties</label><input id="pl-title" className="inp" maxLength={80} value={draft.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Plots near Saharsa" /></div>
      <h4 className="adm-sec"><b>2</b>Where on the website</h4>
      <div className="fld"><label htmlFor="pl-slot" className="lbl">Position</label>
        <select id="pl-slot" className="inp" value={draft.slot} onChange={(e) => set("slot", e.target.value)}>{PL_SLOTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      {!homeSlot && <div className="fld"><div className="lbl">Pages (tap to choose one or many)</div>
        <div className="plad-chips">{PL_PAGES.map(([k, l]) => <button key={k} type="button" aria-pressed={draft.pages.includes(k)} className={draft.pages.includes(k) ? "on" : ""} onClick={() => togglePage(k)}>{l}</button>)}</div></div>}
      <h4 className="adm-sec"><b>3</b>Look</h4>
      <Seg id="pl-lay" label="Layout" value={draft.layout} onChange={(v) => set("layout", v)} options={PL_LAYOUTS} />
      <Seg id="pl-siz" label="Card size" value={draft.size} onChange={(v) => set("size", v)} options={PL_SIZES} />
      <h4 className="adm-sec"><b>4</b>Which properties</h4>
      <Seg id="pl-src" label="Pick by" value={draft.source} onChange={(v) => set("source", v)} options={PL_SOURCES} />
      {draft.source !== "pick" && <div className="fld"><label htmlFor="pl-cnt" className="lbl">How many</label><select id="pl-cnt" className="inp" value={draft.count} onChange={(e) => set("count", Number(e.target.value))}>{[2, 3, 4, 5, 6, 8, 10, 12].map((n) => <option key={n} value={n}>{n}</option>)}</select></div>}
      {draft.source === "pick" && <>
        {chosen.length > 0 && <div className="fld"><div className="lbl">Order on the website ({chosen.length})</div>
          <ol className="plad-sel">{chosen.map((p, i) => (
            <li key={p.id}><span className="plad-n">{i + 1}</span><span className="plad-tx"><b>{p.title[0]}</b><small>{fmtINR(p.price)} · {p.block}</small></span>
              <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
              <button type="button" aria-label="Move down" disabled={i === chosen.length - 1} onClick={() => move(i, 1)}>↓</button>
              <button type="button" aria-label="Remove" onClick={() => toggleId(p.id)}>✕</button></li>
          ))}</ol></div>}
        <div className="fld"><label htmlFor="pl-q" className="lbl">Add properties</label><input id="pl-q" className="inp" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, block or category" />
          <div className="plad-pick" role="group" aria-label="Properties">{shown.map((p) => {
            const on = draft.ids.includes(String(p.id));
            return <button key={p.id} type="button" aria-pressed={on} className={on ? "on" : ""} onClick={() => toggleId(p.id)}><span className="plad-ck">{on ? "✓" : "+"}</span><span className="plad-tx"><b>{p.title[0]}</b><small>{catName(p.category, "en")} · {p.block} · {fmtINR(p.price)}{p.visible === false ? " · Hidden" : ""}</small></span></button>;
          })}{!shown.length && <small className="hint">No property found.</small>}</div></div>
      </>}
      <h4 className="adm-sec"><b>5</b>Preview</h4>
      <div className="plad-vt" role="radiogroup" aria-label="Preview width">{[["phone", "Phone"], ["desk", "Desktop"]].map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={view === v} className={view === v ? "on" : ""} onClick={() => setView(v)}>{l}</button>)}</div>
      <div className={"plad-prev " + view}>{preview.length ? <Shelf pl={clean} items={preview} /> : <p className="hint" style={{ padding: 16 }}>Nothing to show yet.</p>}</div>
      {problem && <p className="hint" role="alert" style={{ color: "var(--danger, #b42318)", marginTop: 10 }}>{problem}</p>}
      <div className="adm-savebar" style={{ display: "flex", gap: 10 }}>
        <button type="button" className="btn btn-primary" style={{ flex: 1 }} disabled={!!problem} onClick={() => onSave(clean)}>Save placement</button>
        <button type="button" className="btn btn-outline" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

// ---------- ADMIN: PLACEMENTS ----------
export function AdminPlacements({ db, commit, toast }) {
  const [draft, setDraft] = useState(null);
  const props = db.properties || SEED_PROPERTIES;
  const list = placementsOf(db.settings);
  const auto = Object.assign({ topPicks: true, showcase: true }, db.settings.autoSpots || {});
  const write = (fn, msg) => { commit((d) => { const cur = placementsOf(d.settings); d.settings = { ...d.settings, placements: fn(cur) }; }); if (msg) toast(msg); };
  const save = (pl) => { write((cur) => (cur.some((x) => x.id === pl.id) ? cur.map((x) => (x.id === pl.id ? pl : x)) : cur.concat(pl)), "Placement saved"); setDraft(null); };
  const del = (pl) => { if (!window.confirm("Remove this placement? The properties themselves are not deleted.")) return; write((cur) => cur.filter((x) => x.id !== pl.id), "Placement removed"); };
  const flip = (pl) => write((cur) => cur.map((x) => (x.id === pl.id ? { ...x, on: !x.on } : x)), pl.on ? "Placement hidden" : "Placement shown");
  const shift = (i, d) => write((cur) => { const a = cur.slice(); const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; });
  const setAuto = (k, v) => { commit((d) => { d.settings = { ...d.settings, autoSpots: { ...Object.assign({ topPicks: true, showcase: true }, d.settings.autoSpots || {}), [k]: v } }; }); toast("Saved"); };
  if (draft) return <Editor draft={draft} setDraft={setDraft} props={props} onSave={save} onCancel={() => setDraft(null)} />;
  return (
    <div>
      <div className="card plad-intro">
        <h3 className="ct" style={{ marginTop: 0 }}>Choose where properties appear</h3>
        <p className="cb">Make a placement: pick the page and position, a grid or a slider, a size, and the properties. It goes live on the website right away.</p>
        <button type="button" className="btn btn-primary" onClick={() => setDraft({ ...blankPlacement(), _new: true })}>+ New placement</button>
      </div>
      <div className="card">
        <h3 className="ct" style={{ marginTop: 0 }}>Automatic spots</h3>
        <p className="cb">By default every new property can appear by itself in these two home page spots. Turn them off to keep full control and use placements instead.</p>
        <label className="chk"><input type="checkbox" checked={auto.topPicks} onChange={(e) => setAuto("topPicks", e.target.checked)} /> "Top picks" strip: also fill it with new properties (off = only properties marked "Show in the top product strip")</label>
        <label className="chk"><input type="checkbox" checked={auto.showcase} onChange={(e) => setAuto("showcase", e.target.checked)} /> "Showcase" row on the home page (off = the row is hidden)</label>
      </div>
      {list.length === 0 && <div className="card"><p className="cb" style={{ margin: 0 }}>No placements yet.</p></div>}
      {list.map((pl, i) => {
        const n = placementItems(pl, props).length;
        return (
          <div className="card plad-row" key={pl.id} style={{ opacity: pl.on ? 1 : 0.6 }}>
            <b>{pl.title || "Untitled placement"}</b>
            <p className="cb">{describePlacement(pl)} · {n} {n === 1 ? "property" : "properties"}{pl.on ? "" : " · Hidden"}</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" className="btn btn-outline" style={{ height: 40 }} onClick={() => setDraft({ ...pl })}>Edit</button>
              <button type="button" className="btn btn-outline" style={{ height: 40 }} onClick={() => flip(pl)}>{pl.on ? "Hide" : "Show"}</button>
              <button type="button" className="btn btn-outline" style={{ height: 40 }} aria-label="Move up" disabled={i === 0} onClick={() => shift(i, -1)}>↑</button>
              <button type="button" className="btn btn-outline" style={{ height: 40 }} aria-label="Move down" disabled={i === list.length - 1} onClick={() => shift(i, 1)}>↓</button>
              <button type="button" className="btn btn-outline" style={{ height: 40 }} onClick={() => del(pl)}>Remove</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
