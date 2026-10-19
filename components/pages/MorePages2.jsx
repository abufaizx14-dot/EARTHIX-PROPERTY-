"use client";
import React from "react";
import { getDb } from "@/lib/app/store";
import { PageHead } from "@/components/pages/PropertyPages";
import { catName } from "@/lib/app/constants";
import { Icon } from "@/components/core/media";
import { tr } from "@/lib/i18n";
import { Reviews } from "@/components/home/Reviews";
import { FooterInner } from "@/components/layout/Footer";
import { MeetingModalInner } from "@/components/forms/Meeting";


function SuccessPage() {
  const closed = (getDb().requests || []).filter((r) => r.status === 5);
  return (
    <div>
      <PageHead pill="Success stories" plain="Trusted by " hl="owners." />
      {closed.length > 0 && (
        <Section id="sec-closed">
          <h3 className="ct" style={{ textAlign: "center", marginTop: 0 }}>Closed deals: {closed.length}</h3>
          <div className="grid">{closed.map((r) => <div className="card" key={r.id}><b style={{ color: "var(--ink)" }}>{catName(r.category, "en")}</b><p className="cb">{r.block}, Saharsa · {r.area} {r.unit}</p><span className="mini v"><Icon name="check" size={12} />{tr("Closed")}</span></div>)}</div>
        </Section>
      )}
      <Reviews />
    </div>
  );
}

function Section({ alt, id, children }) {
  return <section className={"sec" + (alt ? " alt" : "")} id={id}><div className="wrap">{children}</div></section>;
}

const Footer = React.memo(FooterInner);

const MeetingModal = React.memo(MeetingModalInner);

export { Footer, MeetingModal, Section, SuccessPage };
