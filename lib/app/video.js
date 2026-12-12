// Any video link -> how to play it. YouTube, Vimeo, Facebook, Instagram, TikTok, X, Dailymotion, Google Drive and direct files play inside the card.
export function parseVideo(raw) {
  const u = String(raw || "").trim();
  const out = { url: u, kind: "link", embed: "", thumb: "", thumb2: "", ratio: "16/9", vertical: false, direct: false, label: "Video" };
  if (!/^https?:\/\//i.test(u)) return out;
  if (/\.(mp4|webm|ogg|mov|m4v)(\?|#|$)/i.test(u)) return Object.assign({}, out, { kind: "file", direct: true });
  let h = "", p = "", q = null, m = null;
  try { const x = new URL(u); h = x.hostname.replace(/^(www|m|mobile|web)\./i, "").toLowerCase(); p = x.pathname; q = x.searchParams; } catch (e) { return out; }
  if (/(^|\.)youtube\.com$|(^|\.)youtube-nocookie\.com$|^youtu\.be$/.test(h)) {
    let id = "";
    if (h === "youtu.be") id = p.slice(1).split("/")[0];
    else if ((m = p.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/))) id = m[1];
    else if (q && q.get("v")) id = q.get("v");
    if (/^[\w-]{11}$/.test(id)) {
      const sh = /^\/shorts\//.test(p);
      return Object.assign({}, out, { kind: "youtube", label: "YouTube", vertical: sh, ratio: sh ? "9/16" : "16/9", embed: "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0&playsinline=1&modestbranding=1", thumb: "https://i.ytimg.com/vi/" + id + "/maxresdefault.jpg", thumb2: "https://i.ytimg.com/vi/" + id + "/mqdefault.jpg" });
    }
  }
  if (h === "vimeo.com" || h === "player.vimeo.com") {
    m = p.match(/(\d{6,})/);
    if (m) return Object.assign({}, out, { kind: "vimeo", label: "Vimeo", embed: "https://player.vimeo.com/video/" + m[1] + "?autoplay=1&playsinline=1" });
  }
  if (/(^|\.)facebook\.com$|^fb\.watch$|^fb\.com$/.test(h)) {
    const vert = /\/reel\//.test(p);
    return Object.assign({}, out, { kind: "facebook", label: "Facebook", vertical: vert, ratio: vert ? "9/16" : "16/9", embed: "https://www.facebook.com/plugins/video.php?href=" + encodeURIComponent(u) + "&show_text=false&autoplay=true&allowfullscreen=true" });
  }
  if (/(^|\.)instagram\.com$/.test(h)) {
    m = p.match(/\/(p|reel|reels|tv)\/([\w-]+)/);
    if (m) return Object.assign({}, out, { kind: "instagram", label: "Instagram", vertical: true, ratio: "9/16", embed: "https://www.instagram.com/" + (m[1] === "reels" ? "reel" : m[1]) + "/" + m[2] + "/embed/" });
  }
  if (/(^|\.)tiktok\.com$/.test(h)) {
    m = p.match(/\/video\/(\d+)/);
    if (m) return Object.assign({}, out, { kind: "tiktok", label: "TikTok", vertical: true, ratio: "9/16", embed: "https://www.tiktok.com/embed/v2/" + m[1] });
  }
  if (/^(x|twitter)\.com$/.test(h)) {
    m = p.match(/\/status\/(\d+)/);
    if (m) return Object.assign({}, out, { kind: "x", label: "X", vertical: true, ratio: "9/16", embed: "https://platform.twitter.com/embed/Tweet.html?id=" + m[1] });
  }
  if (h === "dailymotion.com" || h === "dai.ly") {
    m = h === "dai.ly" ? [0, p.slice(1)] : p.match(/\/video\/([a-z0-9]+)/i);
    if (m && m[1]) return Object.assign({}, out, { kind: "dailymotion", label: "Dailymotion", embed: "https://www.dailymotion.com/embed/video/" + m[1] + "?autoplay=1" });
  }
  if (h === "drive.google.com") {
    m = p.match(/\/file\/d\/([\w-]+)/);
    const id = m ? m[1] : q && q.get("id");
    if (id) return Object.assign({}, out, { kind: "drive", label: "Google Drive", embed: "https://drive.google.com/file/d/" + id + "/preview" });
  }
  return out;
}
