"use client";
import React from "react";
import { THEMES, applyTheme, themeClean, themeSwatch } from "@/lib/app/theme";

function ThemePicker({ value, onChange }) {
  const cur = themeClean(value);
  const pick = (th) => { const n = themeClean(th); applyTheme(n); onChange(n); };
  const slide = (k) => (e) => pick(Object.assign({}, cur, { id: "custom", [k]: Number(e.target.value) }));
  return (
    <div className="thm">
      <h4>Website colour</h4>
      <p>Buttons, headings and highlights follow this colour. The page background stays clean white. Pick a ready colour or make your own, then press Save.</p>
      <div className="thm-grid" role="group" aria-label="Website colour">
        {THEMES.map((th) => <button key={th.id} type="button" className="thm-sw" aria-pressed={cur.id === th.id} onClick={() => pick(th)}><i style={{ background: themeSwatch(th) }} aria-hidden="true" />{th.name}</button>)}
        <button type="button" className="thm-sw" aria-pressed={cur.id === "custom"} onClick={() => pick(Object.assign({}, cur, { id: "custom" }))}><i style={{ background: "conic-gradient(hsl(0 80% 50%),hsl(60 80% 50%),hsl(120 80% 40%),hsl(180 80% 40%),hsl(240 80% 55%),hsl(300 80% 50%),hsl(360 80% 50%))" }} aria-hidden="true" />Custom</button>
      </div>
      {cur.id === "custom" && <div className="thm-custom">
        <label>Colour<input className="thm-hue" type="range" min="0" max="359" step="1" value={cur.hue} onChange={slide("hue")} aria-label="Colour" /></label>
        <label>Strength<input type="range" min="0.2" max="1" step="0.01" value={cur.sat} onChange={slide("sat")} aria-label="Colour strength" /></label>
        <label>Depth (left = darker)<input type="range" min="0.55" max="1.05" step="0.01" value={cur.lum} onChange={slide("lum")} aria-label="Colour depth" /></label>
      </div>}
      <div className="thm-prev" aria-hidden="true"><span className="btn btn-primary">Primary button</span><span className="btn btn-outline">Outline</span><span className="mini">Chip</span></div>
    </div>
  );
}

export { ThemePicker };
