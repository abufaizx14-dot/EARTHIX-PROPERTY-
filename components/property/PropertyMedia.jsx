"use client";
import React from "react";
import { IMG } from "@/lib/app/constants";
import { Icon, SafeImg } from "@/components/core/media";
import { useLang } from "@/components/core/lang";
import { L3 } from "@/lib/app/content";
import { AutoClip, openViewer } from "@/components/property/PropertyCard";
import { VideoBox } from "@/components/pages/PropertyPages";
import { parseVideo } from "@/lib/app/video";
import { tr } from "@/lib/i18n";
import { smartImage, kbText } from "@/lib/app/image";
import { Field } from "@/components/forms/Meeting";
import { A } from "@/components/core/A";



// ---------- PROPERTY MEDIA: many photos, video clips and an exact map pin ----------
const safeUrl = (u) => /^https?:\/\//i.test(String(u || "").trim());

const realImages = (p) => Array.from(new Set([].concat((IMG.properties[p.id] || []), p.image || [], p.gallery || []).filter(Boolean)));

// No real photos yet: show 5 built-in views (front, close-up, side, evening, surroundings) so every card has a gallery.
const SCENE_SLIDES = ["scene:0", "scene:1", "scene:2", "scene:3", "scene:4"];

const propImages = (p) => { const r = realImages(p); return r.length ? r : SCENE_SLIDES; };

const propVideos = (p) => Array.from(new Set([].concat((IMG.videos && IMG.videos[p.id]) || [], p.videos || [], p.video || []).map((v) => String(v || "").trim()).filter(safeUrl)));

const isDirectVideo = (u) => /\.(mp4|webm|ogg|mov|m4v)(\?|#|$)/i.test(u);

const pinLatLng = (p) => { const la = parseFloat(p.lat), ln = parseFloat(p.lng); return Number.isFinite(la) && Number.isFinite(ln) && Math.abs(la) <= 90 && Math.abs(ln) <= 180 ? la + "," + ln : ""; };

const hasExactMap = (p) => safeUrl(p.mapUrl) || !!pinLatLng(p);

const mapQuery = (p) => pinLatLng(p) || [p.locality, p.block, p.district || "Saharsa", "Bihar"].filter(Boolean).join(", ");

const mapLink = (p) => (safeUrl(p.mapUrl) ? String(p.mapUrl).trim() : "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(mapQuery(p)));

const mapDirections = (p) => "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(mapQuery(p));

function Thumbs({ list, cur, onPick, category, title }) {
  if (list.length < 2) return null;
  return <div className="thumbs" role="tablist" aria-label="Photos">{list.map((src, k) => <button key={k} type="button" role="tab" aria-selected={k === cur} className={k === cur ? "on" : ""} onClick={() => onPick(k)} aria-label={"Photo " + (k + 1)}><SafeImg src={src} category={category} alt={title + " thumbnail " + (k + 1)} width={160} height={120} /></button>)}</div>;
}

function MediaClips({ p, title }) {
  const { lang } = useLang();
  const vids = propVideos(p);
  if (!vids.length) {
    return (
      <div className="card clips">
        <h3 className="ct" style={{ marginTop: 0 }}>{L3(lang, "Video tour (preview clip)", "वीडियो टूर (झलक क्लिप)", "ویڈیو ٹور (جھلک کلپ)")}</h3>
        <div className="aclip-wrap"><AutoClip p={p} title={title} onExpand={() => openViewer({ clip: true, p, title })} /></div>
        <p className="hint" style={{ fontWeight: 700 }}>{L3(lang, "This clip is made from the property views. The real site video appears here once it is added.", "यह क्लिप प्रॉपर्टी के दृश्यों से बनी है। असली साइट वीडियो जुड़ते ही यहाँ दिखेगा।", "یہ کلپ پراپرٹی کے مناظر سے بنی ہے۔ اصل سائٹ ویڈیو شامل ہوتے ہی یہاں نظر آئے گی۔")}</p>
      </div>
    );
  }
  return (
    <div className="card clips">
      <h3 className="ct" style={{ marginTop: 0 }}>{"Video clips (" + vids.length + ")"}</h3>
      {vids.map((u, k) => (parseVideo(u).embed ? <div key={u} style={{ marginBottom: 12 }}><VideoBox url={u} title={title + " video " + (k + 1)} /></div>
        : isDirectVideo(u) ? <button key={u} type="button" className="vclip-open" aria-label={"Play full screen: " + title} onClick={() => openViewer({ video: u, title: title + " video " + (k + 1) })}><video className="vclip" muted playsInline preload="metadata" src={u + (u.indexOf("#") < 0 ? "#t=0.1" : "")} /><span className="vclip-play">▶</span></button>
        : <A key={u} className="btn btn-outline" style={{ marginBottom: 10 }} href={u} target="_blank" rel="noopener noreferrer">{"▶ Watch video " + (k + 1) + " ↗"}</A>))}
    </div>
  );
}

function MapCard({ p }) {
  const exact = hasExactMap(p);
  return (
    <div className="card mapcard">
      <div className="maphead"><span className="tile"><Icon name="pin" size={22} /></span><div><h3 className="ct" style={{ margin: 0 }}>{tr("Exact location")}</h3><p className="cb" style={{ margin: "4px 0 0" }}>{p.locality}, {p.block}, {p.district || "Saharsa"}, Bihar</p></div></div>
      {!exact && <p className="hint" style={{ marginTop: 10 }}>{tr("Only the area is shown here. Ask us on WhatsApp for the exact pin.")}</p>}
      <div className="stack" style={{ marginTop: 12 }}>
        <A className="btn btn-primary" href={mapLink(p)} target="_blank" rel="noopener noreferrer">📍 Open in Google Maps</A>
        <A className="btn btn-outline" href={mapDirections(p)} target="_blank" rel="noopener noreferrer">{tr("Get directions")}</A>
      </div>
    </div>
  );
}

// Admin: manage many photos, video links and the map pin of one property
function MediaAdmin({ f, setF, toast, newImg, setNewImg, newVid, setNewVid, err }) {
  const addImg = () => { const u = newImg.trim(); if (!(safeUrl(u) || /^data:image\//.test(u))) { toast("Paste a full image link starting with https://"); return; } setF((s) => ({ ...s, gallery: s.gallery.concat(u).slice(0, 12) })); setNewImg(""); };
  const addVid = () => { const u = newVid.trim(); if (!safeUrl(u)) { toast("Paste a full video link starting with https://"); return; } setF((s) => ({ ...s, videos: s.videos.concat(u).slice(0, 6) })); setNewVid(""); };
  const many = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 10); e.target.value = "";
    if (!files.length) return;
    const out = []; let big = 0, before = 0, after = 0;
    for (const file of files) { try { const r = await smartImage(file, { maxSide: 1280, target: 60 * 1024 }); out.push(r.url); before += file.size; after += r.bytes; } catch (x) { if (x && x.code === "toobig") big++; } }
    if (big) toast(big + " photo(s) skipped: each photo must be 2 MB or less.");
    if (!out.length) { if (!big) toast("Could not read these images. Use image links instead."); return; }
    if (!big) toast(out.length + " photo(s) saved: " + kbText(before) + " \u2192 " + kbText(after));
    setF((s) => ({ ...s, gallery: s.gallery.concat(out).slice(0, 12) }));
  };
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  return (
    <div className="mediaadm">
      <h4>More photos ({f.gallery.length}/12)</h4>
      {f.gallery.length > 0 && <div className="gadm">{f.gallery.map((src, k) => <div key={k} className="gi"><img src={src} alt={"Photo " + (k + 2)} loading="lazy" /><button type="button" aria-label="Remove photo" onClick={() => setF((s) => ({ ...s, gallery: s.gallery.filter((_, j) => j !== k) }))}>×</button></div>)}</div>}
      <div className="addrow"><input className="inp" dir="ltr" placeholder="Image link https://..." aria-label="Image link" value={newImg} onChange={(e) => setNewImg(e.target.value)} /><button type="button" className="btn btn-outline" onClick={addImg}>Add</button></div>
      <Field id="ap-files" label="Upload several photos (max 2 MB each, auto-compressed)"><input id="ap-files" type="file" accept="image/*" multiple onChange={many} /></Field>
      <h4>Video clips ({f.videos.length}/6)</h4>
      {f.videos.map((v, k) => <div key={v} className="vrow"><span dir="ltr">{v}</span><button type="button" aria-label="Remove video" onClick={() => setF((s) => ({ ...s, videos: s.videos.filter((_, j) => j !== k) }))}>×</button></div>)}
      <div className="addrow"><input className="inp" dir="ltr" placeholder="Video link: YouTube, Instagram, Facebook, Vimeo, TikTok, X, Drive or .mp4" aria-label="Video link" value={newVid} onChange={(e) => setNewVid(e.target.value)} /><button type="button" className="btn btn-outline" onClick={addVid}>Add</button></div>
      <p className="hint">Paste a video link from YouTube, Instagram, Facebook, Vimeo, TikTok, X, Dailymotion, Google Drive or a direct .mp4. It plays inside the card in its own shape. Large video files cannot be stored in this browser.</p>
      <h4>Exact place on the map</h4>
      <Field id="ap-mapUrl" label="Google Maps link (open the place in Maps, tap Share, paste the link)" error={err.mapUrl}><input id="ap-mapUrl" className="inp" dir="ltr" placeholder="https://maps.app.goo.gl/..." value={f.mapUrl} onChange={set("mapUrl")} /></Field>
      <div style={{ display: "flex", gap: 10 }}><Field id="ap-lat" label="Latitude (optional)" error={err.lat}><input id="ap-lat" className="inp" dir="ltr" inputMode="decimal" placeholder="25.8800" value={f.lat} onChange={set("lat")} /></Field><Field id="ap-lng" label="Longitude (optional)" error={err.lng}><input id="ap-lng" className="inp" dir="ltr" inputMode="decimal" placeholder="86.6000" value={f.lng} onChange={set("lng")} /></Field></div>
    </div>
  );
}

export { MapCard, MediaAdmin, MediaClips, SCENE_SLIDES, Thumbs, hasExactMap, isDirectVideo, mapDirections, mapLink, mapQuery, pinLatLng, propImages, propVideos, realImages, safeUrl };
