"use client";
import React, { useState } from "react";
import { adminPatch } from "@/lib/app/backend";
import { getDb, saveDb } from "@/lib/app/store";
import { catName, fmtINR } from "@/lib/app/constants";

const LABEL = { pending: "Pending", approved: "Approved", rejected: "Rejected" };

// Owner rent listings: pending ones wait here. Approving publishes the listing (without name or number);
// the owner's contact details are visible to admins only.
export function AdminRentListings({ db, setDb, toast }) {
  const [filter, setFilter] = useState("pending");
  const [busy, setBusy] = useState("");
  const all = (db.rentListings || []).slice().sort((a, b) => (b.at || 0) - (a.at || 0));
  const list = all.filter((r) => filter === "all" || r.status === filter);
  const decide = async (r, status) => {
    setBusy(r.id);
    try {
      await adminPatch("rent_listings", r.id, { status });
      const d = getDb(); d.rentListings = (d.rentListings || []).map((x) => (x.id === r.id ? { ...x, status } : x)); saveDb(d); setDb({ ...d });
      toast(status === "approved" ? "Listing approved and published" : "Listing rejected");
    } catch (e) { toast("Could not update the listing. Please try again."); }
    setBusy("");
  };
  return (
    <div>
      <div role="tablist" aria-label="Rent listing status" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
        {["pending", "approved", "rejected", "all"].map((k) => (
          <button key={k} type="button" role="tab" aria-selected={filter === k} aria-pressed={filter === k} className="adm-tab" onClick={() => setFilter(k)}>{k === "all" ? "All" : LABEL[k]} ({k === "all" ? all.length : all.filter((r) => r.status === k).length})</button>
        ))}
      </div>
      {!list.length && <div className="card"><p className="cb" style={{ margin: 0 }}>No rent listings here.</p></div>}
      {list.map((r) => (
        <div className="card" key={r.id} style={{ marginBottom: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <b>{catName(r.category, "en")} · {[r.village, r.panchayat, r.block, r.district].filter(Boolean).join(", ") || r.locality || "-"}</b>
            <span className="pc">{LABEL[r.status] || r.status}</span>
          </div>
          <p className="cb" style={{ margin: "6px 0" }}>Rent: {fmtINR(r.rent)}/mo{r.area ? " · " + r.area + " " + (r.unit || "") : ""}</p>
          <p className="cb" style={{ margin: "6px 0" }}><b>Owner (private):</b> {r.ownerName} · <span dir="ltr">{r.ownerMobile}</span> · <span dir="ltr">{r.ownerEmail}</span></p>
          {r.notes ? <p className="cb" style={{ margin: "6px 0" }}>Notes: {r.notes}</p> : null}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
            {r.status !== "approved" && <button type="button" className="btn btn-primary" disabled={busy === r.id} onClick={() => decide(r, "approved")}>Approve</button>}
            {r.status !== "rejected" && <button type="button" className="btn btn-outline" disabled={busy === r.id} onClick={() => decide(r, "rejected")}>Reject</button>}
          </div>
        </div>
      ))}
    </div>
  );
}
