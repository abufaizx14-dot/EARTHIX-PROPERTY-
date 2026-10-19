"use client";
import React from "react";
import { useLang } from "@/components/core/lang";
import { LANG_IDX } from "@/lib/app/constants";
import { Icon } from "@/components/core/media";
import { A } from "@/components/core/A";


// ---------- BUY PAGE: big "not finding the right property?" banner ----------
function BuyCta() {
  const { lang } = useLang();
  const i = LANG_IDX[lang] ?? 0;
  const pts = [["Takes 2 minutes", "सिर्फ़ 2 मिनट", "صرف 2 منٹ"], ["Verified team only", "सिर्फ़ सत्यापित टीम", "صرف تصدیق شدہ ٹیم"], ["First meeting free", "पहली मीटिंग मुफ़्त", "پہلی میٹنگ مفت"]];
  const bubbles = [[14, 8, 7, 0], [30, 14, 9, 1.6], [48, 9, 6.5, 3.2], [64, 18, 10, 0.8], [80, 11, 8, 2.4], [92, 7, 7.5, 4.2], [22, 6, 8.5, 5], [70, 6, 6, 3.8]];
  return (
    <section className="buycta" aria-label={["Tell us your requirement", "अपनी ज़रूरत बताइए", "اپنی ضرورت بتائیے"][i]}>
      <div className="bubwrap" aria-hidden="true">{bubbles.map((b, k) => <span key={k} className="bub" style={{ "--l": b[0] + "%", "--s": b[1] + "px", "--d": b[2] + "s", "--dl": b[3] + "s" }} />)}</div>
      <div className="buycta-top">
        <span className="reqicon"><Icon name="users" size={24} /></span>
        <div className="buycta-ttl">
          <span className="buycta-badge"><Icon name="sparkle" size={12} />{["Private matching", "निजी मैचिंग", "نجی میچنگ"][i]}</span>
          <h2>{["Not finding the right property?", "सही प्रॉपर्टी नहीं मिली?", "صحیح پراپرٹی نہیں ملی؟"][i]}</h2>
        </div>
      </div>
      <p className="buycta-lead">{["These are only samples. Tell us the type, place and budget, and we will find your match privately.", "ये सिर्फ़ नमूने हैं। प्रकार, जगह और बजट बताइए, हम आपके लिए निजी तौर पर मेल ढूँढेंगे।", "یہ صرف نمونے ہیں۔ قسم، جگہ اور بجٹ بتائیے، ہم آپ کے لیے نجی طور پر موزوں پراپرٹی ڈھونڈیں گے۔"][i]}</p>
      <div className="reqchips">{pts.map((x, k) => <span key={x[0]} className="reqchip" style={{ "--n": k }}><Icon name="check" size={14} />{x[i]}</span>)}</div>
      <A className="btn reqbtn" href="#/buy-request"><span>{["Tell us your requirement ›", "अपनी ज़रूरत बताइए ›", "اپنی ضرورت بتائیے ›"][i]}</span></A>
    </section>
  );
}

export { BuyCta };
