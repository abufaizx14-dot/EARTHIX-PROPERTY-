"use client";
import React, { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/core/media";
import { STAGES } from "@/components/forms/Meeting";
import { catName } from "@/lib/app/constants";

// ---------- ADMIN DASHBOARD: KPI cards, leads chart, request mix, pipeline, areas, meetings, follow-ups, activity (layout ideas from 21st.dev dashboard blocks, drawn with plain SVG so it follows the website colour theme) ----------
const DSH_DAY = 86400000;
const dshDay0 = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const dshCompact = (n) => { n = Number(n) || 0; if (n >= 1e7) return "₹" + (n / 1e7).toFixed(n >= 1e8 ? 0 : 1).replace(/\.0$/, "") + " Cr"; if (n >= 1e5) return "₹" + (n / 1e5).toFixed(n >= 1e6 ? 0 : 1).replace(/\.0$/, "") + " L"; return "₹" + Math.round(n).toLocaleString("en-IN"); };
const dshBuckets = (items, days, today) => { const out = new Array(days).fill(0); items.forEach((x) => { const at = Number(x.at) || 0; if (!at) return; const k = days - 1 - Math.floor((today - dshDay0(at)) / DSH_DAY); if (k >= 0 && k < days) out[k]++; }); return out; };
const dshSum = (a, from, to) => a.slice(from, to).reduce((s, v) => s + v, 0);
const dshAgo = (at) => { if (!at) return ""; const m = Math.round((Date.now() - at) / 60000); if (m < 1) return "just now"; if (m < 60) return m + " min ago"; const h = Math.round(m / 60); if (h < 24) return h + " h ago"; const d = Math.round(h / 24); return d + (d === 1 ? " day ago" : " days ago"); };
const dshSmooth = (pts, lo, hi) => {
  if (pts.length < 2) return "";
  const cl = (v) => Math.min(hi, Math.max(lo, v));
  let d = "M" + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1);
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += "C" + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + " " + cl(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + "," + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + " " + cl(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + "," + p2[0].toFixed(1) + " " + p2[1].toFixed(1);
  }
  return d;
};

function DshCount({ to }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const n = Number(to) || 0; let raf = 0, t0 = 0;
    const step = (t) => { if (!t0) t0 = t; const p = Math.min(1, (t - t0) / 600); setV(Math.round(n * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{v}</>;
}

function DshSpark({ data }) {
  const w = 84, h = 28, max = Math.max(1, ...data), n = data.length;
  const pts = data.map((v, i) => [(i / Math.max(1, n - 1)) * w, h - 3 - (v / max) * (h - 6)]);
  const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  return <svg className="dsh-spark" viewBox={"0 0 " + w + " " + h} width={w} height={h} aria-hidden="true"><path d={d + " L" + w + " " + h + " L0 " + h + " Z"} className="a" /><path d={d} className="l" /></svg>;
}

function DshArea({ labels, series }) {
  const W = 640, H = 230, pl = 32, pr = 10, pt = 12, pb = 26;
  const [hv, setHv] = useState(null);
  const box = useRef(null);
  const n = labels.length;
  const max = Math.max(4, Math.ceil(Math.max(1, ...series.flatMap((s) => s.data)) / 4) * 4);
  const x = (i) => pl + (i / Math.max(1, n - 1)) * (W - pl - pr);
  const y = (v) => pt + (1 - v / max) * (H - pt - pb);
  const ticks = [0, 1, 2, 3, 4].map((k) => Math.round((max * k) / 4));
  const every = Math.max(1, Math.ceil(n / 6));
  const move = (e) => { const r = box.current && box.current.getBoundingClientRect(); if (!r || !r.width) return; const rel = ((e.clientX - r.left) / r.width) * W; setHv(Math.min(n - 1, Math.max(0, Math.round(((rel - pl) / (W - pl - pr)) * (n - 1))))); };
  return (
    <div className="dsh-chart" ref={box} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setHv(null)}>
      <svg viewBox={"0 0 " + W + " " + H} role="img" aria-label={"Leads over the last " + n + " days"}>
        <defs><linearGradient id="dshg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" style={{ stopColor: "var(--teal)", stopOpacity: 0.28 }} /><stop offset="100%" style={{ stopColor: "var(--teal)", stopOpacity: 0.02 }} /></linearGradient></defs>
        {ticks.map((t) => <g key={t}><line className="gl" x1={pl} x2={W - pr} y1={y(t)} y2={y(t)} /><text className="yt" x={pl - 6} y={y(t) + 3} textAnchor="end">{t}</text></g>)}
        {labels.map((l, i) => (i % every === 0 || i === n - 1 ? <text key={i} className="xt" x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"}>{l}</text> : null))}
        {series.map((s, k) => {
          const pts = s.data.map((v, i) => [x(i), y(v)]);
          const line = dshSmooth(pts, pt, H - pb);
          return <g key={s.name} className={"s" + k}>{k === 0 && line ? <path className="a" d={line + " L" + x(n - 1) + " " + (H - pb) + " L" + x(0) + " " + (H - pb) + " Z"} /> : null}<path className="l" d={line} /></g>;
        })}
        {hv !== null && <g><line className="cur" x1={x(hv)} x2={x(hv)} y1={pt} y2={H - pb} />{series.map((s, k) => <circle key={s.name} className={"dot s" + k} cx={x(hv)} cy={y(s.data[hv])} r="4" />)}</g>}
      </svg>
      {hv !== null && <div className="dsh-tip" style={{ left: Math.min(78, Math.max(22, (x(hv) / W) * 100)) + "%" }}><b>{labels[hv]}</b>{series.map((s, k) => <span key={s.name}><i className={"s" + k} />{s.name}<em>{s.data[hv]}</em></span>)}</div>}
    </div>
  );
}

function DshDonut({ parts, total, label }) {
  const r = 52, c = 2 * Math.PI * r, op = [1, 0.62, 0.36, 0.2];
  let off = 0;
  return (
    <svg className="dsh-donut" viewBox="0 0 140 140" role="img" aria-label={label + ": " + parts.map((p) => p[0] + " " + p[1]).join(", ")}>
      <circle className="bg" cx="70" cy="70" r={r} />
      {parts.map((p, i) => { const len = total ? (p[1] / total) * c : 0, vis = Math.max(0, len - (len > 6 ? 3 : 0)); const el = <circle key={p[0]} className="seg" cx="70" cy="70" r={r} transform="rotate(-90 70 70)" style={{ opacity: op[i] || 0.2, strokeDasharray: vis + " " + (c - vis), strokeDashoffset: -off }} />; off += len; return el; })}
      <text className="n" x="70" y="68" textAnchor="middle">{total}</text>
      <text className="l" x="70" y="86" textAnchor="middle">{label}</text>
    </svg>
  );
}

function DshPills({ value, max, n = 24 }) {
  const on = max ? Math.round((value / max) * n) : 0;
  return <span className="dsh-pills" aria-hidden="true">{Array.from({ length: n }, (_, k) => <i key={k} className={k < on ? "on" : ""} />)}</span>;
}

function DshKpi({ icon, label, children, hint, trend, spark, onClick }) {
  return (
    <button type="button" className="dsh-kpi" onClick={onClick}>
      <span className="dsh-kic"><Icon name={icon} size={18} /></span>
      <span className="dsh-kl">{label}</span>
      <b className="dsh-kv">{children}</b>
      <small className="dsh-kh">{trend !== undefined && <em className={trend > 0 ? "up" : trend < 0 ? "down" : ""}>{trend > 0 ? "▲ " : trend < 0 ? "▼ " : "• "}{Math.abs(trend)}%</em>}{hint}</small>
      {spark ? <DshSpark data={spark} /> : null}
    </button>
  );
}

// ---------- Everything the admin can do, grouped by job (layout idea: 21st.dev "Analytics Action Grid" / quick-action cards) ----------
const HUB = [
  ["Leads", "People who wrote to you", [["rq", "", "users", "Requests", "Buy and sell forms, stage and follow-up"], ["en", "", "mail", "Enquiries", "Questions about a property"], ["mt", "", "calendar", "Meetings", "Booked slots and visits"], ["ms", "", "phone", "Messages", "Contact-page messages and subscribers"]]],
  ["Catalogue", "What you show to visitors", [["pr", "", "home", "Properties", "Add, edit, hide or mark as sold"], ["rl", "", "pin", "Rent listings", "Owner rent listings to approve"], ["rv", "", "heart", "Reviews", "Approve and reply"], ["lc", "", "pin", "Locations", "Blocks, villages and areas"]]],
  ["Website look", "Photos, banners and where things appear", [["ct", "hero", "sparkle", "Hero card", "Photos and videos behind the Buy / Sell buttons"], ["ct", "slides", "layers", "Banner slides", "Slides under the header"], ["ct", "cats", "home", "Category photos", "One picture for each property type"], ["pl", "", "layers", "Placements", "Choose where a property row appears"], ["br", "", "sparkle", "Brand & logo", "Name, logo and colours"], ["fd", "", "users", "Founder", "Founder name, photo and note"]]],
  ["Website words", "Every sentence on the site", [["ct", "txt", "mail", "Website text", "Edit any heading or line in 3 languages"], ["ct", "shayari", "heart", "Shayari", "The 3 couplets on the home page"], ["ct", "docs", "check", "Meeting lists", "Documents to bring to a meeting"]]],
  ["System", "Safety and settings", [["pv", "", "shield", "Privacy requests", "Data access and erase requests"], ["st", "", "lock", "Settings", "Phone, address, hours, social links"], ["bk", "", "arrow", "Backup", "Download or restore your data"]]],
];
function DshHub({ openTab, counts }) {
  return (
    <section className="dsh-hub" aria-label="Manage the website">
      <h3 className="dsh-hub-h">Manage everything</h3>
      {HUB.map(([title, sub, items]) => (
        <div className="dsh-hg" key={title}>
          <div className="dsh-hg-h"><b>{title}</b><small>{sub}</small></div>
          <div className="dsh-hg-g">
            {items.map(([tab, sec, ic, name, desc]) => (
              <button type="button" className="dsh-act" key={tab + sec} onClick={() => openTab(tab, sec)}>
                <span className="dsh-act-ic"><Icon name={ic} size={20} /></span>
                <span className="dsh-act-tx"><b>{name}{counts[tab] && !sec ? <em>{counts[tab]}</em> : null}</b><small>{desc}</small></span>
                <i aria-hidden="true">›</i>
              </button>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

function AdminDashboard({ db, reqs, enqs, mts, propsAll, newReqs, newEnqs, dueFollow, dupGroups, todayYmd, recent, setTab }) {
  const [range, setRange] = useState(30);
  const today = dshDay0(Date.now());
  const R = dshBuckets(reqs, 90, today), E = dshBuckets(enqs, 90, today), M = dshBuckets(mts, 90, today);
  const last = (a, k) => a.slice(a.length - k);
  const trend = (a) => { const c = dshSum(a, a.length - 7, a.length), p = dshSum(a, a.length - 14, a.length - 7); return p ? Math.round(((c - p) / p) * 100) : c ? 100 : 0; };
  const stageN = STAGES.map((s, k) => reqs.filter((r) => (Number(r.status) || 0) === k).length);
  const total = reqs.length, closed = stageN[STAGES.length - 1] || 0, conv = total ? Math.round((closed / total) * 100) : 0;
  const mix = [["Buy", reqs.filter((r) => !r.rentFlag && r.type === "buy").length], ["Sell", reqs.filter((r) => !r.rentFlag && r.type !== "buy").length], ["Rent out", reqs.filter((r) => r.rentFlag === "out").length], ["Rent need", reqs.filter((r) => r.rentFlag === "in").length]];
  const upcoming = mts.filter((m) => m.date && m.date >= todayYmd).sort((a, b) => (a.date + (a.slot || "")).localeCompare(b.date + (b.slot || ""))).slice(0, 5);
  const meetToday = mts.filter((m) => m.date === todayYmd).length;
  const follow = reqs.filter((r) => r.followUp && r.followUp <= todayYmd && (Number(r.status) || 0) < 5).sort((a, b) => a.followUp.localeCompare(b.followUp)).slice(0, 5);
  const cats = {}; propsAll.forEach((p) => { const k = catName(p.category, "en"); cats[k] = (cats[k] || 0) + 1; });
  const catRows = Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const areas = {}; reqs.forEach((r) => { const k = r.block || r.locality || ""; if (k) areas[k] = (areas[k] || 0) + 1; });
  const areaRows = Object.entries(areas).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const forSale = propsAll.filter((p) => p.listingType !== "rent");
  const value = forSale.reduce((s, p) => s + (Number(p.price) || 0), 0);
  const verified = propsAll.filter((p) => p.verified).length, featured = propsAll.filter((p) => p.featured).length, hidden = propsAll.filter((p) => p.visible === false).length;
  const labels = Array.from({ length: range }, (_, i) => { const t = new Date(today - (range - 1 - i) * DSH_DAY); return t.getDate() + " " + t.toLocaleString("en-IN", { month: "short" }); });
  const hr = new Date().getHours(), hello = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
  const att = [["New requests", newReqs, "rq"], ["New enquiries", newEnqs, "en"], ["Follow-ups due", dueFollow, "rq"], ["Meetings today", meetToday, "mt"], ["Duplicates", dupGroups, "rq"]];
  const mixMax = Math.max(1, ...mix.map((m) => m[1])), catMax = Math.max(1, ...catRows.map((c) => c[1])), areaMax = Math.max(1, ...areaRows.map((c) => c[1]));
  return (
    <div className="dsh">
      <div className="dsh-hi"><div><h2>{hello}, Admin</h2><p>Here is how the business looks today.</p></div></div>
      <div className="adm-att-row">{att.map(([l, n, t], k) => <button type="button" key={l} className={"adm-att" + (n ? " on" : "")} style={{ "--n": k }} onClick={() => setTab(t)}><b>{n}</b>{l}</button>)}</div>
      <DshHub openTab={(t, sec) => { try { window.__pmContentSec = sec || null; } catch (e) { /* ignore */ } setTab(t); }} counts={{ rq: newReqs, en: newEnqs, pv: (db.privacyRequests || []).filter((x) => !x.status).length }} />
      <div className="dsh-kpis">
        <DshKpi icon="users" label="Requests" trend={trend(R)} hint="vs last week" spark={last(R, 14)} onClick={() => setTab("rq")}><DshCount to={total} /></DshKpi>
        <DshKpi icon="mail" label="Enquiries" trend={trend(E)} hint="vs last week" spark={last(E, 14)} onClick={() => setTab("en")}><DshCount to={enqs.length} /></DshKpi>
        <DshKpi icon="calendar" label="Meetings ahead" hint={meetToday + " today"} spark={last(M, 14)} onClick={() => setTab("mt")}><DshCount to={mts.filter((m) => m.date && m.date >= todayYmd).length} /></DshKpi>
        <DshKpi icon="shield" label="Conversion" hint={closed + " closed of " + total} onClick={() => setTab("rq")}>{conv}%</DshKpi>
        <DshKpi icon="home" label="Properties" hint={verified + " verified"} onClick={() => setTab("pr")}><DshCount to={propsAll.length} /></DshKpi>
        <DshKpi icon="rupee" label="Listed value" hint={forSale.length + " for sale"} onClick={() => setTab("pr")}>{dshCompact(value)}</DshKpi>
        <DshKpi icon="clock" label="Follow-ups due" hint={dueFollow ? "needs a call" : "all caught up"} onClick={() => setTab("rq")}><DshCount to={dueFollow} /></DshKpi>
        <DshKpi icon="heart" label="Subscribers" hint={(db.messages || []).length + " messages"} onClick={() => setTab("ms")}><DshCount to={(db.subscribers || []).length} /></DshKpi>
      </div>
      <div className="dsh-grid">
        <section className="dsh-card c8">
          <div className="dsh-ch"><div><h3>Leads over time</h3><p>Requests, enquiries and meetings booked per day</p></div>
            <div className="dsh-seg" role="group" aria-label="Range">{[7, 30, 90].map((d) => <button type="button" key={d} aria-pressed={range === d} onClick={() => setRange(d)}>{d}d</button>)}</div></div>
          <DshArea labels={labels} series={[{ name: "Requests", data: last(R, range) }, { name: "Enquiries", data: last(E, range) }, { name: "Meetings", data: last(M, range) }]} />
          <div className="dsh-leg"><span><i className="s0" />Requests <b>{dshSum(last(R, range), 0, range)}</b></span><span><i className="s1" />Enquiries <b>{dshSum(last(E, range), 0, range)}</b></span><span><i className="s2" />Meetings <b>{dshSum(last(M, range), 0, range)}</b></span></div>
        </section>
        <section className="dsh-card c4">
          <div className="dsh-ch"><div><h3>Request mix</h3><p>What people ask for</p></div></div>
          <DshDonut parts={mix} total={total} label="requests" />
          <ul className="dsh-list">{mix.map((m, i) => <li key={m[0]}><i className={"k" + i} /><span>{m[0]}</span><b>{m[1]}</b></li>)}</ul>
        </section>
        <section className="dsh-card c6">
          <div className="dsh-ch"><div><h3>Request pipeline</h3><p>{conv}% of all requests reach Closed</p></div></div>
          {total ? STAGES.map((s, k) => <div className="dsh-row" key={s}><span>{s}</span><DshPills value={stageN[k]} max={total} /><b>{stageN[k]}</b></div>) : <p className="adm-note">No requests yet. They will appear here as stages.</p>}
        </section>
        <section className="dsh-card c6">
          <div className="dsh-ch"><div><h3>Top areas</h3><p>Blocks with the most requests</p></div></div>
          {areaRows.length ? areaRows.map(([k, v]) => <div className="dsh-bar" key={k}><span>{k}</span><div className="adm-track"><i style={{ width: Math.max(6, Math.round((v / areaMax) * 100)) + "%" }} /></div><b>{v}</b></div>) : <p className="adm-note">Areas show up once requests arrive.</p>}
        </section>
        <section className="dsh-card c6">
          <div className="dsh-ch"><div><h3>Properties by category</h3><p>{verified} verified · {featured} featured · {hidden} hidden</p></div></div>
          {catRows.length ? catRows.map(([k, v]) => <div className="dsh-bar" key={k}><span>{k}</span><div className="adm-track"><i style={{ width: Math.max(6, Math.round((v / catMax) * 100)) + "%" }} /></div><b>{v}</b></div>) : <p className="adm-note">No properties yet.</p>}
          <div className="dsh-health"><span>Verified</span><DshPills value={verified} max={propsAll.length} /><b>{propsAll.length ? Math.round((verified / propsAll.length) * 100) : 0}%</b></div>
        </section>
        <section className="dsh-card c6">
          <div className="dsh-ch"><div><h3>Upcoming meetings</h3><p>Next five on the calendar</p></div><button type="button" className="dsh-more" onClick={() => setTab("mt")}>All ›</button></div>
          {upcoming.length ? <ul className="dsh-ev">{upcoming.map((m) => <li key={m.id}><span className="dsh-date"><b>{m.date.slice(8)}</b>{new Date(m.date + "T00:00:00").toLocaleString("en-IN", { month: "short" })}</span><span className="dsh-evx"><b>{m.name}</b><small>{m.slot}{m.purpose ? " · " + m.purpose : ""}</small></span></li>)}</ul> : <p className="adm-note">No meetings booked ahead.</p>}
          <div className="dsh-ch dsh-sub"><div><h3>Follow-ups due</h3><p>Requests waiting for your call</p></div><button type="button" className="dsh-more" onClick={() => setTab("rq")}>All ›</button></div>
          {follow.length ? <ul className="dsh-ev">{follow.map((r) => <li key={r.id}><span className="dsh-date due"><b>{r.followUp.slice(8)}</b>{new Date(r.followUp + "T00:00:00").toLocaleString("en-IN", { month: "short" })}</span><span className="dsh-evx"><b>{r.name}</b><small>{r.id} · {catName(r.category, "en")}</small></span></li>)}</ul> : <p className="adm-note">Nothing is due. Good work.</p>}
        </section>
        <section className="dsh-card c6">
          <div className="dsh-ch"><div><h3>Recent activity</h3><p>Latest requests, enquiries and meetings</p></div></div>
          {recent.length ? <div className="adm-feed">{recent.map((x, k) => <button type="button" key={x.k + x.id} style={{ "--n": k }} onClick={() => setTab(x.tab)}><span className="adm-dot"><Icon name={x.ic} size={16} /></span><span className="adm-ftx"><b>{x.name || x.id}</b><small>{x.k} · <span dir="ltr">{x.id}</span></small></span><small className="adm-when">{dshAgo(x.at)}</small></button>)}</div> : <p className="adm-note">Nothing yet. New requests, enquiries and meetings will show here.</p>}
          <div className="adm-quick"><button type="button" className="btn btn-primary" onClick={() => setTab("pr")}>Add property</button><button type="button" className="btn btn-outline" onClick={() => setTab("rq")}>Review requests</button><button type="button" className="btn btn-outline" onClick={() => setTab("st")}>Website colour</button><button type="button" className="btn btn-outline" onClick={() => setTab("bk")}>Backup data</button></div>
        </section>
      </div>
    </div>
  );
}

export { AdminDashboard };
