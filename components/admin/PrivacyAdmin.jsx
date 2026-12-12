"use client";
import React, { useState } from "react";
import { adminPatch, rpc } from "@/lib/app/backend";
import { getDb } from "@/lib/app/store";
import { Icon } from "@/components/core/media";
import { A } from "@/components/core/A";
import { RIGHTS, REPLY_DAYS } from "@/lib/app/privacy";

// ---------- Admin: DPDP data-rights requests (see, correct, erase, withdraw, complaint, nominee) ----------
const ST = ["New", "Identity checked", "Done", "Rejected"];
const KIND = Object.fromEntries(RIGHTS.map(([k, t]) => [k, t[0]]));
const fmt = (at) => (at ? new Date(at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "");
const daysLeft = (r) => Math.ceil((r.at + REPLY_DAYS * 86400000 - Date.now()) / 86400000);

function PrivacyAdmin({ db, setDb, toast }) {
  const list = db.privacyRequests || [];
  const [busy, setBusy] = useState("");
  const patch = (id, p) => {
    const d = getDb(); const r = (d.privacyRequests || []).find((x) => x.id === id); if (!r) return;
    Object.assign(r, p); setDb({ ...d });
    const body = {};
    if ("status" in p) { body.status = p.status; body.resolved_at = p.status >= 2 ? new Date().toISOString() : null; }
    if ("notes" in p) body.admin_notes = p.notes;
    adminPatch("data_requests", id, body).catch(() => toast("Could not update the server."));
  };
  const exportData = async (r) => {
    setBusy(r.id);
    try {
      const out = await rpc("dpdp_export_by_mobile", { p_mobile: r.mobile });
      const blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "data-" + r.mobile + ".json"; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } catch (e) { toast("Run the DPDP SQL patch first, then try again."); }
    setBusy("");
  };
  const erase = async (r) => {
    if (!window.confirm("Delete EVERYTHING held for " + r.mobile + " (requests, enquiries, meetings, messages, rent listings)? This cannot be undone.")) return;
    setBusy(r.id);
    try { const out = await rpc("dpdp_erase_by_mobile", { p_mobile: r.mobile }); toast("Erased: " + Object.entries(out || {}).map(([k, v]) => v + " " + k).join(", ")); patch(r.id, { status: 2 }); }
    catch (e) { toast("Run the DPDP SQL patch first, then try again."); }
    setBusy("");
  };
  return (
    <div>
      <div className="adm-panel"><h3>Privacy requests (DPDP)</h3>
        <p className="adm-det">Reply within {REPLY_DAYS} days (the law allows 90). First call back the mobile number to check it is the person. For "Delete my data" and "Withdraw my consent" use the Erase button. For "See my data" use Download.</p>
      </div>
      {list.map((r, k) => {
        const left = daysLeft(r), late = r.status < 2 && left < 0;
        return (
          <div className="adm-item" key={r.id} style={{ "--n": Math.min(k, 8) }}>
            <div className="adm-ihead"><span className="adm-type buy"><Icon name="shield" size={14} />{KIND[r.kind] || r.kind}</span><span dir="ltr">{r.id}</span></div>
            <div className="adm-who"><b>{r.name}</b><A dir="ltr" href={"tel:+91" + r.mobile}>{r.mobile}</A>{r.email ? <span dir="ltr">{r.email}</span> : null}</div>
            {r.details ? <p className="adm-det">{r.details}</p> : null}
            <p className="adm-det">{fmt(r.at)}{r.status < 2 ? " · " + (late ? "OVERDUE by " + (-left) + " days" : left + " days left") : ""}</p>
            <div className="adm-act" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <select aria-label="Status" className="inp" style={{ maxWidth: 190 }} value={r.status} onChange={(e) => patch(r.id, { status: Number(e.target.value) })}>{ST.map((s, i) => <option key={s} value={i}>{s}</option>)}</select>
              <button type="button" className="btn btn-outline" disabled={busy === r.id} onClick={() => exportData(r)}>Download their data</button>
              <button type="button" className="btn btn-outline" disabled={busy === r.id} onClick={() => erase(r)}>Erase their data</button>
            </div>
            <textarea className="inp" placeholder="Notes (what you did, or why it was rejected)" style={{ height: 64, padding: 10, marginTop: 8 }} defaultValue={r.notes} onBlur={(e) => { if (e.target.value !== r.notes) patch(r.id, { notes: e.target.value }); }} />
          </div>
        );
      })}
      {!list.length && <div className="adm-panel"><p className="adm-det">No privacy requests yet.</p></div>}
    </div>
  );
}

export { PrivacyAdmin };
