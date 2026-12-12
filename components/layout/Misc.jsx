"use client";
import React from "react";
import { pick, useLang } from "@/components/core/lang";
import { goBack } from "@/lib/app/nav";
import { Icon } from "@/components/core/media";
import { BRAND, LANG_IDX, catName, fmtINR } from "@/lib/app/constants";
import { getDb } from "@/lib/app/store";
import { detailLines } from "@/components/forms/FormKit";
import { safeUrl } from "@/components/property/PropertyMedia";


function BackBar() {
  const { t } = useLang();
  return <div className="wrap" style={{ paddingTop: 8, paddingBottom: 0 }}><button type="button" className="backbar" onClick={goBack}><Icon name="chevL" size={20} />{t("back")}</button></div>;
}

// ---------- WHATSAPP MESSAGES (detailed, in the visitor's language) ----------
function waText(kind, d, lang) {
  const i = LANG_IDX[lang] ?? 0;
  const L = (en, hi, ur) => [en, hi, ur][i];
  const nl = (...a) => a.filter((x) => x !== null && x !== undefined && x !== false).join("\n");
  const head = "🏡 *" + BRAND[i] + "*";
  const hello = L("Hello Earthix Property team,", "नमस्ते अर्थिक्स प्रॉपर्टी टीम,", "السلام علیکم ارتھکس پراپرٹی ٹیم،");
  const myName = L("My name:", "मेरा नाम:", "میرا نام:");
  const thanks = L("Thank you.", "धन्यवाद।", "شکریہ۔");
  const priv = L("Please keep my details private. Thank you.", "कृपया मेरा विवरण निजी रखें। धन्यवाद।", "براہِ کرم میری تفصیلات نجی رکھیں۔ شکریہ۔");
  const saharsa = L("Saharsa", "सहरसा", "سہرسا");
  const kat = getDb().settings.sqftPerKatha;
  if (kind === "property") {
    const p = d.p;
    const price = fmtINR(p.price) + (p.listingType === "rent" ? L("/month", "/माह", "/ماہ") : "");
    return nl(
      head + " – " + L("Property Enquiry", "प्रॉपर्टी पूछताछ", "پراپرٹی انکوائری"), "",
      L("Hello, I am interested in this property:", "नमस्ते, मुझे इस प्रॉपर्टी में रुचि है:", "السلام علیکم، مجھے اس پراپرٹی میں دلچسپی ہے:"), "",
      "📌 *" + pick(p.title, lang) + "*",
      "🆔 " + L("Property ID: ", "प्रॉपर्टी ID: ", "پراپرٹی ID: ") + p.id,
      "🏷️ " + L("Category: ", "श्रेणी: ", "زمرہ: ") + catName(p.category, lang),
      "📍 " + L("Location: ", "स्थान: ", "مقام: ") + p.locality + ", " + p.block + ", " + saharsa,
      p.area ? "📐 " + L("Area: ", "क्षेत्रफल: ", "رقبہ: ") + p.area + " " + p.unit : null,
      "💰 " + L("Price: ", "कीमत: ", "قیمت: ") + price + (d.ppk ? " (≈ " + fmtINR(Math.round(d.ppk)) + " " + L("per Katha", "प्रति कट्ठा", "فی کٹھا") + ")" : ""),
      p.verified ? "✅ " + L("Admin-verified listing", "एडमिन-सत्यापित लिस्टिंग", "ایڈمن سے تصدیق شدہ لسٹنگ") : null,
      "🔗 " + d.link, "",
      L("Please share:", "कृपया ये जानकारी साझा करें:", "براہِ کرم یہ معلومات بتائیں:"),
      "1. " + L("Availability and final price", "उपलब्धता और अंतिम कीमत", "دستیابی اور حتمی قیمت"),
      "2. " + L("Documents available", "उपलब्ध दस्तावेज़", "دستیاب دستاویزات"),
      "3. " + L("Earliest meeting time at your office", "आपके कार्यालय में मीटिंग का सबसे जल्दी समय", "آپ کے دفتر میں میٹنگ کا قریب ترین وقت"), "",
      myName, L("Preferred date & time:", "पसंदीदा तारीख़ और समय:", "پسندیدہ تاریخ اور وقت:"), "", priv);
  }
  if (kind === "meeting") {
    const purposes = { buy: ["Buy a property", "प्रॉपर्टी खरीदना", "پراپرٹی خریدنا"], sell: ["Sell a property", "प्रॉपर्टी बेचना", "پراپرٹی بیچنا"], visit: ["Site visit", "साइट विज़िट", "سائٹ وزٹ"], consult: ["Consultation", "परामर्श", "مشاورت"] };
    return nl(
      head + " – " + L("Meeting Booking", "मीटिंग बुकिंग", "میٹنگ بکنگ"), "",
      L("Hello, I have booked a meeting. Please confirm my slot:", "नमस्ते, मैंने मीटिंग बुक की है। कृपया मेरा स्लॉट कन्फ़र्म करें:", "السلام علیکم، میں نے میٹنگ بک کی ہے۔ براہِ کرم میرا سلاٹ کنفرم کریں:"), "",
      "🆔 " + L("Booking ID: ", "बुकिंग ID: ", "بکنگ ID: ") + d.id,
      "👤 " + L("Name: ", "नाम: ", "نام: ") + d.name,
      "📱 " + L("Mobile: ", "मोबाइल: ", "موبائل: ") + d.mobile,
      "🎯 " + L("Purpose: ", "उद्देश्य: ", "مقصد: ") + (purposes[d.purpose] ? purposes[d.purpose][i] : d.purpose),
      "📅 " + L("Date: ", "तारीख़: ", "تاریخ: ") + d.date,
      "🕒 " + L("Time: ", "समय: ", "وقت: ") + d.slot,
      "📍 " + L("Office: ", "कार्यालय: ", "دفتر: ") + pick(getDb().settings.address, lang),
      "📄 " + L("Documents: ", "दस्तावेज़: ", "دستاویزات: ") + (d.bringLater ? L("some will be brought later", "कुछ बाद में लाए जाएँगे", "کچھ بعد میں لائی جائیں گی") : L("ready to bring", "सभी तैयार हैं", "تمام تیار ہیں")), "",
      thanks);
  }
  if (kind === "sell") {
    return nl(
      head + " – " + L("Sell Request", "बिक्री अनुरोध", "فروخت کی درخواست"), "",
      L("Hello, I have submitted a sell request. Please confirm and guide me on the next steps:", "नमस्ते, मैंने बिक्री अनुरोध भेजा है। कृपया पुष्टि करें और अगले चरण बताएँ:", "السلام علیکم، میں نے فروخت کی درخواست بھیجی ہے۔ براہِ کرم تصدیق کریں اور اگلے مراحل بتائیں:"), "",
      "🆔 " + L("Request ID: ", "अनुरोध ID: ", "درخواست ID: ") + d.id,
      "🏷️ " + L("Category: ", "श्रेणी: ", "زمرہ: ") + catName(d.category, lang),
      "📍 " + L("Location: ", "स्थान: ", "مقام: ") + (d.district ? [d.village, d.panchayat, d.block, d.district].filter(Boolean).join(", ") : d.locality + ", " + d.block + ", " + saharsa),
      "📐 " + L("Area: ", "क्षेत्रफल: ", "رقبہ: ") + d.area + " " + d.unit,
      "💰 " + L("Expected price: ", "अपेक्षित कीमत: ", "متوقع قیمت: ") + fmtINR(d.price),
      ...detailLines(d.category, d.details, "sell", lang).map((x) => "• " + x),
      safeUrl(d.mapLink) ? "📍 " + L("Map: ", "मैप: ", "نقشہ: ") + d.mapLink : null,
      safeUrl(d.mediaLink) ? "🎞️ " + L("Photos/video: ", "फ़ोटो/वीडियो: ", "تصاویر/ویڈیو: ") + d.mediaLink : null,
      "👤 " + L("Name: ", "नाम: ", "نام: ") + d.name,
      "📱 " + L("Mobile: ", "मोबाइल: ", "موبائل: ") + d.mobile, "",
      priv);
  }
  if (kind === "buy") {
    const rng = (a, b, u) => (a && b ? a + "–" + b : a || b) ? ((a && b ? a + "–" + b : a || b) + (u ? " " + u : "")) : "";
    return nl(
      head + " – " + L("Buying Requirement", "खरीद की ज़रूरत", "خریداری کی ضرورت"), "",
      L("Hello, I have submitted my buying requirement. Please call me to discuss:", "नमस्ते, मैंने अपनी खरीद की ज़रूरत भेजी है। कृपया बात करने के लिए कॉल करें:", "السلام علیکم، میں نے اپنی خریداری کی ضرورت بھیجی ہے۔ براہِ کرم بات کرنے کے لیے کال کریں:"), "",
      "🆔 " + L("Request ID: ", "अनुरोध ID: ", "درخواست ID: ") + d.id,
      "🏷️ " + L("Looking for: ", "चाहिए: ", "درکار: ") + catName(d.category, lang),
      d.purpose ? "🎯 " + L("Purpose: ", "उद्देश्य: ", "مقصد: ") + d.purpose : null,
      "📍 " + L("Preferred location: ", "पसंदीदा स्थान: ", "پسندیدہ مقام: ") + [d.village, d.panchayat, d.block, d.district].filter(Boolean).join(", "),
      rng(d.areaMin, d.areaMax, d.unit) ? "📐 " + L("Area: ", "क्षेत्रफल: ", "رقبہ: ") + rng(d.areaMin, d.areaMax, d.unit) : null,
      "💰 " + L("Budget: ", "बजट: ", "بجٹ: ") + (d.budgetMin ? fmtINR(d.budgetMin) + " – " : L("up to ", "अधिकतम ", "زیادہ سے زیادہ ")) + fmtINR(d.budgetMax),
      d.timeline ? "🕒 " + L("When: ", "कब: ", "کب: ") + d.timeline : null,
      d.funding ? "💳 " + L("Payment: ", "भुगतान: ", "ادائیگی: ") + d.funding : null,
      ...detailLines(d.category, d.details, "buy", lang).map((x) => "• " + x),
      d.notes ? "📝 " + d.notes : null,
      "👤 " + L("Name: ", "नाम: ", "نام: ") + d.name,
      "📱 " + L("Mobile: ", "मोबाइल: ", "موبائل: ") + d.mobile, "",
      priv);
  }
  if (kind === "rent") {
    const o = d.rentFlag === "out";
    const per = L("/month", "/माह", "/ماہ");
    return nl(
      head + " – " + (o ? L("Rent Out Request", "किराये पर देने का अनुरोध", "کرائے پر دینے کی درخواست") : L("Rental Requirement", "किराये की ज़रूरत", "کرائے کی ضرورت")), "",
      o ? L("Hello, I want to give my property on rent. Please confirm and guide me:", "नमस्ते, मैं अपनी प्रॉपर्टी किराये पर देना चाहता/चाहती हूँ। कृपया पुष्टि करें और अगले चरण बताएँ:", "السلام علیکم، میں اپنی پراپرٹی کرائے پر دینا چاہتا/چاہتی ہوں۔ براہِ کرم تصدیق کریں اور اگلے مراحل بتائیں:") : L("Hello, I need a property on rent. Please call me to discuss:", "नमस्ते, मुझे किराये पर प्रॉपर्टी चाहिए। कृपया बात करने के लिए कॉल करें:", "السلام علیکم، مجھے کرائے پر پراپرٹی چاہیے۔ براہِ کرم بات کرنے کے لیے کال کریں:"), "",
      "🆔 " + L("Request ID: ", "अनुरोध ID: ", "درخواست ID: ") + d.id,
      "🏷️ " + (o ? L("Property: ", "प्रॉपर्टी: ", "پراپرٹی: ") : L("Looking for: ", "चाहिए: ", "درکار: ")) + catName(d.category, lang),
      "📍 " + L("Location: ", "स्थान: ", "مقام: ") + [d.village, d.panchayat, d.block, d.district].filter(Boolean).join(", "),
      "💰 " + (o ? L("Expected rent: ", "अपेक्षित किराया: ", "متوقع کرایہ: ") + fmtINR(d.price) + per : L("Rent budget: ", "किराया बजट: ", "کرائے کا بجٹ: ") + (d.budgetMin ? fmtINR(d.budgetMin) + " – " : L("up to ", "अधिकतम ", "زیادہ سے زیادہ ")) + fmtINR(d.budgetMax) + per),
      !o && d.timeline ? "🕒 " + L("Move-in: ", "रहने का समय: ", "منتقلی کا وقت: ") + d.timeline : null,
      !o && d.stay ? "⏳ " + L("Stay: ", "रहने की अवधि: ", "رہنے کی مدت: ") + d.stay : null,
      ...detailLines(d.category, d.details, o ? "rentout" : "rentin", lang).map((x) => "• " + x),
      o && safeUrl(d.mapLink) ? "📍 " + L("Map: ", "मैप: ", "نقشہ: ") + d.mapLink : null,
      o && safeUrl(d.mediaLink) ? "🎞️ " + L("Photos/video: ", "फ़ोटो/वीडियो: ", "تصاویر/ویڈیو: ") + d.mediaLink : null,
      d.notes ? "📝 " + d.notes : null,
      "👤 " + L("Name: ", "नाम: ", "نام: ") + d.name,
      "📱 " + L("Mobile: ", "मोबाइल: ", "موبائل: ") + d.mobile, "",
      priv);
  }
  if (kind === "category") {
    return nl(
      head + " – " + L("Category Request", "श्रेणी अनुरोध", "زمرے کی درخواست"), "", hello,
      L("I could not find the category I am looking for. Please help me find it privately in Saharsa district.", "मुझे अपनी श्रेणी नहीं मिली। कृपया सहरसा ज़िले में उसे निजी तौर पर ढूँढने में मदद करें।", "مجھے اپنا زمرہ نہیں ملا۔ براہِ کرم ضلع سہرسا میں اسے نجی طور پر ڈھونڈنے میں مدد کریں۔"), "",
      "📌 " + L("Looking for:", "मुझे चाहिए:", "مجھے درکار ہے:"),
      "📍 " + L("Block / area:", "ब्लॉक / क्षेत्र:", "بلاک / علاقہ:"),
      "💰 " + L("Budget:", "बजट:", "بجٹ:"), "", myName, "", priv);
  }
  if (kind === "noresults") {
    return nl(
      head + " – " + L("Property Search", "प्रॉपर्टी खोज", "پراپرٹی تلاش"), "", hello,
      L("I could not find a property matching these filters:", "इन फ़िल्टर से मेल खाती कोई प्रॉपर्टी नहीं मिली:", "ان فلٹرز سے ملتی کوئی پراپرٹی نہیں ملی:"),
      (d.parts && d.parts.length ? d.parts.map((x) => "• " + x) : ["• " + L("No filters", "कोई फ़िल्टर नहीं", "کوئی فلٹر نہیں")]).join("\n"), "",
      L("Please inform me when something suitable is available.", "कृपया कुछ उपयुक्त उपलब्ध होने पर मुझे बताएँ।", "براہِ کرم کوئی موزوں پراپرٹی دستیاب ہو تو مجھے بتائیں۔"), "", myName, "", priv);
  }
  return nl(
    head + " – " + saharsa, "", hello,
    L("I would like to know more about your private property matchmaking service.", "मुझे आपकी निजी प्रॉपर्टी मैचमेकिंग सेवा के बारे में जानकारी चाहिए।", "مجھے آپ کی نجی پراپرٹی میچ میکنگ سروس کے بارے میں معلومات چاہیے۔"), "",
    L("Please guide me on:", "कृपया इनमें मेरा मार्गदर्शन करें:", "براہِ کرم ان میں میری رہنمائی کریں:"),
    "• " + L("Buying a property", "प्रॉपर्टी खरीदना", "پراپرٹی خریدنا"),
    "• " + L("Selling a property", "प्रॉपर्टी बेचना", "پراپرٹی بیچنا"),
    "• " + L("Booking a free meeting", "मुफ़्त मीटिंग बुक करना", "مفت میٹنگ بک کرنا"), "",
    myName, "", thanks);
}

export { BackBar, waText };
