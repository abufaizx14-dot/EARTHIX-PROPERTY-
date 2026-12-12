import { LANG_IDX, UNITS, catName, fmtINR, fmtNum, groupOf, pricePerKatha, toSqft } from "@/lib/app/constants";
import { pick } from "@/components/core/lang";



// ===== END PART 1 =====

// ---------- PART 2 ----------
// ---------- PROPERTY DESCRIPTIONS (EN/HI/UR, from the facts) ----------
const PROP_DESC = {
  p1: ["Corner plot with 40 ft frontage on a paved road. Electricity pole nearby, boundary pillars in place, and the owner records no litigation.", "पक्की सड़क पर 40 फ़ीट फ्रंटेज वाला कोने का प्लॉट। पास में बिजली का खंभा, सीमा के पिलर लगे हैं, और मालिक के अनुसार कोई मुकदमा दर्ज नहीं।", "پکی سڑک پر 40 فٹ فرنٹیج والا کونے کا پلاٹ۔ قریب بجلی کا کھمبا، حد بندی کے ستون لگے ہیں، اور مالک کے مطابق کوئی مقدمہ درج نہیں۔"],
  p2: ["Levelled paddy land giving two crops a year. Canal water plus a boring; about 300 m of kachcha approach road.", "समतल धान भूमि, साल में दो फसलें। नहर का पानी और बोरिंग; लगभग 300 मीटर कच्चा रास्ता।", "ہموار دھان کی زمین، سال میں دو فصلیں۔ نہر کا پانی اور بورنگ؛ تقریباً 300 میٹر کچا راستہ۔"],
  p3: ["Ground-floor house with 3 rooms, kitchen, bathroom and covered veranda. Municipal water and a small courtyard.", "भूतल पर 3 कमरे, रसोई, बाथरूम और ढका बरामदा। नगर पालिका का पानी और छोटा आँगन।", "گراؤنڈ فلور پر 3 کمرے، باورچی خانہ، باتھ روم اور ڈھکا برآمدہ۔ میونسپل پانی اور چھوٹا صحن۔"],
  p4: ["Rectangular 30x90 ft plot with roads on two sides. Suits a duplex; pillars are fixed.", "30x90 फ़ीट का आयताकार प्लॉट, दो तरफ़ सड़क। डुप्लेक्स के लिए उपयुक्त; पिलर लगे हैं।", "30x90 فٹ کا مستطیل پلاٹ، دو طرف سڑک۔ ڈپلیکس کے لیے موزوں؛ ستون لگے ہیں۔"],
  p5: ["Ground-floor shop of 12x18 ft with a rolling shutter. Heavy footfall on the bazar road.", "भूतल पर 12x18 फ़ीट की दुकान, रोलिंग शटर के साथ। बाज़ार मार्ग पर भारी आवाजाही।", "گراؤنڈ فلور پر 12x18 فٹ کی دکان، رولنگ شٹر کے ساتھ۔ بازار روڈ پر بھاری آمدورفت۔"],
  p6: ["Active fishery with an average depth of 6 ft. Inlet and outlet channels are in place.", "चालू मत्स्य पालन, औसत गहराई 6 फ़ीट। पानी आने और निकलने की नालियाँ बनी हैं।", "چالو مچھلی پالن، اوسط گہرائی 6 فٹ۔ پانی آنے اور نکلنے کی نالیاں موجود ہیں۔"],
  p7: ["Mixed mature varieties on a drip line, with a storage shed. Truck access in season.", "मिश्रित परिपक्व किस्में, ड्रिप लाइन और भंडारण शेड। मौसम में ट्रक की पहुँच।", "ملی جلی پختہ اقسام، ڈرپ لائن اور اسٹوریج شیڈ۔ موسم میں ٹرک کی رسائی۔"],
  p8: ["Second-floor flat with 2 bathrooms and a road-side balcony. Covered parking; no lift.", "दूसरी मंज़िल का फ्लैट, 2 बाथरूम और सड़क की ओर बालकनी। ढकी पार्किंग; लिफ्ट नहीं।", "دوسری منزل کا فلیٹ، 2 باتھ روم اور سڑک کی طرف بالکنی۔ ڈھکی پارکنگ؛ لفٹ نہیں۔"],
  p9: ["RCC floor, three-phase power and a wide truck gate for loading.", "RCC फ़र्श, थ्री-फ़ेज़ बिजली और लोडिंग के लिए चौड़ा ट्रक गेट।", "RCC فرش، تھری فیز بجلی اور لوڈنگ کے لیے چوڑا ٹرک گیٹ۔"],
  p10: ["Reception, two cabins, pantry and washroom. Suits a clinic or consultancy.", "रिसेप्शन, दो केबिन, पैंट्री और वॉशरूम। क्लिनिक या कंसल्टेंसी के लिए उपयुक्त।", "ریسیپشن، دو کیبن، پینٹری اور واش روم۔ کلینک یا کنسلٹنسی کے لیے موزوں۔"],
  p11: ["Common kitchen and dining, four washrooms, running tenant income. Near the college road.", "साझा रसोई और भोजन कक्ष, चार वॉशरूम, चालू किरायेदार आय। कॉलेज रोड के पास।", "مشترکہ باورچی خانہ اور ڈائننگ، چار واش روم، جاری کرایہ دار آمدنی۔ کالج روڈ کے قریب۔"],
  p12: ["Kitchen, bathroom and a separate entrance. One-year agreement; family preferred.", "रसोई, बाथरूम और अलग प्रवेश। एक साल का एग्रीमेंट; परिवार को प्राथमिकता।", "باورچی خانہ، باتھ روم اور الگ داخلہ۔ ایک سال کا معاہدہ؛ خاندان کو ترجیح۔"],
};


// ---------- FULL PROPERTY DETAILS (bold, ultra-detailed). Sample facts for the showcase listings: replace with the real owner-checked facts. ----------
const L3 = (lang, en, hi, ur) => (lang === "hi" ? hi : lang === "ur" ? ur : en);

const FL = {
  front: ["Road frontage", "सड़क फ्रंटेज", "سڑک فرنٹیج"],
  pos: ["Position", "स्थिति", "پوزیشن"],
  power: ["Electricity", "बिजली", "بجلی"],
  boundary: ["Boundary", "सीमा", "حد بندی"],
  legal: ["Legal status", "कानूनी स्थिति", "قانونی حیثیت"],
  access: ["Access road", "पहुँच मार्ग", "رسائی کا راستہ"],
  best: ["Best suited for", "किसके लिए उत्तम", "کس کے لیے موزوں"],
  soil: ["Land type", "भूमि का प्रकार", "زمین کی قسم"],
  crops: ["Crops", "फसल", "فصل"],
  water: ["Water source", "पानी का स्रोत", "پانی کا ذریعہ"],
  layout: ["Layout", "बनावट", "ترتیب"],
  floor: ["Floor", "मंज़िल", "منزل"],
  outdoor: ["Outdoor", "बाहरी हिस्सा", "بیرونی حصہ"],
  shape: ["Plot shape", "प्लॉट का आकार", "پلاٹ کی شکل"],
  roads: ["Roads", "सड़कें", "سڑکیں"],
  build: ["Construction", "निर्माण", "تعمیر"],
  shopsize: ["Shop size", "दुकान का आकार", "دکان کا سائز"],
  shutter: ["Shutter", "शटर", "شٹر"],
  footfall: ["Footfall", "आवाजाही", "آمدورفت"],
  depth: ["Water depth", "पानी की गहराई", "پانی کی گہرائی"],
  channels: ["Water channels", "पानी की नालियाँ", "پانی کی نالیاں"],
  bund: ["Bund", "बांध", "بند"],
  status: ["Running status", "वर्तमान स्थिति", "موجودہ حالت"],
  trees: ["Trees", "पेड़", "درخت"],
  irrigation: ["Irrigation", "सिंचाई", "آبپاشی"],
  storage: ["Storage", "भंडारण", "اسٹوریج"],
  truck: ["Truck access", "ट्रक की पहुँच", "ٹرک کی رسائی"],
  balcony: ["Balcony", "बालकनी", "بالکنی"],
  parking: ["Parking", "पार्किंग", "پارکنگ"],
  rooms: ["Rooms", "कमरे", "کمرے"],
  facilities: ["Facilities", "सुविधाएँ", "سہولیات"],
  baths: ["Washrooms", "वॉशरूम", "واش روم"],
  income: ["Running income", "चालू आय", "جاری آمدنی"],
  terms: ["Terms", "शर्तें", "شرائط"],
  entrance: ["Entrance", "प्रवेश", "داخلہ"],
  near: ["Nearby", "पास में", "قریب"],
};

const PROP_FACTS = {
  p1: {
    hl: [["Corner plot", "कोने का प्लॉट", "کونے کا پلاٹ"], ["40 ft paved-road frontage", "पक्की सड़क पर 40 फ़ीट फ्रंटेज", "پکی سڑک پر 40 فٹ فرنٹیج"], ["Boundary pillars fixed", "सीमा के पिलर लगे", "حد بندی کے ستون لگے"], ["No litigation (owner says)", "कोई मुकदमा नहीं (मालिक के अनुसार)", "کوئی مقدمہ نہیں (مالک کے مطابق)"]],
    rows: [["front", ["40 ft on a paved road", "पक्की सड़क पर 40 फ़ीट", "پکی سڑک پر 40 فٹ"]], ["pos", ["Corner plot on the Salkhua main road", "सालखुआ मुख्य मार्ग पर कोने का प्लॉट", "سالتھوا مین روڈ پر کونے کا پلاٹ"]], ["power", ["Electricity pole nearby", "पास में बिजली का खंभा", "قریب بجلی کا کھمبا"]], ["boundary", ["Boundary pillars are in place", "सीमा के पिलर लगे हैं", "حد بندی کے ستون لگے ہیں"]], ["legal", ["Owner records no litigation; we still check the papers before any introduction", "मालिक के अनुसार कोई मुकदमा नहीं; परिचय से पहले हम काग़ज़ फिर भी जाँचते हैं", "مالک کے مطابق کوئی مقدمہ نہیں؛ تعارف سے پہلے ہم کاغذات پھر بھی جانچتے ہیں"]], ["best", ["Shop-cum-house, showroom or clinic with a road-facing front", "दुकान-सह-मकान, शोरूम या क्लिनिक, सड़क की ओर मुख वाला", "دکان کم مکان، شو روم یا کلینک، سڑک رخ والا"]]],
    near: [["On the Salkhua main road", "सालखुआ मुख्य मार्ग पर", "سالتھوا مین روڈ پر"]],
  },
  p2: {
    hl: [["Levelled paddy land", "समतल धान भूमि", "ہموار دھان کی زمین"], ["Two crops a year", "साल में दो फसलें", "سال میں دو فصلیں"], ["Canal water + boring", "नहर का पानी + बोरिंग", "نہر کا پانی + بورنگ"], ["About 300 m kachcha approach", "लगभग 300 मीटर कच्चा रास्ता", "تقریباً 300 میٹر کچا راستہ"]],
    rows: [["soil", ["Levelled paddy land", "समतल धान भूमि", "ہموار دھان کی زمین"]], ["crops", ["Two crops a year", "साल में दो फसलें", "سال میں دو فصلیں"]], ["water", ["Canal water plus a boring", "नहर का पानी और बोरिंग", "نہر کا پانی اور بورنگ"]], ["access", ["About 300 m of kachcha road from the main road", "मुख्य सड़क से लगभग 300 मीटर कच्चा रास्ता", "مین روڈ سے تقریباً 300 میٹر کچا راستہ"]], ["legal", ["Check khata, khesra and rent receipt on the Bihar land-records portal before paying", "पैसे देने से पहले बिहार भूमि पोर्टल पर खाता, खेसरा और रसीद जाँचें", "ادائیگی سے پہلے بہار زمین ریکارڈ پورٹل پر کھاتہ، کھسرا اور رسید جانچیں"]], ["best", ["Farmers and long-term land holders", "किसानों और लंबे समय के लिए ज़मीन रखने वालों के लिए", "کسانوں اور طویل مدت کے لیے زمین رکھنے والوں کے لیے"]]],
    near: [],
  },
  p3: {
    hl: [["3 rooms + kitchen", "3 कमरे + रसोई", "3 کمرے + باورچی خانہ"], ["Bathroom", "बाथरूम", "باتھ روم"], ["Covered veranda", "ढका बरामदा", "ڈھکا برآمدہ"], ["Municipal water", "नगर पालिका का पानी", "میونسپل پانی"], ["Small courtyard", "छोटा आँगन", "چھوٹا صحن"]],
    rows: [["floor", ["Ground floor, pucca house", "भूतल, पक्का मकान", "گراؤنڈ فلور، پکا مکان"]], ["layout", ["3 rooms, kitchen, bathroom and covered veranda", "3 कमरे, रसोई, बाथरूम और ढका बरामदा", "3 کمرے، باورچی خانہ، باتھ روم اور ڈھکا برآمدہ"]], ["water", ["Municipal water supply", "नगर पालिका की पानी सप्लाई", "میونسپل پانی کی سپلائی"]], ["outdoor", ["Small courtyard (aangan)", "छोटा आँगन", "چھوٹا صحن"]], ["best", ["Families who want a ready-to-live ground-floor home", "ऐसे परिवार जिन्हें रहने के लिए तैयार भूतल का मकान चाहिए", "ایسے خاندان جنہیں رہنے کے لیے تیار گراؤنڈ فلور مکان چاہیے"]]],
    near: [["Near Tiranga Chowk, Kusmi", "तिरंगा चौक के पास, कुसमी", "ترنگا چوک کے قریب، کسمی"]],
  },
  p4: {
    hl: [["30 x 90 ft rectangle", "30x90 फ़ीट आयताकार", "30x90 فٹ مستطیل"], ["Roads on two sides", "दो तरफ़ सड़क", "دو طرف سڑک"], ["Suits a duplex", "डुप्लेक्स के लिए उपयुक्त", "ڈپلیکس کے لیے موزوں"], ["Pillars fixed", "पिलर लगे हैं", "ستون لگے ہیں"]],
    rows: [["shape", ["Rectangular, 30 x 90 ft", "आयताकार, 30x90 फ़ीट", "مستطیل، 30x90 فٹ"]], ["roads", ["Roads on two sides", "दो तरफ़ सड़क", "دو طرف سڑک"]], ["build", ["Suits a duplex (two-floor) house", "डुप्लेक्स (दो मंज़िला) मकान के लिए उपयुक्त", "ڈپلیکس (دو منزلہ) مکان کے لیے موزوں"]], ["boundary", ["Boundary pillars are fixed", "सीमा के पिलर लगे हैं", "حد بندی کے ستون لگے ہیں"]], ["best", ["A house in a growing residential locality", "बढ़ते आवासीय मोहल्ले में घर बनाने के लिए", "بڑھتے ہوئے رہائشی محلے میں گھر بنانے کے لیے"]]],
    near: [],
  },
  p5: {
    hl: [["12 x 18 ft shop", "12x18 फ़ीट दुकान", "12x18 فٹ دکان"], ["Rolling shutter", "रोलिंग शटर", "رولنگ شٹر"], ["Ground floor", "भूतल", "گراؤنڈ فلور"], ["Heavy footfall", "भारी आवाजाही", "بھاری آمدورفت"]],
    rows: [["shopsize", ["12 x 18 ft (216 sq ft)", "12x18 फ़ीट (216 वर्ग फ़ुट)", "12x18 فٹ (216 مربع فٹ)"]], ["floor", ["Ground floor", "भूतल", "گراؤنڈ فلور"]], ["shutter", ["Rolling shutter fitted", "रोलिंग शटर लगा है", "رولنگ شٹر لگا ہے"]], ["footfall", ["Heavy footfall on the main bazar road", "मुख्य बाज़ार मार्ग पर भारी आवाजाही", "مین بازار روڈ پر بھاری آمدورفت"]], ["best", ["Retail business on a busy bazar road", "व्यस्त बाज़ार मार्ग पर खुदरा व्यापार के लिए", "مصروف بازار روڈ پر خوردہ کاروبار کے لیے"]]],
    near: [["On the main bazar road, Sour Bazar", "मुख्य बाज़ार मार्ग पर, सौर बाज़ार", "مین بازار روڈ پر، سور بازار"]],
  },
  p6: {
    hl: [["Active fishery", "चालू मत्स्य पालन", "چالو مچھلی پالن"], ["Average depth 6 ft", "औसत गहराई 6 फ़ीट", "اوسط گہرائی 6 فٹ"], ["Inlet + outlet channels", "पानी आने-निकलने की नालियाँ", "پانی آنے جانے کی نالیاں"], ["Strong bund", "मज़बूत बांध", "مضبوط بند"]],
    rows: [["status", ["Active fishery", "चालू मत्स्य पालन", "چالو مچھلی پالن"]], ["depth", ["Average depth about 6 ft, deep water", "औसत गहराई लगभग 6 फ़ीट, गहरा पानी", "اوسط گہرائی تقریباً 6 فٹ، گہرا پانی"]], ["channels", ["Inlet and outlet channels are in place", "पानी आने और निकलने की नालियाँ बनी हैं", "پانی آنے اور نکلنے کی نالیاں موجود ہیں"]], ["bund", ["Strong bund around the pond", "तालाब के चारों ओर मज़बूत बांध", "تالاب کے گرد مضبوط بند"]], ["best", ["Fish farming", "मछली पालन के लिए", "مچھلی پالن کے لیے"]]],
    near: [],
  },
  p7: {
    hl: [["Mango orchard", "आम का बाग़ान", "آم کا باغ"], ["90 fruit-bearing trees", "90 फलदार पेड़", "90 پھل دار درخت"], ["Drip irrigation line", "ड्रिप सिंचाई लाइन", "ڈرپ آبپاشی لائن"], ["Storage shed", "भंडारण शेड", "اسٹوریج شیڈ"]],
    rows: [["trees", ["About 90 fruit-bearing mango trees, mixed mature varieties", "लगभग 90 फलदार आम के पेड़, मिश्रित परिपक्व किस्में", "تقریباً 90 پھل دار آم کے درخت، ملی جلی پختہ اقسام"]], ["irrigation", ["Drip line installed", "ड्रिप लाइन लगी है", "ڈرپ لائن لگی ہے"]], ["storage", ["Storage shed on the plot", "प्लॉट पर भंडारण शेड", "پلاٹ پر اسٹوریج شیڈ"]], ["truck", ["Truck access in season", "मौसम में ट्रक की पहुँच", "موسم میں ٹرک کی رسائی"]], ["best", ["Fruit growers and long-term agri-investors", "फल उत्पादकों और लंबे समय के कृषि निवेशकों के लिए", "پھل اگانے والوں اور طویل مدتی زرعی سرمایہ کاروں کے لیے"]]],
    near: [],
  },
  p8: {
    hl: [["2 bedrooms, 980 sq ft", "2 बेडरूम, 980 वर्ग फ़ुट", "2 بیڈ روم، 980 مربع فٹ"], ["Second floor", "दूसरी मंज़िल", "دوسری منزل"], ["2 bathrooms", "2 बाथरूम", "2 باتھ روم"], ["Road-side balcony", "सड़क की ओर बालकनी", "سڑک کی طرف بالکنی"], ["Covered parking", "ढकी पार्किंग", "ڈھکی پارکنگ"]],
    rows: [["layout", ["2 bedrooms and 2 bathrooms", "2 बेडरूम और 2 बाथरूम", "2 بیڈ روم اور 2 باتھ روم"]], ["floor", ["Second floor; no lift", "दूसरी मंज़िल; लिफ्ट नहीं", "دوسری منزل؛ لفٹ نہیں"]], ["balcony", ["Balcony on the road side", "सड़क की ओर बालकनी", "سڑک کی طرف بالکنی"]], ["parking", ["Covered parking", "ढकी पार्किंग", "ڈھکی پارکنگ"]], ["best", ["Small families", "छोटे परिवारों के लिए", "چھوٹے خاندانوں کے لیے"]]],
    near: [["Sonbarsa Bazar", "सोनबरसा बाज़ार", "سونبرسا بازار"]],
  },
  p9: {
    hl: [["4,800 sq ft godown", "4,800 वर्ग फ़ुट गोदाम", "4,800 مربع فٹ گودام"], ["RCC floor", "RCC फ़र्श", "RCC فرش"], ["Three-phase power", "थ्री-फ़ेज़ बिजली", "تھری فیز بجلی"], ["Wide truck gate", "चौड़ा ट्रक गेट", "چوڑا ٹرک گیٹ"]],
    rows: [["build", ["Tin-shed godown with RCC floor", "RCC फ़र्श वाला टीन-शेड गोदाम", "RCC فرش والا ٹین شیڈ گودام"]], ["power", ["Three-phase electricity", "थ्री-फ़ेज़ बिजली", "تھری فیز بجلی"]], ["truck", ["Wide gate for truck loading", "ट्रक लोडिंग के लिए चौड़ा गेट", "ٹرک لوڈنگ کے لیے چوڑا گیٹ"]], ["best", ["Storage, distribution and wholesale stock", "भंडारण, वितरण और थोक माल के लिए", "ذخیرہ، ترسیل اور تھوک مال کے لیے"]]],
    near: [["Nauhatta Chowk", "नौहट्टा चौक", "نوہٹہ چوک"]],
  },
  p10: {
    hl: [["720 sq ft office", "720 वर्ग फ़ुट ऑफ़िस", "720 مربع فٹ آفس"], ["Glass front", "काँच का फ्रंट", "شیشے کا فرنٹ"], ["Reception + 2 cabins", "रिसेप्शन + 2 केबिन", "ریسیپشن + 2 کیبن"], ["Pantry + washroom", "पैंट्री + वॉशरूम", "پینٹری + واش روم"]],
    rows: [["layout", ["Reception, two cabins, pantry and washroom", "रिसेप्शन, दो केबिन, पैंट्री और वॉशरूम", "ریسیپشن، دو کیبن، پینٹری اور واش روم"]], ["front", ["Glass-front office space", "काँच के फ्रंट वाला ऑफ़िस स्पेस", "شیشے کے فرنٹ والا آفس اسپیس"]], ["best", ["Clinic or consultancy", "क्लिनिक या कंसल्टेंसी के लिए", "کلینک یا کنسلٹنسی کے لیے"]]],
    near: [],
  },
  p11: {
    hl: [["12 rooms", "12 कमरे", "12 کمرے"], ["Common kitchen + dining", "साझा रसोई + भोजन कक्ष", "مشترکہ باورچی خانہ + ڈائننگ"], ["4 washrooms", "4 वॉशरूम", "4 واش روم"], ["Running tenant income", "चालू किरायेदार आय", "جاری کرایہ دار آمدنی"], ["Near college road", "कॉलेज रोड के पास", "کالج روڈ کے قریب"]],
    rows: [["rooms", ["12 rooms in a student hostel building", "छात्र हॉस्टल इमारत में 12 कमरे", "طلبہ ہوسٹل عمارت میں 12 کمرے"]], ["facilities", ["Common kitchen and dining room", "साझा रसोई और भोजन कक्ष", "مشترکہ باورچی خانہ اور ڈائننگ"]], ["baths", ["Four washrooms", "चार वॉशरूम", "چار واش روم"]], ["income", ["Tenant income is running; figures are shared after a meeting", "किरायेदार आय चालू है; आँकड़े मीटिंग के बाद साझा होंगे", "کرایہ دار آمدنی جاری ہے؛ اعداد و شمار میٹنگ کے بعد بتائے جائیں گے"]], ["best", ["Investors who want a running hostel", "चालू हॉस्टल चाहने वाले निवेशकों के लिए", "چالو ہوسٹل چاہنے والے سرمایہ کاروں کے لیے"]]],
    near: [["Near the college road", "कॉलेज रोड के पास", "کالج روڈ کے قریب"]],
  },
  p12: {
    hl: [["2-room house", "2 कमरों का मकान", "2 کمروں کا مکان"], ["Kitchen + bathroom", "रसोई + बाथरूम", "باورچی خانہ + باتھ روم"], ["Separate entrance", "अलग प्रवेश", "الگ داخلہ"], ["1-year agreement", "एक साल का एग्रीमेंट", "ایک سال کا معاہدہ"], ["Family preferred", "परिवार को प्राथमिकता", "خاندان کو ترجیح"]],
    rows: [["layout", ["Two rooms, kitchen and bathroom", "दो कमरे, रसोई और बाथरूम", "دو کمرے، باورچی خانہ اور باتھ روم"]], ["entrance", ["Separate entrance", "अलग प्रवेश", "الگ داخلہ"]], ["terms", ["One-year agreement; family preferred", "एक साल का एग्रीमेंट; परिवार को प्राथमिकता", "ایک سال کا معاہدہ؛ خاندان کو ترجیح"]]],
    near: [["Near the bus stand, Simri", "बस स्टैंड के पास, सिमरी", "بس اسٹینڈ کے قریب، سمری"]],
  },
};

const UI3 = {
  price: ["Price", "कीमत", "قیمت"], rent: ["Monthly rent", "मासिक किराया", "ماہانہ کرایہ"], area: ["Area", "क्षेत्रफल", "رقبہ"],
  psf: ["Price per sq ft", "प्रति वर्ग फ़ुट कीमत", "فی مربع فٹ قیمت"], pk: ["Price per Katha", "प्रति कट्ठा कीमत", "فی کٹھا قیمت"],
  loc: ["Location", "स्थान", "مقام"], cat: ["Category", "श्रेणी", "زمرہ"], kind: ["Listing type", "लिस्टिंग का प्रकार", "لسٹنگ کی قسم"],
  ver: ["Verification", "सत्यापन", "تصدیق"], com: ["Our commission", "हमारा कमीशन", "ہمارا کمیشن"], own: ["Owner details", "मालिक का विवरण", "مالک کی تفصیل"],
  sale: ["For sale", "बिक्री के लिए", "فروخت کے لیے"], forRent: ["For rent", "किराये के लिए", "کرایہ کے لیے"],
  vyes: ["Admin-verified ✓", "एडमिन द्वारा सत्यापित ✓", "ایڈمن سے تصدیق شدہ ✓"], vno: ["Verification pending", "सत्यापन बाकी है", "تصدیق باقی ہے"],
  ownv: ["Name, papers and exact pin are shared only after a meeting", "नाम, काग़ज़ और सटीक पिन मीटिंग के बाद ही साझा होते हैं", "نام، کاغذات اور درست پن میٹنگ کے بعد ہی بتائے جاتے ہیں"],
};

const DOCS3 = {
  land: [["Registered deed (registry) in the seller's name", "विक्रेता के नाम रजिस्टर्ड डीड (रजिस्ट्री)", "فروخت کنندہ کے نام رجسٹرڈ ڈیڈ (رجسٹری)"], ["Jamabandi / khata-khesra copy from the Bihar land-records portal", "बिहार भूमि पोर्टल से जमाबंदी / खाता-खेसरा की प्रति", "بہار زمین پورٹل سے جمع بندی / کھاتہ-کھسرا کی کاپی"], ["Latest rent receipt (lagan)", "ताज़ा लगान रसीद", "تازہ لگان کی رسید"], ["Mutation (dakhil-kharij) proof", "दाख़िल-ख़ारिज का प्रमाण", "داخل خارج کا ثبوت"], ["Land Possession Certificate (LPC) where needed", "ज़रूरत हो तो भूमि कब्ज़ा प्रमाणपत्र (LPC)", "ضرورت ہو تو لینڈ پوزیشن سرٹیفکیٹ (LPC)"]],
  residential: [["Registered deed (registry) in the seller's name", "विक्रेता के नाम रजिस्टर्ड डीड (रजिस्ट्री)", "فروخت کنندہ کے نام رجسٹرڈ ڈیڈ (رجسٹری)"], ["Mutation (dakhil-kharij) proof", "दाख़िल-ख़ारिज का प्रमाण", "داخل خارج کا ثبوت"], ["Latest holding-tax receipt", "ताज़ा होल्डिंग टैक्स रसीद", "تازہ ہولڈنگ ٹیکس کی رسید"], ["Electricity bill in the owner's name", "मालिक के नाम बिजली बिल", "مالک کے نام بجلی کا بل"], ["Approved map if the building is multi-storey", "बहुमंज़िला हो तो पास किया हुआ नक्शा", "کثیر منزلہ ہو تو منظور شدہ نقشہ"]],
  commercial: [["Registered deed (registry) in the seller's name", "विक्रेता के नाम रजिस्टर्ड डीड (रजिस्ट्री)", "فروخت کنندہ کے نام رجسٹرڈ ڈیڈ (رجسٹری)"], ["Mutation (dakhil-kharij) proof", "दाख़िल-ख़ारिज का प्रमाण", "داخل خارج کا ثبوت"], ["Latest holding-tax receipt", "ताज़ा होल्डिंग टैक्स रसीद", "تازہ ہولڈنگ ٹیکس کی رسید"], ["Commercial electricity connection papers", "कमर्शियल बिजली कनेक्शन के काग़ज़", "کمرشل بجلی کنکشن کے کاغذات"], ["Any NOC needed for your kind of business", "आपके व्यापार के लिए ज़रूरी NOC (यदि हो)", "آپ کے کاروبار کے لیے ضروری NOC (اگر ہو)"]],
  rent: [["Written rent agreement (one year)", "लिखित किराया एग्रीमेंट (एक साल)", "تحریری کرایہ نامہ (ایک سال)"], ["ID proof of every adult tenant", "हर वयस्क किरायेदार का पहचान पत्र", "ہر بالغ کرایہ دار کا شناختی ثبوت"], ["Owner's ownership paper (to confirm who rents out)", "मालिकाना काग़ज़ (किराये पर देने वाले की पुष्टि के लिए)", "ملکیت کا کاغذ (کرایہ پر دینے والے کی تصدیق کے لیے)"]],
};

function propSpecs(p, lang, st) {
  const li = LANG_IDX[lang] ?? 0;
  const g = (a) => (Array.isArray(a) ? (a[li] ?? a[0]) : a);
  const S = st || {};
  const f = PROP_FACTS[p.id] || null;
  const rent = p.listingType === "rent";
  const isLand = UNITS.includes(p.unit);
  const sq = p.area && isLand ? toSqft(p.area, p.unit, S.sqftPerKatha) : null;
  const pps = sq && sq > 0 && !rent ? p.price / sq : null;
  const ppk = isLand && !rent ? pricePerKatha(p.price, p.area, p.unit, S.sqftPerKatha) : null;
  const areaTxt = p.area ? fmtNum(p.area, 2) + " " + p.unit + (sq && p.unit !== "Sq ft" ? " ≈ " + fmtNum(sq, 0) + " sq ft" : "") : "";
  const top = [[g(rent ? UI3.rent : UI3.price), fmtINR(p.price) + (rent ? "/mo" : "")]];
  if (areaTxt) top.push([g(UI3.area), areaTxt]);
  if (pps) top.push([g(UI3.psf), "₹" + fmtNum(pps, 0)]);
  if (ppk) top.push([g(UI3.pk), fmtINR(Math.round(ppk))]);
  const descTxt = pick(p.desc || PROP_DESC[p.id] || [""], lang);
  const facts = f ? f.rows.map(([k, v]) => [g(FL[k] || [k]), g(v)]) : (descTxt ? [[g(["Details", "विवरण", "تفصیل"]), descTxt]] : []);
  const com = Number(S.commission) > 0 ? Number(S.commission) : 0;
  const bottom = [[g(UI3.loc), [p.locality, p.block, p.district || "Saharsa", "Bihar"].filter(Boolean).join(", ")], [g(UI3.cat), catName(p.category, lang)], [g(UI3.kind), g(rent ? UI3.forRent : UI3.sale)], [g(UI3.ver), g(p.verified ? UI3.vyes : UI3.vno)]];
  if (com && !rent) bottom.push([g(UI3.com), L3(lang, com + "% of the deal, explained before any introduction", "सौदे का " + com + "%, परिचय से पहले समझा दिया जाता है", "سودے کا " + com + "%، تعارف سے پہلے سمجھا دیا جاتا ہے")]);
  bottom.push([g(UI3.own), g(UI3.ownv)]);
  const hl = f ? f.hl.map(g) : [catName(p.category, lang), p.block].concat(areaTxt ? [areaTxt.split(" ≈")[0]] : []).concat(p.verified ? [g(UI3.vyes)] : []);
  const quick = [];
  if (areaTxt) quick.push([g(UI3.area), areaTxt.split(" ≈")[0]]);
  if (pps) quick.push([g(UI3.psf), "₹" + fmtNum(pps, 0)]);
  else if (ppk) quick.push([g(UI3.pk), fmtINR(Math.round(ppk))]);
  else if (rent) quick.push([g(UI3.kind), g(UI3.forRent)]);
  const dk = rent ? "rent" : groupOf(p.category) || "land";
  return { hl, rows: top.concat(facts, bottom), near: (f ? f.near : []).map(g), docs: (DOCS3[dk] || DOCS3.land).map(g), desc: pick(p.desc || PROP_DESC[p.id] || [""], lang), quick };
}


// ---------- MORE PAGES ----------
const FAQS = [
  ["Will you publish my property online?", "No. Everything stays in a private register and is shared only with matched, verified parties after a meeting."],
  ["Which areas do you serve?", "Saharsa district only: the 10 blocks plus Saharsa Town."],
  ["What is the commission?", "It is told in writing before negotiation. The first meeting is free and there is no verification charge."],
  ["How do you verify documents?", "Khatiyan, mutation, rent receipt and sale deed are reviewed with a lawyer. We never keep originals."],
  ["Can I book with missing documents?", "Yes. Tick \"I will bring some documents later\" when booking."],
  ["Do I pay to see a property?", "Never. Call us if anyone asks for money in our name."],
];

const PAGE_TITLES = { "buy-request": "Share Your Buying Requirement", buy: "Buy Property in Saharsa", sell: "Sell Property Privately", rent: "Rent a Property in Saharsa", property: "Property Details", categories: "Property Categories", "how-it-works": "How It Works", safety: "How We Verify & Keep You Safe", track: "Track My Request", tools: "Land Unit Converter & EMI", saved: "Saved Properties", "success-stories": "Success Stories", about: "About", contact: "Contact", faq: "FAQ", legal: "Legal", login: "Login", dashboard: "Dashboard", admin: "Admin" };

export { DOCS3, FAQS, FL, L3, PAGE_TITLES, PROP_DESC, PROP_FACTS, UI3, propSpecs };
