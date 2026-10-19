



// ---------- SEED PROPERTIES (descriptions/facts continue in Part 2) ----------
const P = (id, category, block, locality, area, unit, price, verified, title, extra) =>
  Object.assign({ id, category, block, locality, area, unit, price, verified, title, listingType: "sale", label: "Showcase property", visible: true }, extra || {});

const SEED_PROPERTIES = [
  P("p1", "roadtouch", "Salkhua", "Bairiya", 6, "Katha", 2600000, true, ["Road-touch plot on the Salkhua main road", "सालखुआ मुख्य मार्ग पर रोड-टच प्लॉट", "سالتھوا مین روڈ پر روڈ ٹچ پلاٹ"]),
  P("p2", "farmland", "Mahishi", "Telhar", 4, "Acre", 5200000, true, ["Four-acre paddy land with canal irrigation", "नहर सिंचाई वाली चार एकड़ धान भूमि", "نہری آبپاشی والی چار ایکڑ دھان کی زمین"]),
  P("p3", "house", "Simri Bakhtiyarpur", "Kusmi", null, "", 4800000, true, ["Three-room pucca house near Tiranga Chowk", "तिरंगा चौक के पास तीन कमरों का पक्का मकान", "ترنگا چوک کے قریب تین کمروں کا پکا مکان"]),
  P("p4", "plots", "Kahara", "Sathar", 3, "Katha", 1350000, false, ["Residential plot in a growing locality", "बढ़ते मोहल्ले में आवासीय प्लॉट", "بڑھتے ہوئے محلے میں رہائشی پلاٹ"]),
  P("p5", "shop", "Sour Bazar", "Sour", 2, "Decimal (Dismil)", 2100000, true, ["Market shop with shutter on the main bazar road", "मुख्य बाज़ार मार्ग पर शटर वाली दुकान", "مین بازار روڈ پر شٹر والی دکان"]),
  P("p6", "pond", "Patarghat", "Bakhorapur", 2, "Acre", 3400000, false, ["Fish pond with strong bund and deep water", "मज़बूत बांध और गहरे पानी वाला मत्स्य तालाब", "مضبوط بندھ اور گہرے پانی والا مچھلی تالاب"]),
  P("p7", "orchard", "Banma Itahari", "Itahri", 3, "Acre", 4100000, true, ["Mango orchard with 90 fruit-bearing trees", "90 फलदार पेड़ों वाला आम का बाग़ान", "90 پھل دار درختوں والا آم کا باغ"]),
  P("p8", "flat", "Sonbarsa", "Sonbarsa Bazar", 980, "Sq ft", 3300000, false, ["Two-bedroom flat, 980 sq ft, second floor", "दो बेडरूम फ्लैट, 980 वर्ग फुट, दूसरी मंज़िल", "دو بیڈ روم فلیٹ، 980 مربع فٹ، دوسری منزل"]),
  P("p9", "warehouse", "Nauhatta", "Nauhatta Chowk", 4800, "Sq ft", 6800000, true, ["Tin-shed godown with truck loading door", "ट्रक लोडिंग दरवाज़े वाला टीन-शेड गोदाम", "ٹرک لوڈنگ دروازے والا ٹین شیڈ گودام"]),
  P("p10", "office", "Sattar Kataiya", "Kataiya", 720, "Sq ft", 2900000, false, ["Glass-front office space, 720 sq ft", "काँच वाला ऑफ़िस स्पेस, 720 वर्ग फुट", "شیشے والا آفس اسپیس، 720 مربع فٹ"]),
  P("p11", "hostel", "Kahara", "Kahara Bazar", 12, "rooms", 5400000, true, ["Student hostel building with 12 rooms", "12 कमरों वाली छात्र हॉस्टल इमारत", "12 کمروں والی طلبہ ہوسٹل عمارت"]),
  P("p12", "rental", "Simri Bakhtiyarpur", "Simri", null, "", 15000, false, ["Two-room house on rent near the bus stand", "बस स्टैंड के पास किराए पर दो कमरों का मकान", "بس اسٹینڈ کے قریب کرایہ پر دو کمروں کا مکان"], { listingType: "rent" }),
];

const priceSuffix = (p) => (p.listingType === "rent" ? "/mo" : "");


// ---------- SHAYARI (exact text) ----------
const SHAYARI = {
  en: [
    ["The falcon rules the sky, yet seeks one patch of earth to call its own;", "build your castle, friend, where honesty is the cornerstone."],
    ["Soil is the mother of every skyline,", "and trust the architect of every home."],
    ["Let your selfhood rise as high as your roof —", "and let no deal be sealed without the truth."],
  ],
  hi: [
    ["मिट्टी की कोख में पलता है आसमान का ख़्वाब,", "भरोसे की नींव पर बनता है हर आशियाँ लाजवाब।"],
    ["शाहीन-सा हौसला रख, पर नींव रख ज़मीन में,", "सच्चाई जहाँ साथ चले, बरकत है उसी यक़ीन में।"],
    ["वही सौदा है सौदा, जिसमें हो अमानत की शान,", "पर्दे में रहे नाम, और ऊँचा रहे ईमान।"],
  ],
  ur: [
    ["زمیں کے سینے میں پوشیدہ ہے خودی کا راز،", "جو بھروسے کا ہو ہم سفر، وہی ہے سرفراز۔"],
    ["شاہیں بلند پرواز سہی، پر آشیاں ہے خاک میں،", "ہر عظمت کی بنیاد ہے اسی تابناک خاک میں۔"],
    ["جہاں صداقت ہو، وہاں برکت ہے،", "سودا وہی جو امانت کی صورت ہے۔"],
  ],
};


// ---------- REVIEWS (real, consented) ----------
const R = (id, name, role, text) => ({ id, name, role, text, rating: 5, visible: true });

const SEED_REVIEWS = [
  R(1, "Abu Faiz", ["Farmer, Salkhua", "किसान, सालखुआ", "کسان، سالتھوا"], ["They found me a buyer without putting my name anywhere public. Everything was explained before we met.", "मेरा नाम कहीं सार्वजनिक किए बिना खरीदार मिल गया। मिलने से पहले ही सब समझा दिया गया।", "میرا نام کہیں عوامی کیے بغیر خریدار مل گیا۔ ملنے سے پہلے ہی سب سمجھا دیا گیا۔"]),
  R(2, "Abuzar Gaffari", ["Shop owner, Sour Bazar", "दुकानदार, सौर बाज़ार", "دکان دار، سور بازار"], ["The document checklist saved me three trips to the registry office.", "दस्तावेज़ सूची से रजिस्ट्री कार्यालय के तीन चक्कर बच गए।", "دستاویزات کی فہرست سے رجسٹری دفتر کے تین چکر بچ گئے۔"]),
  R(3, "Ummul Wara", ["Teacher, Simri Bakhtiyarpur", "शिक्षिका, सिमरी बख्तियारपुर", "استانی، سمری بختیار پور"], ["As a woman buyer, I liked that introductions were private and my family could join the meeting.", "खरीदार के रूप में मुझे अच्छा लगा कि परिचय निजी थे और परिवार मीटिंग में आ सकता था।", "خریدار ہونے کے ناطے مجھے اچھا لگا کہ تعارف نجی تھے اور خاندان میٹنگ میں آ سکتا تھا۔"]),
  R(4, "Ruslaan", ["Student, Kahara", "छात्र, कहारा", "طالب علم، کہارا"], ["I was looking for a hostel. They shortlisted three and I chose without any pressure.", "मैं हॉस्टल ढूँढ रहा था। तीन दिखाए और बिना दबाव के चुन लिया।", "میں ہوسٹل تلاش کر رہا تھا۔ تین دکھائے اور بغیر دباؤ کے منتخب کر لیا۔"]),
  R(5, "Zikrullah", ["Fish farmer, Patarghat", "मत्स्य किसान, पतरघाट", "مچھلی فارمر، پترگھاٹ"], ["Pond papers were checked by a lawyer before any advance money was discussed.", "तालाब के कागज़ वकील से जाँचे गए, उसके बाद ही पैसे की बात हुई।", "تالاب کے کاغذات وکیل سے جانچے گئے، اس کے بعد ہی رقم کی بات ہوئی۔"]),
  R(6, "Ghulaam Yazdani", ["Landowner, Mahishi", "भूमि मालिक, महिषी", "زمیندار، مہیشی"], ["My father's land sale took patience, but the commission was told on day one. No surprises.", "पिता की ज़मीन बिकने में समय लगा, पर कमीशन पहले दिन ही बताया गया। कोई हैरानी नहीं।", "والد کی زمین بکنے میں وقت لگا، مگر کمیشن پہلے دن ہی بتا دیا گیا۔ کوئی حیرانی نہیں۔"]),
  R(7, "Abu Bakar", ["Contractor, Sonbarsa", "ठेकेदार, सोनबरसा", "ٹھیکیدار، سونبرسا"], ["The unit converter cleared up katha and decimal confusion for my whole team.", "यूनिट कन्वर्टर से मेरी टीम की कट्ठा-डिसमिल उलझन सुलझ गई।", "یونٹ کنورٹر سے میری ٹیم کی کٹھا اور ڈیسی مل الجھن حل ہو گئی۔"]),
  R(8, "Zaki Inb E Israil", ["Clerk, Banma Itahri", "क्लर्क, बनमा इतहड़ी", "کلرک، بنما اتھڑی"], ["Every meeting happened at their office with papers in front of us. That is what builds trust.", "हर मीटिंग कार्यालय में कागज़ सामने रखकर हुई। इसी से भरोसा बनता है।", "ہر میٹنگ دفتر میں کاغذات سامنے رکھ کر ہوئی۔ اسی سے اعتماد بنتا ہے۔"]),
  R(9, "Javed Hashmi", ["Retired officer, Saharsa Town", "सेवानिवृत्त अधिकारी, सहरसा टाउन", "ریٹائرڈ افسر، سہرسا ٹاؤن"], ["Verification felt serious — they called the amin, checked mutation, and only then introduced us.", "सत्यापन गंभीर लगा — अमीन से बात की, म्यूटेशन देखा, तब परिचय कराया।", "تصدیق سنجیدہ لگی — امین سے بات کی، میوٹیشن دیکھا، تب تعارف کرایا۔"]),
];

SEED_REVIEWS[1].visible = false;
 // Abuzar Gaffari is the site owner; shown only if re-enabled in Admin
// Founder note: used ONLY on the About page.
// Admin → Founder can change the photo, name, role and message (EN/HI/UR). These are the defaults.
const FOUNDER = {
  name: ["Abuzar Gaffari", "अबुज़र गफ़्फ़ारी", "ابوذر غفاری"],
  role: ["Founder, Earthix Property", "संस्थापक, अर्थिक्स प्रॉपर्टी", "بانی، ارتھکس پراپرٹی"],
  note: [
    "A land or house deal is the biggest decision most families ever make, and it should never feel like a gamble. We built Earthix Property so that every family in Saharsa can buy or sell privately — with checked papers, a commission told on day one, and no name or number on a public board. Your trust is the only thing we are really building here.",
    "ज़मीन या मकान का सौदा ज़्यादातर परिवारों के जीवन का सबसे बड़ा फ़ैसला होता है, और यह कभी जुए जैसा नहीं लगना चाहिए। हमने अर्थिक्स प्रॉपर्टी इसलिए बनाया ताकि सहरसा का हर परिवार निजी तौर पर खरीद-बिक्री कर सके — जाँचे हुए कागज़ों के साथ, पहले दिन बताए गए कमीशन के साथ, और किसी सार्वजनिक बोर्ड पर नाम या नंबर के बिना। हम यहाँ असल में आपका भरोसा बना रहे हैं।",
    "زمین یا مکان کا سودا زیادہ تر خاندانوں کی زندگی کا سب سے بڑا فیصلہ ہوتا ہے، اور اسے کبھی جوا نہیں لگنا چاہیے۔ ہم نے ارتھکس پراپرٹی اس لیے بنایا تاکہ سہرسا کا ہر خاندان نجی طور پر خرید و فروخت کر سکے — جانچے ہوئے کاغذات کے ساتھ، پہلے دن بتائے گئے کمیشن کے ساتھ، اور کسی عوامی بورڈ پر نام یا نمبر کے بغیر۔ ہم یہاں دراصل آپ کا اعتماد بنا رہے ہیں۔",
  ],
  photo: "",
};

function getFounder(settings) {
  const f = (settings && settings.founder) || {};
  const pk = (k) => { const a = f[k]; return Array.isArray(a) && a.some((x) => x && String(x).trim()) ? [0, 1, 2].map((i) => (a[i] && String(a[i]).trim()) || (a[0] && String(a[0]).trim()) || FOUNDER[k][i]) : FOUNDER[k]; };
  return { name: pk("name"), role: pk("role"), note: pk("note"), photo: f.photo || "" };
}

const rvInitial = (name) => { const w = String(name || "?").trim().split(/\s+/); return ((w[0] || "?")[0] + (w.length > 1 ? w[w.length - 1][0] : "")).toUpperCase(); };

export { FOUNDER, P, R, SEED_PROPERTIES, SEED_REVIEWS, SHAYARI, getFounder, priceSuffix, rvInitial };
