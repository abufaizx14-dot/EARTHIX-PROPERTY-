"use client";
import React, { useState } from "react";
import { useLang } from "@/components/core/lang";
import { L3 } from "@/lib/app/content";
import { CONSENT_VERSION, RETENTION_MONTHS, openConsent } from "@/lib/app/consent";
import { GRIEVANCE_OFFICER, REPLY_DAYS, RIGHTS } from "@/lib/app/privacy";
import { getDb } from "@/lib/app/store";
import { submitRemote } from "@/lib/app/backend";
import { MOBILE_RE, EMAIL_RE, cleanMobile } from "@/lib/app/helpers";
import { Err, Field } from "@/components/forms/Meeting";
import { Turnstile } from "@/components/core/Turnstile";
import { A } from "@/components/core/A";

const R = REPLY_DAYS, M = RETENTION_MONTHS;
// Every section: [title, body] and each of them is [English, Hindi, Urdu]. Body can be a list (array of such triples) or one triple.
const SECTIONS = [
  [["1. Who we are", "1. हम कौन हैं", "1. ہم کون ہیں"], [["Earthix Property (Saharsa Property Dealer) decides why and how your personal data is used. The law calls this a Data Fiduciary. Our office address, phone numbers and email are in the footer of every page.", "Earthix Property (सहरसा प्रॉपर्टी डीलर) तय करता है कि आपका निजी डेटा क्यों और कैसे इस्तेमाल होगा। क़ानून में इसे डेटा फ़िड्यूशियरी कहते हैं। हमारा पता, फ़ोन और ईमेल हर पेज के फ़ुटर में है।", "Earthix Property (سہرسا پراپرٹی ڈیلر) طے کرتا ہے کہ آپ کا ذاتی ڈیٹا کیوں اور کیسے استعمال ہوگا۔ قانون میں اسے ڈیٹا فیڈیوشری کہتے ہیں۔ ہمارا پتہ، فون اور ای میل ہر صفحے کے فُوٹر میں ہے۔"]]],
  [["2. What we collect", "2. हम क्या लेते हैं", "2. ہم کیا لیتے ہیں"], [
    ["Only what you type into our forms: name and mobile number; email (optional); property details (type, place, area, price); up to 4 photos you choose to add; your message; the meeting date and time. If you log in or subscribe: your email.", "सिर्फ़ वही जो आप हमारे फ़ॉर्म में लिखते हैं: नाम और मोबाइल नंबर; ईमेल (वैकल्पिक); प्रॉपर्टी की जानकारी (प्रकार, जगह, क्षेत्रफल, कीमत); आपकी चुनी हुई अधिकतम 4 फ़ोटो; आपका संदेश; मीटिंग की तारीख़ और समय। लॉगिन या सब्सक्राइब करने पर: आपका ईमेल।", "صرف وہی جو آپ ہمارے فارم میں لکھتے ہیں: نام اور موبائل نمبر؛ ای میل (اختیاری)؛ پراپرٹی کی تفصیل (قسم، جگہ، رقبہ، قیمت)؛ آپ کی چنی ہوئی زیادہ سے زیادہ 4 تصاویر؛ آپ کا پیغام؛ میٹنگ کی تاریخ اور وقت۔ لاگ اِن یا سبسکرائب کرنے پر: آپ کی ای میل۔"],
    ["We do not ask for Aadhaar, PAN, bank or card details on this website. Documents are seen only at our office.", "इस वेबसाइट पर हम आधार, पैन, बैंक या कार्ड की जानकारी नहीं माँगते। दस्तावेज़ सिर्फ़ हमारे ऑफ़िस में देखे जाते हैं।", "اس ویب سائٹ پر ہم آدھار، پین، بینک یا کارڈ کی معلومات نہیں مانگتے۔ دستاویزات صرف ہمارے دفتر میں دیکھے جاتے ہیں۔"],
    ["Our security systems briefly see your IP address to stop spam and abuse. We do not use it to build a profile of you.", "हमारी सुरक्षा प्रणाली स्पैम और दुरुपयोग रोकने के लिए कुछ समय आपका IP पता देखती है। हम इससे आपकी प्रोफ़ाइल नहीं बनाते।", "ہمارا سیکیورٹی نظام اسپیم اور غلط استعمال روکنے کے لیے کچھ دیر آپ کا IP ایڈریس دیکھتا ہے۔ ہم اس سے آپ کی پروفائل نہیں بناتے۔"]]],
  [["3. Why we use it", "3. हम इसका इस्तेमाल क्यों करते हैं", "3. ہم اسے کیوں استعمال کرتے ہیں"], [["To call or WhatsApp you about your request, book meetings, match buyers and sellers privately, keep our records, stop fraud and spam, and follow the law. We send updates only if you subscribed. We do not sell your data, show ads, or profile you.", "आपके अनुरोध पर कॉल या व्हाट्सऐप करने, मीटिंग बुक करने, ख़रीदार और विक्रेता को निजी तौर पर मिलाने, रिकॉर्ड रखने, धोखाधड़ी और स्पैम रोकने और क़ानून का पालन करने के लिए। अपडेट सिर्फ़ तभी भेजते हैं जब आपने सब्सक्राइब किया हो। हम डेटा बेचते नहीं, विज्ञापन नहीं दिखाते और आपकी प्रोफ़ाइल नहीं बनाते।", "آپ کی درخواست پر کال یا واٹس ایپ کرنے، میٹنگ بُک کرنے، خریدار اور فروخت کنندہ کو نجی طور پر ملانے، ریکارڈ رکھنے، دھوکہ دہی اور اسپیم روکنے اور قانون پر عمل کرنے کے لیے۔ اپ ڈیٹس صرف تب بھیجتے ہیں جب آپ نے سبسکرائب کیا ہو۔ ہم ڈیٹا بیچتے نہیں، اشتہار نہیں دکھاتے اور آپ کی پروفائل نہیں بناتے۔"]]],
  [["4. Who can see it", "4. इसे कौन देख सकता है", "4. اسے کون دیکھ سکتا ہے"], [
    ["Our team. Services that run the website for us: Supabase (database and login), Cloudflare (hosting and security check) and Google Fonts (fonts). They work only on our instructions, and some may keep data outside India.", "हमारी टीम। वे सेवाएँ जो हमारे लिए वेबसाइट चलाती हैं: Supabase (डेटाबेस और लॉगिन), Cloudflare (होस्टिंग और सुरक्षा जाँच) और Google Fonts (फ़ॉन्ट)। वे सिर्फ़ हमारे निर्देश पर काम करती हैं और कुछ भारत के बाहर डेटा रख सकती हैं।", "ہماری ٹیم۔ وہ سروسز جو ہمارے لیے ویب سائٹ چلاتی ہیں: Supabase (ڈیٹا بیس اور لاگ اِن)، Cloudflare (ہوسٹنگ اور سیکیورٹی چیک) اور Google Fonts (فونٹس)۔ وہ صرف ہماری ہدایت پر کام کرتی ہیں اور کچھ بھارت سے باہر ڈیٹا رکھ سکتی ہیں۔"],
    ["When a buyer and a seller are matched, details are shared only after a meeting and with your OK. If you tap WhatsApp, WhatsApp's own terms apply.", "ख़रीदार और विक्रेता मिलाने पर जानकारी सिर्फ़ मीटिंग के बाद और आपकी अनुमति से दी जाती है। व्हाट्सऐप दबाने पर व्हाट्सऐप की अपनी शर्तें लागू होती हैं।", "خریدار اور فروخت کنندہ کو ملانے پر معلومات صرف میٹنگ کے بعد اور آپ کی اجازت سے دی جاتی ہیں۔ واٹس ایپ دبانے پر واٹس ایپ کی اپنی شرائط لاگو ہوتی ہیں۔"]]],
  [["5. How long we keep it", "5. हम इसे कितने समय रखते हैं", "5. ہم اسے کتنی مدت رکھتے ہیں"], [
    ["Requests, enquiries, meetings and messages: until the request is closed, then up to " + M + " months. After that they are deleted. Newsletter email: until you unsubscribe. The record of what you agreed to and when: as long as we hold your data, to prove your consent.", "अनुरोध, पूछताछ, मीटिंग और संदेश: जब तक अनुरोध बंद न हो, फिर अधिकतम " + M + " महीने। उसके बाद मिटा दिए जाते हैं। न्यूज़लेटर ईमेल: जब तक आप सदस्यता न छोड़ें। आपने क्या और कब सहमति दी, इसका रिकॉर्ड: जब तक हम आपका डेटा रखते हैं, सहमति साबित करने के लिए।", "درخواستیں، پوچھ گچھ، میٹنگیں اور پیغامات: جب تک درخواست بند نہ ہو، پھر زیادہ سے زیادہ " + M + " مہینے۔ اس کے بعد مٹا دیے جاتے ہیں۔ نیوز لیٹر ای میل: جب تک آپ سبسکرپشن ختم نہ کریں۔ آپ نے کیا اور کب رضامندی دی اس کا ریکارڈ: جب تک ہم آپ کا ڈیٹا رکھتے ہیں، رضامندی ثابت کرنے کے لیے۔"],
    ["We keep data longer only when a law requires it.", "क़ानून की ज़रूरत हो तभी हम डेटा ज़्यादा समय रखते हैं।", "ہم ڈیٹا زیادہ مدت صرف تب رکھتے ہیں جب قانون کا تقاضا ہو۔"]]],
  [["6. Your rights", "6. आपके अधिकार", "6. آپ کے حقوق"], [
    ["You can: see what data we hold and who got it; correct, complete or update it; ask us to delete it; withdraw your consent at any time; make a complaint; and name a nominee who can use these rights for you if you die or cannot act.", "आप कर सकते हैं: देखें कि हमारे पास कौन-सा डेटा है और किसे मिला; उसे सुधारें, पूरा करें या अपडेट करें; उसे मिटाने को कहें; कभी भी सहमति वापस लें; शिकायत करें; और ऐसा नॉमिनी तय करें जो आपकी मृत्यु या असमर्थता पर ये अधिकार इस्तेमाल कर सके।", "آپ کر سکتے ہیں: دیکھیں کہ ہمارے پاس کون سا ڈیٹا ہے اور کسے ملا؛ اسے درست، مکمل یا اپ ڈیٹ کریں؛ اسے مٹانے کو کہیں؛ کبھی بھی رضامندی واپس لیں؛ شکایت کریں؛ اور ایسا نامزد شخص مقرر کریں جو آپ کی وفات یا معذوری پر یہ حقوق استعمال کر سکے۔"],
    ["Withdrawing consent is as easy as giving it: use \"Privacy settings\" in the footer for what this website stores on your device, and the \"Your data rights\" page for the details you sent us. After you withdraw we stop using your data and delete it, unless a law says we must keep it.", "सहमति वापस लेना उतना ही आसान है जितना देना: इस वेबसाइट द्वारा आपके डिवाइस पर रखी चीज़ों के लिए फ़ुटर में \"प्राइवेसी सेटिंग्स\" और आपके भेजे विवरण के लिए \"आपके डेटा अधिकार\" पेज इस्तेमाल करें। वापस लेने के बाद हम आपका डेटा इस्तेमाल करना बंद करते हैं और मिटा देते हैं, जब तक कोई क़ानून रखने को न कहे।", "رضامندی واپس لینا اتنا ہی آسان ہے جتنا دینا: اس ویب سائٹ کی آپ کے ڈیوائس پر رکھی چیزوں کے لیے فُوٹر میں \"پرائیویسی سیٹنگز\" اور آپ کے بھیجے ہوئے کوائف کے لیے \"آپ کے ڈیٹا کے حقوق\" صفحہ استعمال کریں۔ واپس لینے کے بعد ہم آپ کا ڈیٹا استعمال کرنا بند کرتے ہیں اور مٹا دیتے ہیں، جب تک کوئی قانون رکھنے کو نہ کہے۔"],
    ["We answer as soon as possible and within " + R + " days. To protect you, we first call back the mobile number you gave to check that it is really you.", "हम जल्द से जल्द और " + R + " दिन के अंदर जवाब देते हैं। आपकी सुरक्षा के लिए हम पहले आपके दिए मोबाइल नंबर पर कॉल करके पक्का करते हैं कि यह वाक़ई आप हैं।", "ہم جلد از جلد اور " + R + " دن کے اندر جواب دیتے ہیں۔ آپ کی حفاظت کے لیے ہم پہلے آپ کے دیے ہوئے موبائل نمبر پر کال کر کے یقین کرتے ہیں کہ یہ واقعی آپ ہیں۔"]]],
  [["7. Children", "7. बच्चे", "7. بچے"], [["This website is for adults (18 years or older). We do not knowingly collect data of children. If a child's data reached us, a parent or guardian can ask us to delete it.", "यह वेबसाइट वयस्कों (18 साल या अधिक) के लिए है। हम जानबूझकर बच्चों का डेटा नहीं लेते। अगर किसी बच्चे का डेटा हम तक पहुँचा है तो माता-पिता या अभिभावक उसे मिटाने को कह सकते हैं।", "یہ ویب سائٹ بالغوں (18 سال یا زیادہ) کے لیے ہے۔ ہم جان بوجھ کر بچوں کا ڈیٹا نہیں لیتے۔ اگر کسی بچے کا ڈیٹا ہم تک پہنچا ہے تو والدین یا سرپرست اسے مٹانے کو کہہ سکتے ہیں۔"]]],
  [["8. Security and breaches", "8. सुरक्षा और डेटा लीक", "8. سیکیورٹی اور ڈیٹا لیک"], [["The site uses HTTPS. Only our admin team can open the data, after login. Forms have a security check and limits against abuse. If a data breach affects you, we will tell you and the Data Protection Board of India without delay, as the law requires.", "साइट HTTPS पर चलती है। डेटा सिर्फ़ हमारी एडमिन टीम लॉगिन के बाद खोल सकती है। फ़ॉर्म में सुरक्षा जाँच और दुरुपयोग रोकने की सीमाएँ हैं। अगर डेटा लीक होता है और आप प्रभावित होते हैं तो हम क़ानून के अनुसार बिना देरी आपको और भारतीय डेटा संरक्षण बोर्ड को बताएँगे।", "سائٹ HTTPS پر چلتی ہے۔ ڈیٹا صرف ہماری ایڈمن ٹیم لاگ اِن کے بعد کھول سکتی ہے۔ فارم میں سیکیورٹی چیک اور غلط استعمال روکنے کی حدیں ہیں۔ اگر ڈیٹا لیک ہو اور آپ متاثر ہوں تو ہم قانون کے مطابق بلا تاخیر آپ کو اور ڈیٹا پروٹیکشن بورڈ آف انڈیا کو بتائیں گے۔"]]],
  [["9. Complaints", "9. शिकायत", "9. شکایت"], null], // filled with the officer's contact below
  [["10. Changes", "10. बदलाव", "10. تبدیلیاں"], [["Version " + CONSENT_VERSION + ". If we change this notice in a way that matters, we ask for your consent again.", "संस्करण " + CONSENT_VERSION + "। अगर हम इस नोटिस में कोई ज़रूरी बदलाव करते हैं तो आपसे दोबारा सहमति माँगेंगे।", "ورژن " + CONSENT_VERSION + "۔ اگر ہم اس نوٹس میں کوئی اہم تبدیلی کرتے ہیں تو آپ سے دوبارہ رضامندی مانگیں گے۔"]]],
];

function PrivacyNotice() {
  const { lang } = useLang();
  const st = getDb().settings || {};
  const phone = (st.phones || [])[0] || "", email = st.email || "";
  const T = (a) => L3(lang, a[0], a[1], a[2]);
  return (
    <div className="card pvn">
      <p className="cb">{L3(lang, "This notice explains, in plain words, what personal data Earthix Property collects, why, and what you can do about it. It follows India's Digital Personal Data Protection Act, 2023 and the DPDP Rules, 2025.", "यह नोटिस सरल शब्दों में बताता है कि Earthix Property कौन-सा निजी डेटा लेता है, क्यों लेता है और आप क्या कर सकते हैं। यह भारत के डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023 और DPDP नियम, 2025 के अनुसार है।", "یہ نوٹس سادہ الفاظ میں بتاتا ہے کہ Earthix Property کون سا ذاتی ڈیٹا لیتا ہے، کیوں لیتا ہے اور آپ کیا کر سکتے ہیں۔ یہ بھارت کے ڈیجیٹل پرسنل ڈیٹا پروٹیکشن ایکٹ 2023 اور DPDP رولز 2025 کے مطابق ہے۔")}</p>
      {SECTIONS.map(([title, body], i) => (
        <section key={i} className="pvn-s">
          <h3>{T(title)}</h3>
          {body ? body.map((x, j) => <p key={j} className="cb">{T(x)}</p>) : (
            <p className="cb">{L3(lang, "Write to our ", "पहले हमारे ", "پہلے ہمارے ")}<b>{T(GRIEVANCE_OFFICER)}</b>{L3(lang, ": ", " को लिखें: ", " کو لکھیں: ")}<span dir="ltr">{email}{phone ? " · " + phone : ""}</span>{L3(lang, ". We reply within " + R + " days. If you are not satisfied, you can complain to the Data Protection Board of India. You can also use ", "। हम " + R + " दिन में जवाब देते हैं। संतुष्ट न हों तो आप भारतीय डेटा संरक्षण बोर्ड में शिकायत कर सकते हैं। आप ", "۔ ہم " + R + " دن میں جواب دیتے ہیں۔ مطمئن نہ ہوں تو آپ ڈیٹا پروٹیکشن بورڈ آف انڈیا میں شکایت کر سکتے ہیں۔ آپ ")}<A href="#/legal?tab=rights" style={{ textDecoration: "underline" }}>{L3(lang, "Your data rights", "आपके डेटा अधिकार", "آپ کے ڈیٹا کے حقوق")}</A>{L3(lang, " page too.", " पेज भी इस्तेमाल कर सकते हैं।", " صفحہ بھی استعمال کر سکتے ہیں۔")}</p>
          )}
        </section>
      ))}
      <button type="button" className="btn btn-outline" style={{ marginTop: 10 }} onClick={openConsent}>{L3(lang, "Open privacy settings", "प्राइवेसी सेटिंग्स खोलें", "پرائیویسی سیٹنگز کھولیں")}</button>
    </div>
  );
}

const STORE = [
  ["earthix_property_consent", ["Remembers your privacy choice", "आपकी प्राइवेसी पसंद याद रखता है", "آپ کا پرائیویسی انتخاب یاد رکھتا ہے"], 0, ["Until you change it", "जब तक आप न बदलें", "جب تک آپ نہ بدلیں"]],
  ["earthix_property_admin_guard", ["Counts wrong admin login tries (security lock). Only on the admin login page.", "एडमिन लॉगिन की गलत कोशिशें गिनता है (सुरक्षा लॉक)। सिर्फ़ एडमिन लॉगिन पेज पर।", "ایڈمن لاگ اِن کی غلط کوششیں گنتا ہے (سیکیورٹی لاک)۔ صرف ایڈمن لاگ اِن صفحے پر۔"], 0, ["Until the lock ends", "लॉक ख़त्म होने तक", "لاک ختم ہونے تک"]],
  ["sb-… (Supabase)", ["Keeps you logged in. Only if you log in.", "आपको लॉगिन रखता है। सिर्फ़ लॉगिन करने पर।", "آپ کو لاگ اِن رکھتا ہے۔ صرف لاگ اِن کرنے پر۔"], 0, ["Until you log out", "जब तक आप लॉगआउट न करें", "جب تک آپ لاگ آؤٹ نہ کریں"]],
  ["Cloudflare Turnstile", ["Security check on forms. It may set its own short-lived security cookie.", "फ़ॉर्म पर सुरक्षा जाँच। यह अपनी छोटी अवधि की सुरक्षा कुकी रख सकता है।", "فارم پر سیکیورٹی چیک۔ یہ اپنی مختصر مدت کی سیکیورٹی کوکی رکھ سکتا ہے۔"], 0, ["Short", "कुछ समय", "مختصر"]],
  ["NEXT_LOCALE (cookie)", ["Remembers your language", "आपकी भाषा याद रखता है", "آپ کی زبان یاد رکھتا ہے"], 1, ["1 year", "1 साल", "1 سال"]],
  ["earthix_property_saved", ["Properties you saved on this device", "इस डिवाइस पर सेव की हुई प्रॉपर्टी", "اس ڈیوائس پر محفوظ کی ہوئی پراپرٹیاں"], 1, ["Until you remove them", "जब तक आप हटाएँ नहीं", "جب تک آپ ہٹائیں نہیں"]],
  ["earthix_property_helpful, earthix_property_rv_last", ["Reviews you marked helpful and a short wait between reviews", "'मददगार' चिह्नित समीक्षाएँ और दो समीक्षाओं के बीच छोटा इंतज़ार", "'مفید' نشان زد جائزے اور دو جائزوں کے درمیان مختصر انتظار"], 1, ["Until you clear them", "जब तक आप साफ़ न करें", "جب تک آپ صاف نہ کریں"]],
];

function CookieNotice() {
  const { lang } = useLang();
  const T = (a) => L3(lang, a[0], a[1], a[2]);
  return (
    <div className="card pvn">
      <p className="cb">{L3(lang, "We use no advertising, analytics or tracking cookies. The table shows everything this website keeps on your device. Items marked \"needs your OK\" are written only after you agree in Privacy settings.", "हम विज्ञापन, एनालिटिक्स या ट्रैकिंग कुकीज़ इस्तेमाल नहीं करते। तालिका में वह सब है जो यह वेबसाइट आपके डिवाइस पर रखती है। \"आपकी अनुमति चाहिए\" वाली चीज़ें प्राइवेसी सेटिंग्स में आपके हाँ कहने के बाद ही रखी जाती हैं।", "ہم اشتہاری، اینالیٹکس یا ٹریکنگ کوکیز استعمال نہیں کرتے۔ جدول میں وہ سب ہے جو یہ ویب سائٹ آپ کے ڈیوائس پر رکھتی ہے۔ \"آپ کی اجازت درکار\" والی چیزیں پرائیویسی سیٹنگز میں آپ کے ہاں کہنے کے بعد ہی رکھی جاتی ہیں۔")}</p>
      <div className="pvn-t" role="table">
        {STORE.map(([n, w, ok, d]) => <div className="pvn-r" role="row" key={n}><b dir="ltr">{n}</b><span>{T(w)}</span><em className={ok ? "ask" : ""}>{ok ? L3(lang, "Needs your OK", "आपकी अनुमति चाहिए", "آپ کی اجازت درکار") : L3(lang, "Necessary", "ज़रूरी", "ضروری")}</em><small>{T(d)}</small></div>)}
      </div>
      <p className="cb">{L3(lang, "Fonts load from Google Fonts, so Google can see your IP address when a page opens.", "फ़ॉन्ट Google Fonts से आते हैं, इसलिए पेज खुलते समय Google आपका IP पता देख सकता है।", "فونٹس Google Fonts سے آتے ہیں، اس لیے صفحہ کھلتے وقت Google آپ کا IP ایڈریس دیکھ سکتا ہے۔")}</p>
      <button type="button" className="btn btn-glass" style={{ marginTop: 10 }} onClick={openConsent}>{L3(lang, "Open privacy settings", "प्राइवेसी सेटिंग्स खोलें", "پرائیویسی سیٹنگز کھولیں")}</button>
    </div>
  );
}

function RightsForm() {
  const { lang } = useLang();
  const T = (a) => L3(lang, a[0], a[1], a[2]);
  const [f, setF] = useState({ type: "", name: "", mobile: "", email: "", details: "" });
  const [err, setErr] = useState({}), [busy, setBusy] = useState(false), [done, setDone] = useState(null), [cap, setCap] = useState("");
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: k === "mobile" ? cleanMobile(e.target.value) : e.target.value }));
  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (!f.type) er.type = L3(lang, "Choose what you need.", "चुनें कि आपको क्या चाहिए।", "منتخب کریں کہ آپ کو کیا چاہیے۔");
    if (f.name.trim().length < 2) er.name = L3(lang, "Enter your name.", "अपना नाम लिखें।", "اپنا نام لکھیں۔");
    if (!MOBILE_RE.test(f.mobile)) er.mobile = L3(lang, "Enter a valid 10-digit mobile number.", "सही 10 अंकों का मोबाइल नंबर लिखें।", "درست 10 ہندسوں کا موبائل نمبر لکھیں۔");
    if (f.email && !EMAIL_RE.test(f.email)) er.email = L3(lang, "Enter a valid email.", "सही ईमेल लिखें।", "درست ای میل لکھیں۔");
    if (!cap) er.cap = L3(lang, "Please complete the security check.", "कृपया सुरक्षा जाँच पूरी करें।", "براہِ کرم سیکیورٹی چیک مکمل کریں۔");
    setErr(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    submitRemote("send_rights", { type: f.type, name: f.name.trim(), mobile: f.mobile, email: f.email.trim(), details: f.details.trim(), turnstileToken: cap }).then((res) => {
      setBusy(false);
      if (!res.ok) { setErr({ form: res.error }); setCap(""); return; }
      setDone((res.data && res.data.id) || "OK");
    });
  };
  if (done) {
    return (
      <div className="card pvn">
        <h3>{L3(lang, "Request received", "अनुरोध मिल गया", "درخواست مل گئی")}</h3>
        <p className="cb"><b>ID:</b> <span dir="ltr">{done}</span></p>
        <p className="cb">{L3(lang, "We will call the mobile number you gave to check that it is you, and answer within " + R + " days.", "हम आपके दिए मोबाइल नंबर पर कॉल करके पक्का करेंगे कि यह आप हैं, और " + R + " दिन के अंदर जवाब देंगे।", "ہم آپ کے دیے ہوئے موبائل نمبر پر کال کر کے یقین کریں گے کہ یہ آپ ہیں، اور " + R + " دن کے اندر جواب دیں گے۔")}</p>
      </div>
    );
  }
  return (
    <form className="card pvn" onSubmit={submit} noValidate>
      <p className="cb">{L3(lang, "Use this form to use your rights under the DPDP Act. It is free.", "DPDP अधिनियम के अपने अधिकार इस्तेमाल करने के लिए यह फ़ॉर्म भरें। यह मुफ़्त है।", "DPDP ایکٹ کے اپنے حقوق استعمال کرنے کے لیے یہ فارم بھریں۔ یہ مفت ہے۔")}</p>
      <fieldset className="pvn-rg">
        <legend>{L3(lang, "What do you need?", "आपको क्या चाहिए?", "آپ کو کیا چاہیے؟")}</legend>
        {RIGHTS.map(([k, t, d]) => <label key={k} className={"pvn-ro" + (f.type === k ? " on" : "")}><input type="radio" name="rt" value={k} checked={f.type === k} onChange={set("type")} /><span><b>{T(t)}</b><small>{T(d)}</small></span></label>)}
        <Err m={err.type} />
      </fieldset>
      <Field id="rt-name" label={L3(lang, "Your name", "आपका नाम", "آپ کا نام")} error={err.name}><input id="rt-name" className="inp" autoComplete="name" value={f.name} onChange={set("name")} /></Field>
      <Field id="rt-mobile" label={L3(lang, "Mobile number you used with us", "जो मोबाइल नंबर आपने हमें दिया था", "جو موبائل نمبر آپ نے ہمیں دیا تھا")} error={err.mobile}><input id="rt-mobile" className="inp" dir="ltr" inputMode="numeric" autoComplete="tel-national" value={f.mobile} onChange={set("mobile")} /></Field>
      <Field id="rt-email" label={L3(lang, "Email (optional)", "ईमेल (वैकल्पिक)", "ای میل (اختیاری)")} error={err.email}><input id="rt-email" className="inp" dir="ltr" type="email" value={f.email} onChange={set("email")} /></Field>
      <Field id="rt-details" label={L3(lang, "Details (optional)", "विवरण (वैकल्पिक)", "تفصیل (اختیاری)")}><textarea id="rt-details" className="inp" maxLength={1000} style={{ height: 88, padding: 12 }} value={f.details} onChange={set("details")} /></Field>
      <Field id="rt-cap" label={L3(lang, "Security check", "सुरक्षा जाँच", "سیکیورٹی چیک")} error={err.cap}><Turnstile token={cap} onToken={setCap} /></Field>
      <Err m={err.form} />
      <button type="submit" disabled={busy} className="btn btn-glass" style={{ width: "100%", marginTop: 14 }}>{busy ? "…" : L3(lang, "Send my request", "मेरा अनुरोध भेजें", "میری درخواست بھیجیں")}</button>
    </form>
  );
}

export { CookieNotice, PrivacyNotice, RightsForm };
