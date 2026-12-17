"use client";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getDb } from "@/lib/app/store";
import { loadFonts } from "@/lib/app/head";
import { LANG_IDX, catName } from "@/lib/app/constants";
import { useLang } from "@/components/core/lang";
import { Err, Field } from "@/components/forms/Meeting";
import { Icon } from "@/components/core/media";
import { LANG_NOW, tr } from "@/lib/i18n";
import { Section } from "@/components/pages/MorePages2";
import { SectionHead } from "@/components/home/HomeSections";
import { A } from "@/components/core/A";


// ---------- LOCATION: District → Block/Anchal → Panchayat/Halka → Village/Mauja ----------
// Districts and Block/Anchal names are the verified list supplied by the owner.
// Panchayat/Halka and Village/Mauja lists are NOT bundled: no dummy data. Load the official lists in
// Admin → Locations (CSV: District, Block, Panchayat, Village). Until then the visitor types those two names.
const LOCATION_RAW = {
  Saharsa: ["Kahara", "Sattar Kataiya", "Nauhatta", "Mahishi", "Sonbarsa", "Sour Bazar", "Patarghat", "Simri Bakhtiyarpur", "Salkhua", "Banma Itahari"],
  Khagaria: ["Alauli", "Khagaria", "Chautham", "Mansi", "Gogri", "Beldaur", "Parbatta"],
  Madhepura: ["Madhepura", "Singheshwar", "Murliganj", "Gamhariya", "Ghailar", "Kumarkhand", "Shankarpur", "Chausa", "Puraini", "Gwalpara", "Bihariganj", "Udakishunganj", "Alamnagar"],
  Samastipur: ["Samastipur", "Tajpur", "Morwa", "Khanpur", "Sarairanjan", "Pusa", "Warisnagar", "Kalyanpur", "Rosera", "Hasanpur", "Bithan", "Shivajinagar", "Singhia", "Bibhutipur", "Dalsinghsarai", "Ujiyarpur", "Vidyapatinagar", "Patori", "Mohanpur", "Mohiuddin Nagar"],
  Patna: ["Athmalgola", "Bakhtiyarpur", "Barh", "Belchhi", "Bihta", "Bikram", "Daniyawan", "Dhanarua", "Dinapur", "Dulhin Bazar", "Fatuha", "Ghoswari", "Khusrupur", "Maner", "Masaurhi", "Mokama", "Naubatpur", "Paliganj", "Pandarak", "Patna Sadar", "Phulwari", "Punpun", "Sampatchak"],
  Muzaffarpur: ["Aurai", "Bandra", "Bochahan", "Gaighat", "Kanti", "Katra", "Kurhani", "Marwan", "Minapur", "Motipur", "Muraul", "Mushahari", "Paroo", "Sahebganj", "Sakra", "Saraiya"],
  Araria: ["Araria", "Bhargama", "Forbesganj", "Jokihat", "Kursakatta", "Narpatganj", "Palasi", "Raniganj", "Sikti"],
  Arwal: ["Arwal", "Kaler", "Karpi", "Kurtha", "Sonbhadra Banshi Suryapur"],
  Aurangabad: ["Aurangabad", "Barun", "Daudnagar", "Deo", "Goh", "Haspura", "Kutumba", "Madanpur", "Nabinagar", "Obra", "Rafiganj"],
  Banka: ["Amarpur", "Banka", "Barahat", "Belhar", "Bounsi", "Chandan", "Dhoraiya", "Fullidumar", "Katoria", "Rajoun", "Shambhuganj"],
  Begusarai: ["Bachhwara", "Bakhri", "Balia", "Barauni", "Begusarai", "Bhagwanpur", "Birpur", "Cheria Bariyarpur", "Chhaurahi", "Dandari", "Garhpura", "Khodawandpur", "Mansurchak", "Matihani", "Nawkothi", "Sahebpur Kamal", "Samho Akha Kurha", "Teghra"],
  Bhagalpur: ["Bihpur", "Gopalpur", "Ismailpur", "Jagdishpur", "Kahalgaon", "Kharik", "Narayanpur", "Nathnagar", "Naugachhia", "Pirpainti", "Rangra Chowk", "Sabour", "Sanhaula", "Shahkund", "Sonhaula", "Sultanganj"],
  Bhojpur: ["Agiaon", "Arrah", "Barhara", "Bihiya", "Charpokhari", "Garhani", "Jagdishpur", "Koilwar", "Piro", "Sahar", "Sandesh", "Shahpur", "Tarari", "Udwantnagar"],
  Buxar: ["Brahmpur", "Buxar", "Chakki", "Chaugain", "Chausa", "Dumraon", "Itarhi", "Kesath", "Nawanagar", "Rajpur", "Simri"],
  Darbhanga: ["Alinagar", "Bahadurpur", "Baheri", "Benipur", "Biraul", "Darbhanga", "Ghanshyampur", "Gora Bauram", "Hanuman Nagar", "Hayaghat", "Jale", "Keotiranway", "Kiratpur", "Kusheshwar Asthan", "Kusheshwar Asthan Purvi", "Manigachhi", "Singhwara", "Tardih"],
  "East Champaran": ["Adapur", "Areraj", "Banjaria", "Bankatwa", "Chakia", "Chiraia", "Dhaka", "Ghorasahan", "Harsidhi", "Kalyanpur", "Kesaria", "Kotwa", "Madhuban", "Mehsi", "Motihari", "Paharpur", "Pakridayal", "Patahi", "Phenhara", "Pipra", "Piprakothi", "Ramgarhwa", "Raxaul", "Sangrampur", "Sugauli", "Tetaria", "Turkaulia"],
  Gaya: ["Amas", "Atri", "Bankebazar", "Barachatti", "Belaganj", "Bodh Gaya", "Dobhi", "Dumariya", "Fatehpur", "Gaya Town", "Guraru", "Gurua", "Imamganj", "Khizarsarai", "Konch", "Manpur", "Mohanpur", "Neemchak Bathani", "Paraiya", "Sherghati", "Tankuppa", "Tekari", "Wazirganj"],
  Gopalganj: ["Baikunthpur", "Barauli", "Bhorey", "Bijaipur", "Gopalganj", "Hathua", "Kataiya", "Kuchaikote", "Manjha", "Panchdewari", "Phulwaria", "Sidhwaliya", "Thawe", "Uchkagaon"],
  Jamui: ["Barhat", "Chakai", "Gidhaur", "Islamnagar Aliganj", "Jamui", "Jhajha", "Khaira", "Laxmipur", "Sikandra", "Sono"],
  Jehanabad: ["Ghosi", "Hulasganj", "Jehanabad", "Kako", "Makhdumpur", "Modanganj", "Ratni Faridpur"],
  Kaimur: ["Adhaura", "Bhabua", "Bhagwanpur", "Chainpur", "Chand", "Durgawati", "Kudra", "Mohania", "Nuaon", "Ramgarh", "Rampur"],
  Katihar: ["Amdabad", "Azamnagar", "Balrampur", "Barari", "Barsoi", "Dandkhora", "Falka", "Hasanganj", "Kadwa", "Katihar", "Korha", "Kursela", "Manihari", "Mansahi", "Pranpur", "Sameli"],
  Kishanganj: ["Bahadurganj", "Dighalbank", "Kishanganj", "Kochadhaman", "Pothia", "Terhagachh", "Thakurganj"],
  Lakhisarai: ["Barahiya", "Chanan", "Halsi", "Lakhisarai", "Pipariya", "Ramgarh Chowk", "Surajgarha"],
  Madhubani: ["Andhratharhi", "Babubarhi", "Basopatti", "Benipatti", "Bisfi", "Ghoghardiha", "Harlakhi", "Jainagar", "Jhanjharpur", "Kaluahi", "Khajauli", "Ladania", "Lakhnaur", "Laukaha", "Madhepur", "Madhubani", "Madhwapur", "Pandaul", "Phulparas", "Rahika", "Rajnagar"],
  Munger: ["Asarganj", "Bariarpur", "Dharhara", "Haveli Kharagpur", "Jamalpur", "Munger Sadar", "Sangrampur", "Tarapur", "Tetia Bamber"],
  Nalanda: ["Asthawan", "Ben", "Bihar Sharif", "Bind", "Chandi", "Ekangarsarai", "Giriyak", "Harnaut", "Hilsa", "Islampur", "Karai Parsurai", "Katrisarai", "Nagarnausa", "Noorsarai", "Parwalpur", "Rahui", "Rajgir", "Sarmera", "Silao", "Tharthari"],
  Nawada: ["Akbarpur", "Gobindpur", "Hisua", "Kashichak", "Kauakol", "Meskaur", "Nardiganj", "Narhat", "Nawada", "Pakribarawan", "Rajauli", "Roh", "Sirdala", "Warisaliganj"],
  Purnia: ["Amour", "Baisa", "Baisi", "Banmankhi", "Barhara Kothi", "Bhawanipur", "Dagarua", "Dhamdaha", "Jalalgarh", "Kasba", "Krityanand Nagar", "Purnia East", "Rupauli", "Srinagar"],
  Rohtas: ["Akorhi Gola", "Bikramganj", "Chenari", "Dawath", "Dehri", "Dinara", "Karakat", "Kargahar", "Kochas", "Nasriganj", "Nauhatta", "Nokha", "Rajpur", "Rohtas", "Sanjhauli", "Sasaram", "Shivsagar", "Surajpura", "Tilouthu"],
  Saran: ["Amnour", "Baniapur", "Chapra", "Dariapur", "Dighwara", "Ekma", "Garkha", "Isuapur", "Jalalpur", "Lahladpur", "Maker", "Manjhi", "Marhaura", "Mashrakh", "Nagra", "Panapur", "Parsa", "Rivilganj", "Sonepur", "Taraiya"],
  Sheikhpura: ["Ariari", "Barbigha", "Chewara", "Ghat Kusumbha", "Sheikhpura", "Shekhopur Sarai"],
  Sheohar: ["Dumri Katsari", "Piprarhi", "Purnahiya", "Sheohar", "Tariyani"],
  Sitamarhi: ["Bairgania", "Bajpatti", "Bathnaha", "Belsand", "Bokhra", "Choraut", "Dumra", "Majorganj", "Nanpur", "Parihar", "Parsauni", "Pupri", "Riga", "Runnisaidpur", "Sonbarsa", "Suppi", "Sursand"],
  Siwan: ["Andar", "Barharia", "Basantpur", "Bhagwanpur Hat", "Daraundha", "Darauli", "Goriakothi", "Guthani", "Hasanpura", "Hussainganj", "Lakri Nabiganj", "Maharajganj", "Mairwa", "Nautan", "Pachrukhi", "Raghunathpur", "Siswan", "Siwan", "Ziradei"],
  Supaul: ["Basantpur", "Chhatapur", "Kishanpur", "Marauna", "Nirmali", "Pipra", "Pratapganj", "Raghopur", "Saraigarh Bhaptiyahi", "Supaul", "Triveniganj"],
  Vaishali: ["Bhagwanpur", "Bidupur", "Chehrakala", "Desri", "Goraul", "Hajipur", "Jandaha", "Lalganj", "Mahnar", "Mahua", "Patedhi Belsar", "Patepur", "Raghopur", "Raja Pakar", "Sahdei Buzurg", "Vaishali"],
  "West Champaran": ["Bagaha I", "Bagaha II", "Bairia", "Bettiah", "Chanpatia", "Gaunaha", "Lauriya", "Madhubani", "Mainatand", "Majhaulia", "Narkatiaganj", "Nautan", "Piprasi", "Ramnagar", "Sikta", "Thakrahan", "Yogapatti"],
};

// Every Bihar district and its blocks, A to Z (sorted once here, so the pickers always show alphabetical lists).
const LOCATION_DATA = (() => { const o = {}; Object.keys(LOCATION_RAW).sort((a, b) => a.localeCompare(b)).forEach((d) => { o[d] = Array.from(new Set(LOCATION_RAW[d])).sort((a, b) => a.localeCompare(b)); }); return o; })();

const getLocations = () => getDb().locations || {};

// ---------- FORM LAYOUT (big colourful header, labelled steps, plain explanations) ----------
function warmFonts() {
  loadFonts("hi"); loadFonts("ur");
  try {
    if (!document.fonts || !document.fonts.load) return;
    document.fonts.load('16px "Noto Nastaliq Urdu"', "اردو");
    document.fonts.load('16px "Noto Sans Devanagari"', "हिन्दी");
  } catch (e) { /* fonts load on demand anyway */ }
}

function scrollToError() {
  const el = document.querySelector(".formcard .err");
  if (el && el.scrollIntoView) el.scrollIntoView({ block: "center", behavior: "smooth" });
}

const CONTACT_T = ["How can we reach you?", "हम आपसे कैसे संपर्क करें?", "ہم آپ سے کیسے رابطہ کریں؟"];

const FORM_META = {
  sell: {
    pill: ["Sell Request", "बिक्री अनुरोध", "فروخت کی درخواست"],
    plain: ["Sell your property ", "अपनी प्रॉपर्टी ", "اپنی پراپرٹی "], hl: ["privately.", "निजी तौर पर बेचिए।", "نجی طور پر بیچیں۔"],
    sub: ["One short page, about 2 minutes. Nothing is published. Only our verified team sees your details.", "एक ही छोटा पेज, लगभग 2 मिनट। कुछ भी सार्वजनिक नहीं होता। आपका विवरण सिर्फ़ हमारी सत्यापित टीम देखती है।", "ایک ہی مختصر صفحہ، تقریباً 2 منٹ۔ کچھ بھی عوامی نہیں ہوتا۔ آپ کی تفصیلات صرف ہماری تصدیق شدہ ٹیم دیکھتی ہے۔"],
    steps: [["Category", "श्रेणी", "زمرہ"], ["Location", "स्थान", "مقام"], ["Area", "क्षेत्रफल", "رقبہ"], ["Price", "कीमत", "قیمت"], ["Contact", "संपर्क", "رابطہ"]],
    titles: [["What are you selling?", "आप क्या बेच रहे हैं?", "آپ کیا بیچ رہے ہیں؟"], ["Where is the property?", "प्रॉपर्टी कहाँ है?", "پراپرٹی کہاں ہے؟"], ["How big is it?", "यह कितनी बड़ी है?", "یہ کتنی بڑی ہے؟"], ["What price do you expect?", "आप कितनी कीमत चाहते हैं?", "آپ کتنی قیمت چاہتے ہیں؟"], CONTACT_T],
    descs: [["Pick the type of property: Plot, Farmland, House, Shop and so on.", "प्रॉपर्टी का प्रकार चुनें: प्लॉट, कृषि भूमि, मकान, दुकान आदि।", "پراپرٹی کی قسم منتخب کریں: پلاٹ، زرعی زمین، مکان، دکان وغیرہ۔"], ["Choose District, then Block, then the Panchayat and Village. Example: Saharsa → Kahara.", "पहले ज़िला, फिर ब्लॉक, फिर पंचायत और गाँव चुनें। जैसे: सहरसा → कहारा।", "پہلے ضلع، پھر بلاک، پھر پنچایت اور گاؤں منتخب کریں۔ مثال: سہرسا ← کہارا۔"], ["Type the size and pick the unit. Example: 6 Katha, 4 Acre or 980 Sq ft.", "आकार लिखें और इकाई चुनें। जैसे: 6 कट्ठा, 4 एकड़ या 980 वर्ग फुट।", "رقبہ لکھیں اور اکائی منتخب کریں۔ مثال: 6 کٹھا، 4 ایکڑ یا 980 مربع فٹ۔"], ["Your expected price in rupees. Our commission is told in writing before any talk.", "रुपये में आपकी अपेक्षित कीमत। बातचीत से पहले हमारा कमीशन लिखित में बताया जाता है।", "روپے میں آپ کی متوقع قیمت۔ بات چیت سے پہلے ہمارا کمیشن تحریری بتایا جاتا ہے۔"], ["We call only on this number to fix a free meeting at our office.", "हम इसी नंबर पर कॉल करके हमारे कार्यालय में मुफ़्त मीटिंग तय करेंगे।", "ہم اسی نمبر پر کال کر کے اپنے دفتر میں مفت میٹنگ طے کریں گے۔"]],
  },
  buy: {
    pill: ["Buy Requirement", "खरीद की ज़रूरत", "خریداری کی ضرورت"],
    plain: ["Tell us what you ", "बताइए आपको क्या ", "بتائیے آپ کو کیا "], hl: ["need.", "चाहिए।", "چاہیے۔"],
    sub: ["Listed properties are only samples. Share your exact need and we find a match for you privately.", "दिखाई गई प्रॉपर्टी सिर्फ़ नमूने हैं। अपनी सही ज़रूरत बताइए, हम निजी तौर पर आपके लिए मेल ढूँढेंगे।", "دکھائی گئی پراپرٹیاں صرف نمونے ہیں۔ اپنی صحیح ضرورت بتائیے، ہم نجی طور پر آپ کے لیے موزوں پراپرٹی ڈھونڈیں گے۔"],
    steps: [["Need", "ज़रूरत", "ضرورت"], ["Location", "स्थान", "مقام"], ["Budget", "बजट", "بجٹ"], ["Timing", "समय", "وقت"], ["Contact", "संपर्क", "رابطہ"]],
    titles: [["What do you need?", "आपको क्या चाहिए?", "آپ کو کیا چاہیے؟"], ["Where do you want it?", "आपको कहाँ चाहिए?", "آپ کو کہاں چاہیے؟"], ["Budget and size", "बजट और आकार", "بجٹ اور رقبہ"], ["When will you buy?", "आप कब खरीदेंगे?", "آپ کب خریدیں گے؟"], CONTACT_T],
    descs: [["Choose the type of property and why you need it.", "प्रॉपर्टी का प्रकार और उसकी वजह चुनें।", "پراپرٹی کی قسم اور اس کی وجہ منتخب کریں۔"], ["Choose District and Block. Panchayat and Village are optional if you are flexible.", "ज़िला और ब्लॉक चुनें। लचीले हों तो पंचायत और गाँव वैकल्पिक हैं।", "ضلع اور بلاک منتخب کریں۔ لچک ہو تو پنچایت اور گاؤں اختیاری ہیں۔"], ["Tell us the most you can spend. Size is optional. Example: ₹30,00,000 for 3 to 6 Katha.", "बताइए आप ज़्यादा से ज़्यादा कितना खर्च कर सकते हैं। आकार वैकल्पिक है। जैसे: 3 से 6 कट्ठा के लिए ₹30,00,000।", "بتائیے آپ زیادہ سے زیادہ کتنا خرچ کر سکتے ہیں۔ رقبہ اختیاری ہے۔ مثال: 3 سے 6 کٹھا کے لیے ₹30,00,000۔"], ["Tell us how soon you want to buy and how you will pay.", "बताइए आप कितनी जल्दी खरीदना चाहते हैं और भुगतान कैसे करेंगे।", "بتائیے آپ کتنی جلدی خریدنا چاہتے ہیں اور ادائیگی کیسے کریں گے۔"], ["We call only on this number to share matching properties privately.", "हम इसी नंबर पर कॉल करके मेल खाती प्रॉपर्टी निजी तौर पर दिखाएँगे।", "ہم اسی نمبر پر کال کر کے موزوں پراپرٹی نجی طور پر دکھائیں گے۔"]],
  },
  rent: {
    pill: ["Rent Request", "किराया अनुरोध", "کرایہ درخواست"],
    plain: ["Give or take on rent, ", "किराये पर दें या लें, ", "کرائے پر دیں یا لیں، "], hl: ["privately.", "निजी तौर पर।", "نجی طور پر۔"],
    sub: ["Owners and tenants both use this form. One short page, about 2 minutes. Nothing is published.", "मालिक और किरायेदार दोनों यही फ़ॉर्म भरते हैं। एक ही छोटा पेज, लगभग 2 मिनट। कुछ भी सार्वजनिक नहीं होता।", "مالک اور کرایہ دار دونوں یہی فارم بھرتے ہیں۔ ایک ہی مختصر صفحہ، تقریباً 2 منٹ۔ کچھ بھی عوامی نہیں ہوتا۔"],
    steps: [["Who & what", "कौन और क्या", "کون اور کیا"], ["Location", "स्थान", "مقام"], ["Rent", "किराया", "کرایہ"], ["Extras", "अन्य", "دیگر"], ["Contact", "संपर्क", "رابطہ"]],
    titles: [["Give or take on rent?", "किराये पर देना है या लेना?", "کرائے پر دینا ہے یا لینا؟"], ["Which area?", "कौन सा इलाका?", "کون سا علاقہ؟"], ["How much rent?", "कितना किराया?", "کتنا کرایہ؟"], ["Photos, move-in and notes", "फ़ोटो, रहने का समय और बातें", "تصاویر، منتقلی کا وقت اور باتیں"], CONTACT_T],
    descs: [["Tell us if you give or take a property on rent, and which type: house, flat, room, shop, hostel, office or godown.", "बताइए आप किराये पर दे रहे हैं या ले रहे हैं, और कौन सी प्रॉपर्टी: मकान, फ्लैट, कमरा, दुकान, हॉस्टल, ऑफ़िस या गोदाम।", "بتائیے آپ کرائے پر دے رہے ہیں یا لے رہے ہیں، اور کون سی پراپرٹی: مکان، فلیٹ، کمرہ، دکان، ہاسٹل، دفتر یا گودام۔"], ["Choose District, then Block, then the Panchayat and Village. Example: Saharsa → Kahara.", "पहले ज़िला, फिर ब्लॉक, फिर पंचायत और गाँव चुनें। जैसे: सहरसा → कहारा।", "پہلے ضلع، پھر بلاک، پھر پنچایت اور گاؤں منتخب کریں۔ مثال: سہرسا ← کہارا۔"], ["Monthly rent in rupees. Owners write the rent they expect, tenants the most they can pay.", "रुपये में मासिक किराया। मालिक अपेक्षित किराया लिखें, किरायेदार ज़्यादा से ज़्यादा जितना दे सकें।", "روپے میں ماہانہ کرایہ۔ مالک متوقع کرایہ لکھیں، کرایہ دار زیادہ سے زیادہ جتنا دے سکیں۔"], ["Owners: add photos and a map link. Tenants: tell us when you want to move in.", "मालिक: फ़ोटो और मैप लिंक जोड़ें। किरायेदार: बताइए कब रहने आना है।", "مالک: تصاویر اور میپ لنک شامل کریں۔ کرایہ دار: بتائیے کب منتقل ہونا ہے۔"], ["We call only on this number to talk about your rent request and fix a free meeting.", "हम इसी नंबर पर कॉल करके आपके किराया अनुरोध पर बात करेंगे और मुफ़्त मीटिंग तय करेंगे।", "ہم اسی نمبر پر کال کر کے آپ کی کرایہ درخواست پر بات کریں گے اور مفت میٹنگ طے کریں گے۔"]],
  },
};

// Two-step wording for the Buy, Sell and Rent forms (round 9). Overrides the older six-step text above.
const TWO_STEPS = [["Your details", "आपकी जानकारी", "آپ کی تفصیل"]];
const TWO_DESC0 = ["Only your name and mobile number. We call you on this number.", "सिर्फ़ आपका नाम और मोबाइल नंबर। हम इसी नंबर पर कॉल करेंगे।", "صرف آپ کا نام اور موبائل نمبر۔ ہم اسی نمبر پر کال کریں گے۔"];
Object.assign(FORM_META.sell, {
  sub: ["One quick page, about 1 minute. Nothing is published. We ask the rest when we call you.", "एक ही आसान पेज, करीब 1 मिनट। कुछ भी सार्वजनिक नहीं होता। बाकी बातें हम कॉल पर पूछेंगे।", "ایک ہی آسان صفحہ، تقریباً 1 منٹ۔ کچھ بھی عام نہیں ہوتا۔ باقی باتیں ہم کال پر پوچھیں گے۔"],
  steps: TWO_STEPS.concat([["Property", "प्रॉपर्टी", "پراپرٹی"]]),
  titles: [TWO_STEPS[0], ["Your property", "आपकी प्रॉपर्टी", "آپ کی پراپرٹی"]],
  descs: [TWO_DESC0, ["Type, place, size and the price you expect. The rest we note in the office.", "प्रकार, जगह, आकार और अपेक्षित कीमत। बाकी बातें हम ऑफ़िस में लिख लेंगे।", "قسم، جگہ، رقبہ اور متوقع قیمت۔ باقی باتیں ہم دفتر میں لکھ لیں گے۔"]],
});
Object.assign(FORM_META.buy, {
  sub: ["One quick page, about 1 minute. Tell us what you need and we find a match privately.", "एक ही आसान पेज, करीब 1 मिनट। बताइए आपको क्या चाहिए, हम निजी तौर पर मेल खाती प्रॉपर्टी ढूँढेंगे।", "ایک ہی آسان صفحہ، تقریباً 1 منٹ۔ بتائیے آپ کو کیا چاہیے، ہم نجی طور پر موزوں پراپرٹی ڈھونڈیں گے۔"],
  steps: TWO_STEPS.concat([["Requirement", "ज़रूरत", "ضرورت"]]),
  titles: [TWO_STEPS[0], ["What you need", "आपकी ज़रूरत", "آپ کی ضرورت"]],
  descs: [TWO_DESC0, ["What you want, where, and your budget. The rest we discuss in the office.", "क्या चाहिए, कहाँ चाहिए और बजट। बाकी बातें ऑफ़िस में करेंगे।", "کیا چاہیے، کہاں چاہیے اور بجٹ۔ باقی باتیں دفتر میں کریں گے۔"]],
});
Object.assign(FORM_META.rent, {
  sub: ["Owners and tenants both use this form. One quick page, about 1 minute. Nothing is published.", "मकान मालिक और किरायेदार दोनों यही फ़ॉर्म भरते हैं। एक ही आसान पेज, करीब 1 मिनट। कुछ भी सार्वजनिक नहीं होता।", "مالک اور کرایہ دار دونوں یہی فارم بھرتے ہیں۔ ایک ہی آسان صفحہ، تقریباً 1 منٹ۔ کچھ بھی عام نہیں ہوتا۔"],
  steps: TWO_STEPS.concat([["Rent", "किराया", "کرایہ"]]),
  titles: [TWO_STEPS[0], ["Rent details", "किराये की जानकारी", "کرائے کی تفصیل"]],
  descs: [TWO_DESC0, ["Give or take, type of property, place and rent. The rest we note in the office.", "देना या लेना, प्रॉपर्टी का प्रकार, जगह और किराया। बाकी बातें ऑफ़िस में लिखेंगे।", "دینا یا لینا، پراپرٹی کی قسم، جگہ اور کرایہ۔ باقی باتیں دفتر میں لکھیں گے۔"]],
});

// ---------- CATEGORY-WISE DETAIL QUESTIONS (Sell: facts about the property · Buy: what the buyer prefers) ----------
const YN = ["Yes", "No"];

const FACING = ["East", "West", "North", "South", "North-East", "North-West", "South-East", "South-West"];

const fd = (k, en, hi, type, opts, o) => Object.assign({ k, l: [en, hi || en, en], type: type || "txt", opts: opts || null }, o || {});

const FIELDS = {};

[
  // land papers
  fd("landType", "Land type (as per records)", "ज़मीन का प्रकार (रिकॉर्ड के अनुसार)", "sel", ["Raiyati", "Gair Mazarua Aam", "Gair Mazarua Khas", "Bhoodan", "Not sure"], { req: true }),
  fd("khata", "Khata number", "खाता संख्या", "txt"),
  fd("khesra", "Khesra (plot) number", "खेसरा (प्लॉट) संख्या", "txt"),
  fd("mutation", "Mutation (Dakhil-Kharij) done?", "दाख़िल-ख़ारिज हो चुका है?", "sel", ["Yes", "No", "In process"]),
  fd("lagan", "Land rent (lagan) receipt up to date?", "लगान रसीद अपडेट है?", "sel", YN),
  fd("owners", "Number of owners", "मालिकों की संख्या", "sel", ["1", "2 to 3", "4 or more"]),
  fd("dispute", "Any court case or dispute?", "कोई कोर्ट केस या विवाद?", "sel", ["No", "Yes", "Not sure"]),
  fd("loan", "Any loan or mortgage on it?", "इस पर कोई लोन या गिरवी?", "sel", YN),
  fd("clearTitle", "Only clear-paper property?", "सिर्फ़ साफ़ कागज़ात वाली प्रॉपर्टी?", "sel", ["Yes, must be clear", "Not a problem"]),
  fd("docType", "Ownership paper", "मालिकाना कागज़", "sel", ["Registry in my name", "Power of attorney", "Agreement only", "Inherited, not yet transferred"]),
  fd("rera", "RERA registered?", "RERA पंजीकृत?", "sel", ["Yes", "No", "Not applicable"]),
  // land features
  fd("roadAccess", "Road access", "सड़क की सुविधा", "sel", ["Pucca road", "Kachha road", "Footpath only", "No direct road"]),
  fd("roadWidth", "Road width (feet)", "सड़क की चौड़ाई (फ़ीट)", "num"),
  fd("facing", "Facing", "मुख (दिशा)", "sel", FACING),
  fd("corner", "Corner plot?", "कॉर्नर प्लॉट?", "sel", YN),
  fd("boundary", "Boundary wall / fencing", "चारदीवारी / घेरा", "sel", ["Full", "Partial", "None"]),
  fd("elec", "Electricity connection", "बिजली कनेक्शन", "sel", ["Available", "Nearby", "Not available"]),
  fd("water", "Water source", "पानी का स्रोत", "sel", ["Borewell", "Municipal supply", "Well", "River / pond", "None"]),
  fd("conv", "Land-use converted (Bhumi Parivartan)?", "भूमि परिवर्तन हुआ है?", "sel", ["Yes", "No", "Not needed"]),
  fd("dim", "Plot size (front × depth, feet)", "प्लॉट का आकार (सामने × गहराई, फ़ीट)", "txt"),
  fd("plotUse", "Plot use", "प्लॉट का उपयोग", "sel", ["Residential", "Commercial", "Mixed", "Agricultural"]),
  fd("floodRisk", "Flood / waterlogging", "बाढ़ / जलजमाव", "sel", ["Never", "Sometimes", "Every year"]),
  fd("irrig", "Irrigation", "सिंचाई", "sel", ["Tubewell", "Canal", "River / pond", "Rain-fed only"]),
  fd("soil", "Soil type", "मिट्टी का प्रकार", "sel", ["Loam (dumat)", "Sandy (balua)", "Clay (chikni)", "Mixed"]),
  fd("crops", "Crops grown now", "अभी कौन सी फ़सल है", "txt"),
  fd("distRoad", "Distance from main road (km)", "मुख्य सड़क से दूरी (किमी)", "num"),
  fd("distTown", "Distance from town / market (km)", "शहर / बाज़ार से दूरी (किमी)", "num"),
  fd("frontage", "Road frontage (feet)", "सड़क की ओर चौड़ाई (फ़ीट)", "num"),
  fd("roadType", "Type of road", "सड़क का प्रकार", "sel", ["National highway", "State highway", "District road", "Village road", "Bypass / ring road"]),
  fd("potential", "Best use", "सबसे अच्छा उपयोग", "sel", ["Shops / showroom", "Petrol pump", "Godown", "Hotel / restaurant", "Housing", "Other"]),
  // orchard
  fd("treeType", "Main trees", "मुख्य पेड़", "sel", ["Mango", "Litchi", "Guava", "Banana", "Mixed / other"]),
  fd("treeCount", "Number of trees", "पेड़ों की संख्या", "num"),
  fd("treeAge", "Age of trees (years)", "पेड़ों की उम्र (वर्ष)", "num"),
  fd("fruiting", "Trees fruiting now?", "क्या अभी फल दे रहे हैं?", "sel", ["Yes", "Partly", "No"]),
  fd("caretaker", "House / watchman room on the land?", "ज़मीन पर मकान / चौकीदार का कमरा?", "sel", YN),
  // pond
  fd("depth", "Average water depth (feet)", "पानी की औसत गहराई (फ़ीट)", "num"),
  fd("waterPct", "Part of the land under water (%)", "ज़मीन का कितना हिस्सा पानी में (%)", "num"),
  fd("waterMonths", "Water stays", "पानी कब तक रहता है", "sel", ["All year", "8 to 10 months", "Seasonal only"]),
  fd("fishNow", "Fish / makhana farming running now?", "मछली / मखाना पालन अभी चल रहा है?", "sel", YN),
  fd("species", "Fish / makhana type (if any)", "मछली / मखाना की किस्म (यदि कोई)", "txt"),
  fd("lease", "Currently given on lease?", "अभी लीज़ पर दिया है?", "sel", YN),
  fd("pump", "Pump / motor and electricity?", "पंप / मोटर और बिजली?", "sel", YN),
  // house / flat / rental
  fd("listFor", "Selling or renting out?", "बेचना है या किराये पर देना?", "sel", ["For sale", "For rent", "Either"]),
  fd("bhk", "Bedrooms (BHK)", "कमरे (BHK)", "sel", ["1", "2", "3", "4", "5 or more"], { req: true }),
  fd("bath", "Bathrooms", "बाथरूम", "sel", ["1", "2", "3", "4 or more"]),
  fd("floors", "Number of floors", "मंज़िलों की संख्या", "sel", ["1", "2", "3", "4 or more"]),
  fd("builtUp", "Built-up area (sq ft)", "निर्मित क्षेत्रफल (वर्ग फ़ुट)", "num"),
  fd("age", "Age of building", "इमारत की उम्र", "sel", ["Under 1 year", "1 to 5 years", "5 to 10 years", "10 to 20 years", "Over 20 years"]),
  fd("constr", "Construction", "निर्माण", "sel", ["RCC", "Brick and tin / asbestos", "Kachha", "Under construction"]),
  fd("furn", "Furnishing", "फ़र्निशिंग", "sel", ["Unfurnished", "Semi-furnished", "Fully furnished"]),
  fd("park", "Parking", "पार्किंग", "sel", ["None", "Bike only", "Car", "Car and bike"]),
  fd("flatFloor", "Floor number", "मंज़िल संख्या", "num"),
  fd("totalFloors", "Total floors in the building", "इमारत में कुल मंज़िलें", "num"),
  fd("lift", "Lift available?", "लिफ़्ट है?", "sel", YN),
  fd("superArea", "Super built-up area (sq ft)", "सुपर बिल्ट-अप क्षेत्रफल (वर्ग फ़ुट)", "num"),
  fd("society", "Apartment / society name", "अपार्टमेंट / सोसाइटी का नाम", "txt"),
  fd("maint", "Maintenance (₹ per month)", "रखरखाव (₹ प्रति माह)", "num"),
  fd("balcony", "Balconies", "बालकनी", "sel", ["0", "1", "2", "3 or more"]),
  fd("rentType", "Rent out", "किराये पर क्या देना है", "sel", ["Full house", "Flat", "Rooms only", "Single room"], { req: true }),
  fd("deposit", "Security deposit (₹)", "सिक्योरिटी डिपॉज़िट (₹)", "num"),
  fd("tenant", "Preferred tenant", "किरायेदार कैसा चाहिए", "sel", ["Family only", "Bachelors", "Students", "Anyone"]),
  fd("stayers", "Who will stay?", "कौन रहेगा?", "sel", ["Family", "Bachelors", "Students", "Staff / workers"]),
  fd("availFrom", "Available from", "कब से उपलब्ध", "sel", ["Immediately", "Within 1 month", "After 1 month"]),
  fd("billIncl", "Electricity / water bill", "बिजली / पानी का बिल", "sel", ["Included in rent", "Paid separately"]),
  // hostel
  fd("hostelFor", "Hostel for", "हॉस्टल किसके लिए", "sel", ["Boys", "Girls", "Both"], { req: true }),
  fd("rooms", "Total rooms", "कुल कमरे", "num"),
  fd("beds", "Total beds", "कुल बेड", "num", null, { req: true }),
  fd("roomType", "Room type", "कमरे का प्रकार", "sel", ["Single", "Double sharing", "Triple sharing", "Dormitory"]),
  fd("rentBed", "Rent per bed (₹ per month)", "प्रति बेड किराया (₹ प्रति माह)", "num"),
  fd("mess", "Food / mess", "खाना / मेस", "sel", ["Included", "Not available", "Optional"]),
  fd("wifi", "Wi-Fi", "वाई-फ़ाई", "sel", YN),
  fd("cooling", "Cooling", "ठंडक", "sel", ["AC", "Cooler", "Fan only"]),
  fd("attBath", "Attached bathroom", "अटैच्ड बाथरूम", "sel", ["All rooms", "Some rooms", "None"]),
  fd("occupancy", "Current occupancy (%)", "अभी कितने बेड भरे हैं (%)", "num"),
  fd("nearInst", "Nearest college / coaching / hospital", "नज़दीकी कॉलेज / कोचिंग / अस्पताल", "txt"),
  fd("security", "Security", "सुरक्षा", "sel", ["CCTV and guard", "CCTV only", "Guard only", "None"]),
  fd("backup", "Power backup", "बिजली बैकअप", "sel", ["Inverter", "Generator", "None"]),
  fd("runSale", "What are you giving?", "आप क्या दे रहे हैं?", "sel", ["Running hostel with building", "Only the building"]),
  // shop / office
  fd("shopFront", "Shop front width (feet)", "दुकान की चौड़ाई (फ़ीट)", "num"),
  fd("shopDepth", "Shop depth (feet)", "दुकान की गहराई (फ़ीट)", "num"),
  fd("shopFloor", "Floor", "मंज़िल", "sel", ["Ground", "First", "Basement", "Other"]),
  fd("mainRoad", "On the main road / main market?", "मुख्य सड़क / मुख्य बाज़ार पर?", "sel", YN),
  fd("market", "Market / area name", "बाज़ार / इलाके का नाम", "txt"),
  fd("footfall", "Customer footfall", "ग्राहकों की आवाजाही", "sel", ["High", "Medium", "Low"]),
  fd("shutter", "Front", "सामने का हिस्सा", "sel", ["Rolling shutter", "Glass front", "Open front"]),
  fd("washroom", "Washroom inside?", "अंदर शौचालय?", "sel", YN),
  fd("meter", "Commercial electricity meter?", "कमर्शियल बिजली मीटर?", "sel", YN),
  fd("rented", "Currently rented out?", "अभी किराये पर है?", "sel", YN),
  fd("currentRent", "Current rent (₹ per month)", "अभी का किराया (₹ प्रति माह)", "num"),
  fd("officeFloor", "Floor", "मंज़िल", "sel", ["Ground", "First", "Second", "Third or above"]),
  fd("cabins", "Number of cabins", "केबिन की संख्या", "num"),
  fd("seats", "Seating capacity (workstations)", "बैठने की क्षमता (वर्कस्टेशन)", "num"),
  fd("conf", "Meeting / conference room?", "मीटिंग / कॉन्फ़्रेंस रूम?", "sel", YN),
  fd("ac", "AC installed?", "AC लगा है?", "sel", YN),
  fd("internet", "Internet / fibre available?", "इंटरनेट / फ़ाइबर उपलब्ध?", "sel", YN),
  // warehouse
  fd("coveredArea", "Covered (shed) area (sq ft)", "ढका हुआ (शेड) क्षेत्रफल (वर्ग फ़ुट)", "num", null, { req: true }),
  fd("openYard", "Open yard area (sq ft)", "खुला आँगन क्षेत्रफल (वर्ग फ़ुट)", "num"),
  fd("height", "Clear height (feet)", "ऊँचाई (फ़ीट)", "num"),
  fd("truck", "Vehicle access", "गाड़ी की पहुँच", "sel", ["Large truck", "Tempo / pickup", "Small vehicles only"]),
  fd("floorType", "Floor", "फ़र्श", "sel", ["Concrete", "Brick", "Kachha"]),
  fd("power3", "3-phase power?", "3-फ़ेज़ बिजली?", "sel", YN),
  fd("loading", "Loading ramp / platform?", "लोडिंग रैंप / प्लेटफ़ॉर्म?", "sel", YN),
  fd("fire", "Fire safety?", "आग से सुरक्षा?", "sel", YN),
  fd("distHighway", "Distance from highway (km)", "हाईवे से दूरी (किमी)", "num"),
].forEach((x) => { FIELDS[x.k] = x; });

const LAND_PAPERS = ["landType", "khata", "khesra", "mutation", "lagan", "owners", "dispute", "loan"];

const SELL_SET = {
  farmland: ["roadAccess", "distRoad", "irrig", "soil", "crops", "floodRisk", "elec", "boundary"].concat(LAND_PAPERS),
  plots: ["plotUse", "dim", "facing", "corner", "roadAccess", "roadWidth", "boundary", "conv", "elec", "water", "floodRisk"].concat(LAND_PAPERS),
  roadtouch: ["roadType", "frontage", "roadWidth", "distTown", "facing", "potential", "conv", "boundary", "elec", "water"].concat(LAND_PAPERS),
  orchard: ["treeType", "treeCount", "treeAge", "fruiting", "irrig", "caretaker", "roadAccess", "boundary", "elec", "floodRisk"].concat(LAND_PAPERS),
  pond: ["depth", "waterPct", "waterMonths", "fishNow", "species", "lease", "pump", "roadAccess", "elec"].concat(LAND_PAPERS),
  house: ["listFor", "bhk", "bath", "floors", "builtUp", "age", "constr", "facing", "furn", "park", "water", "boundary", "roadAccess", "roadWidth", "docType", "loan", "dispute"],
  flat: ["listFor", "bhk", "bath", "flatFloor", "totalFloors", "lift", "superArea", "age", "furn", "park", "facing", "balcony", "society", "maint", "rera", "docType", "loan"],
  rental: ["rentType", "bhk", "deposit", "tenant", "availFrom", "furn", "park", "billIncl", "flatFloor", "facing", "water"],
  hostel: ["hostelFor", "rooms", "beds", "roomType", "rentBed", "mess", "wifi", "cooling", "attBath", "occupancy", "nearInst", "security", "backup", "runSale", "docType"],
  shop: ["listFor", "shopFront", "shopDepth", "shopFloor", "mainRoad", "market", "footfall", "shutter", "washroom", "meter", "park", "rented", "currentRent", "docType", "dispute"],
  office: ["listFor", "officeFloor", "cabins", "seats", "furn", "conf", "lift", "ac", "internet", "backup", "washroom", "park", "age", "rented", "currentRent", "docType"],
  warehouse: ["listFor", "coveredArea", "openYard", "height", "truck", "roadType", "floorType", "power3", "loading", "fire", "security", "distHighway", "rented", "currentRent", "docType"],
};

const BUY_SET = {
  farmland: ["landType", "clearTitle", "irrig", "soil", "roadAccess", "floodRisk", "elec"],
  plots: ["plotUse", "facing", "corner", "roadAccess", "roadWidth", "conv", "elec", "water", "boundary", "clearTitle"],
  roadtouch: ["roadType", "frontage", "roadWidth", "distTown", "potential", "conv", "clearTitle"],
  orchard: ["treeType", "fruiting", "irrig", "caretaker", "roadAccess", "clearTitle"],
  pond: ["depth", "waterMonths", "fishNow", "pump", "roadAccess", "clearTitle"],
  house: ["bhk", "bath", "floors", "age", "constr", "facing", "furn", "park", "water", "boundary", "clearTitle"],
  flat: ["bhk", "bath", "flatFloor", "lift", "age", "furn", "park", "facing", "society", "rera", "clearTitle"],
  rental: ["rentType", "bhk", "stayers", "furn", "park", "facing"],
  hostel: ["hostelFor", "roomType", "mess", "wifi", "cooling", "attBath", "nearInst"],
  shop: ["shopFront", "shopFloor", "mainRoad", "market", "footfall", "shutter", "washroom", "park", "meter"],
  office: ["officeFloor", "seats", "furn", "conf", "lift", "ac", "internet", "backup", "park"],
  warehouse: ["coveredArea", "height", "truck", "floorType", "power3", "loading", "fire", "distHighway", "roadType"],
};

const LEGAL_KEYS = LAND_PAPERS.concat(["clearTitle", "docType", "rera"]);

// Rent form: what an owner tells us (rentout) and what a tenant prefers (rentin)
const RENTOUT_SET = {
  rental: ["rentType", "bhk", "bath", "furn", "park", "tenant", "deposit", "availFrom", "billIncl", "flatFloor", "facing", "water"],
  house: ["bhk", "bath", "floors", "builtUp", "furn", "park", "tenant", "deposit", "availFrom", "billIncl", "water", "facing", "age"],
  flat: ["bhk", "bath", "flatFloor", "totalFloors", "lift", "superArea", "furn", "park", "tenant", "deposit", "maint", "availFrom", "billIncl", "society", "balcony", "facing"],
  hostel: ["hostelFor", "rooms", "beds", "roomType", "rentBed", "mess", "wifi", "cooling", "attBath", "security", "backup", "deposit", "availFrom", "nearInst"],
  shop: ["shopFront", "shopDepth", "shopFloor", "mainRoad", "market", "footfall", "shutter", "washroom", "meter", "park", "deposit", "availFrom"],
  office: ["officeFloor", "cabins", "seats", "furn", "conf", "lift", "ac", "internet", "backup", "washroom", "park", "deposit", "maint", "availFrom"],
  warehouse: ["coveredArea", "openYard", "height", "truck", "roadType", "floorType", "power3", "loading", "fire", "security", "deposit", "availFrom", "distHighway"],
};

const RENTIN_SET = {
  rental: ["rentType", "bhk", "stayers", "furn", "park", "facing"],
  house: ["bhk", "bath", "floors", "furn", "park", "stayers", "water", "facing"],
  flat: ["bhk", "bath", "flatFloor", "lift", "furn", "park", "stayers", "facing"],
  hostel: ["hostelFor", "roomType", "mess", "wifi", "cooling", "attBath", "nearInst"],
  shop: ["shopFront", "shopFloor", "mainRoad", "market", "footfall", "shutter", "washroom", "park", "meter"],
  office: ["officeFloor", "seats", "furn", "conf", "lift", "ac", "internet", "backup", "park"],
  warehouse: ["coveredArea", "height", "truck", "floorType", "power3", "loading", "fire", "distHighway", "roadType"],
};

const detailKeys = (kind, cat) => ((({ buy: BUY_SET, rentout: RENTOUT_SET, rentin: RENTIN_SET }[kind] || SELL_SET)[cat]) || []).filter((k) => FIELDS[k]);

// which question set a stored request uses (rent requests carry rentFlag)
const detailKind = (r) => (r.rentFlag === "out" ? "rentout" : r.rentFlag === "in" ? "rentin" : r.type === "buy" ? "buy" : "sell");

function missingDetails(kind, cat, d) {
  const er = {};
  if (kind !== "sell" && kind !== "rentout") return er;
  detailKeys(kind, cat).forEach((k) => { if (FIELDS[k].req && !String((d || {})[k] || "").trim()) er[k] = "Please answer this."; });
  return er;
}

function detailLines(cat, d, kind, lang) {
  if (!d) return [];
  const li = LANG_IDX[lang] ?? 0;
  return detailKeys(kind, cat).filter((k) => String(d[k] ?? "").trim() !== "").map((k) => (FIELDS[k].l[li] || FIELDS[k].l[0]) + ": " + d[k]);
}

function DetailFields({ kind, category, value, onChange, errors }) {
  const { lang } = useLang();
  const li = LANG_IDX[lang] ?? 0;
  const e = errors || {};
  const d = value || {};
  const keys = detailKeys(kind, category);
  const set = (k, v) => onChange({ ...d, [k]: v });
  const one = (k) => {
    const f = FIELDS[k];
    const lbl = (f.l[li] || f.l[0]) + (f.req && (kind === "sell" || kind === "rentout") ? " *" : "");
    const id = "dt-" + k;
    if (f.type === "sel" && f.opts.length <= 5) {
      return (
        <div className="fld" key={k}>
          <div className="lbl" id={id + "-l"}>{lbl}</div>
          <div className="chiprow" role="group" aria-labelledby={id + "-l"}>
            {f.opts.map((o) => { const on = d[k] === o; return <button key={o} type="button" className="areachip" aria-pressed={on} style={{ cursor: "pointer", background: on ? "var(--teal-soft)" : "#fff", fontWeight: on ? 700 : undefined }} onClick={() => set(k, on ? "" : o)}>{o}</button>; })}
          </div>
          <Err m={e[k]} />
        </div>
      );
    }
    if (f.type === "sel") return <SearchSelect key={k} id={id} label={lbl} value={d[k] || ""} options={f.opts} error={e[k]} onChange={(v) => set(k, v)} />;
    const isNum = f.type === "num";
    return <Field key={k} id={id} label={lbl} error={e[k]}><input id={id} className="inp" dir={isNum ? "ltr" : undefined} inputMode={isNum ? "decimal" : undefined} maxLength={isNum ? 12 : 80} value={d[k] || ""} onChange={(ev) => set(k, isNum ? ev.target.value.replace(/[^\d.]/g, "") : ev.target.value)} /></Field>;
  };
  if (!category) return <p className="hint">{["Please choose a category in step 1 first.", "पहले चरण 1 में श्रेणी चुनें।", "پہلے مرحلہ 1 میں زمرہ منتخب کریں۔"][li]}</p>;
  const legal = keys.filter((k) => LEGAL_KEYS.includes(k)), prop = keys.filter((k) => !LEGAL_KEYS.includes(k));
  const buy = kind === "buy" || kind === "rentin";
  const H1 = buy ? ["What you prefer", "आपकी पसंद", "آپ کی پسند"] : ["Property details", "प्रॉपर्टी का विवरण", "پراپرٹی کی تفصیل"];
  const H2 = buy ? ["Papers you want", "कागज़ात जो चाहिए", "مطلوبہ کاغذات"] : ["Papers and ownership", "कागज़ात और मालिकाना हक़", "کاغذات اور ملکیت"];
  return (
    <div className="dsec">
      <p className="dhead">{catName(category, lang)}</p>
      {prop.length > 0 && <div><p className="dgrp" style={{ borderTop: "none", paddingTop: 0, marginTop: 6 }}>{H1[li]}</p>{prop.map(one)}</div>}
      {legal.length > 0 && <div><p className="dgrp">{H2[li]}</p>{legal.map(one)}</div>}
    </div>
  );
}

// the new "Details" step sits between Area/Budget and Price/Timing in both forms
const DETAIL_META = {
  step: ["Details", "विवरण", "تفصیل"],
  sell: { title: ["Tell us more about it", "इसके बारे में और बताइए", "اس کے بارے میں مزید بتائیے"], desc: ["These questions change with the category you chose. The more you tell, the faster we find the right buyer. Fields with * are needed.", "ये सवाल आपकी चुनी श्रेणी के अनुसार बदलते हैं। जितना ज़्यादा बताएँगे, सही खरीदार उतनी जल्दी मिलेगा। * वाले ज़रूरी हैं।", "یہ سوالات آپ کے منتخب زمرے کے مطابق بدلتے ہیں۔ جتنا زیادہ بتائیں گے، صحیح خریدار اتنی جلدی ملے گا۔ * والے ضروری ہیں۔"] },
  rent: { title: ["Tell us more about the property", "प्रॉपर्टी के बारे में और बताइए", "پراپرٹی کے بارے میں مزید بتائیے"], desc: ["Questions change with the property type. Owners: fields with * are needed. Tenants: optional, skip what does not matter.", "सवाल प्रॉपर्टी के प्रकार के अनुसार बदलते हैं। मालिक: * वाले ज़रूरी हैं। किरायेदार: वैकल्पिक, जो ज़रूरी न हो छोड़ दें।", "سوالات پراپرٹی کی قسم کے مطابق بدلتے ہیں۔ مالک: * والے ضروری ہیں۔ کرایہ دار: اختیاری، جو ضروری نہ ہو چھوڑ دیں۔"] },
  buy: { title: ["Your preferences", "आपकी पसंद", "آپ کی پسند"], desc: ["Optional. Pick what matters to you and skip anything you are flexible about.", "वैकल्पिक। जो आपके लिए ज़रूरी है वही चुनें और जिसमें लचीले हों उसे छोड़ दें।", "اختیاری۔ جو آپ کے لیے اہم ہے وہی منتخب کریں اور جس میں لچک ہو اسے چھوڑ دیں۔"] },
};

// (round 9: the extra "details" step is no longer added; the forms have two steps)


const FORM_CHIPS = [["100% private", "100% निजी", "100% نجی", "lock"], ["Free first meeting", "पहली मीटिंग मुफ़्त", "پہلی میٹنگ مفت", "calendar"], ["Commission told upfront", "कमीशन पहले बताया जाता है", "کمیشن پہلے بتایا جاتا ہے", "rupee"]];

const NEXT_STEPS = [["We call you", "हम आपको कॉल करेंगे", "ہم آپ کو کال کریں گے"], ["Free meeting at our office", "हमारे कार्यालय में मुफ़्त मीटिंग", "ہمارے دفتر میں مفت میٹنگ"], ["Private matching, no public listing", "निजी मैचिंग, कोई सार्वजनिक लिस्टिंग नहीं", "نجی میچنگ، کوئی عوامی لسٹنگ نہیں"]];

function FormShell({ kind, step, children }) {
  const { lang } = useLang();
  const i = LANG_IDX[lang] ?? 0;
  const m = FORM_META[kind];
  return (
    <div className="wrap fshell">
      <div className={"formhero " + kind}>
        <span className="pill">{m.pill[i]}</span>
        <h1 className="h1 bigh"><span>{m.plain[i]}</span><span className="hl2">{m.hl[i]}</span></h1>
        <p className="sub" style={{ maxWidth: 480 }}>{m.sub[i]}</p>
        <div className="fchips">{FORM_CHIPS.map((c) => <span key={c[0]} className="fchip"><Icon name={c[3]} size={16} />{c[i]}</span>)}</div>
      </div>
      <div id="form-top" />
      {children}
      <div className="nextbox">
        <b>{[ "What happens next", "आगे क्या होगा", "آگے کیا ہوگا"][i]}</b>
        <ol>{NEXT_STEPS.map((x) => <li key={x[0]}>{x[i]}</li>)}</ol>
      </div>
    </div>
  );
}

// ---------- LUXURY PROGRESS PIPELINE: shows how much of the one-page form is filled ----------
function FormProgress({ kind, g }) {
  const { lang } = useLang();
  const i = LANG_IDX[lang] ?? 0;
  const tot = g[0].length + g[1].length;
  const got = g[0].filter(Boolean).length + g[1].filter(Boolean).length;
  const pct = Math.round((got / tot) * 100);
  const d0 = g[0].every(Boolean), d1 = g[1].every(Boolean);
  const f0 = g[0].filter(Boolean).length / g[0].length, f1 = g[1].filter(Boolean).length / g[1].length;
  const nodes = [
    { l: ["Your details", "आपकी जानकारी", "آپ کی تفصیل"], on: d0, cur: !d0, f: f0 },
    { l: ["Property", "प्रॉपर्टी", "پراپرٹی"], on: d1, cur: d0 && !d1, f: f1 },
    { l: ["Ready", "तैयार", "تیار"], on: d0 && d1, cur: false, f: 0 },
  ];
  const title = { sell: ["Your sale enquiry", "आपकी बिक्री पूछताछ", "آپ کی فروخت کی دریافت"], buy: ["Your buying brief", "आपकी खरीद ज़रूरत", "آپ کی خریداری کی ضرورت"], rent: ["Your rental listing", "आपकी किराया लिस्टिंग", "آپ کی کرایہ لسٹنگ"] }[kind] || ["Your enquiry", "आपकी पूछताछ", "آپ کی دریافت"];
  const sub = pct === 100 ? ["All set. Press send below.", "सब तैयार। नीचे भेजें दबाएँ।", "سب تیار۔ نیچے بھیجیں دبائیں۔"] : [got + " of " + tot + " done", got + " / " + tot + " पूरा", got + " / " + tot + " مکمل"];
  const R = 24, C = 2 * Math.PI * R;
  return (
    <div className={"fprog " + kind + (pct === 100 ? " full" : "")} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={["Form progress", "फ़ॉर्म की प्रगति", "فارم کی پیش رفت"][i]}>
      <div className="fprog-top">
        <div className="fprog-ring" aria-hidden="true">
          <svg viewBox="0 0 56 56" width="56" height="56"><defs><linearGradient id={"fpg-" + kind} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f6dc9c" /><stop offset="1" stopColor="#c28b36" /></linearGradient></defs><circle cx="28" cy="28" r={R} className="fprog-ring-bg" /><circle cx="28" cy="28" r={R} className="fprog-ring-fg" stroke={"url(#fpg-" + kind + ")"} strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} transform="rotate(-90 28 28)" /></svg>
          <span><b>{pct}</b><i>%</i></span>
        </div>
        <div className="fprog-txt"><strong>{title[i]}</strong><span className="fprog-sub">{sub[i]}</span></div>
      </div>
      <ol className="fprog-nodes">{nodes.map((n, k) => (
        <li key={k} className={n.on ? "on" : n.cur ? "cur" : ""} style={{ "--f": n.on ? 1 : n.f }}>
          <span className="fp-med">{n.on ? <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg> : <b>{k + 1}</b>}</span>
          <span className="fp-lbl">{n.l[i]}</span>
        </li>
      ))}</ol>
    </div>
  );
}


function StepHead({ kind, step }) {
  const { lang } = useLang();
  const i = LANG_IDX[lang] ?? 0;
  const m = FORM_META[kind];
  return (
    <div className={"stephead " + kind}>
      <p className="stepno">{["Step", "चरण", "مرحلہ"][i]} {step + 1} / {m.steps.length}</p>
      <h2>{m.titles[step][i]}</h2>
      <p>{m.descs[step][i]}</p>
    </div>
  );
}

// ---------- LOCATION PICKER: tap a field, a sheet opens with search. Works the same on phone and desktop. ----------
function PickerSheet({ title, options, value, onPick, onClose, emptyText, searchPh }) {
  const [q, setQ] = useState("");
  const inputRef = useRef(null);
  const opts = useMemo(() => options.map((o) => (typeof o === "string" ? { v: o, l: o } : o)), [options]);
  const items = useMemo(() => { const n = q.trim().toLowerCase(); return (n ? opts.filter((o) => o.l.toLowerCase().includes(n)) : opts).slice(0, 200); }, [q, opts]);
  const showSearch = opts.length > 8;
  useEffect(() => {
    const fine = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
    if (fine && showSearch && inputRef.current) inputRef.current.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Esc closes only this list (capture phase), never the form or popup behind it
    const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    document.addEventListener("keydown", onKey, true);
    return () => { document.body.style.overflow = prev; document.removeEventListener("keydown", onKey, true); };
  }, [onClose, showSearch]);
  return (
    <div>
      <div className="sheet-bg" onPointerDown={onClose} aria-hidden="true" />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet-head"><b>{title}</b><button type="button" className="xbtn" style={{ width: 40, height: 40 }} aria-label={tr("Close")} onClick={onClose}><Icon name="close" size={20} /></button></div>
        {showSearch && <input ref={inputRef} className="inp" type="search" autoComplete="off" placeholder={searchPh} aria-label={searchPh} value={q} onChange={(e) => setQ(e.target.value)} />}
        <div className="sheet-list" role="listbox">
          {items.length ? items.map((o) => <button key={o.v === "" ? "__all" : o.v} type="button" role="option" aria-selected={o.v === value} className={"sheet-opt" + (o.v === value ? " sel" : "")} onClick={() => onPick(o.v)}><span className="radio" aria-hidden="true"><i /></span><span className="otxt">{o.l}</span></button>) : <div className="sheet-empty">{emptyText}</div>}
        </div>
      </div>
    </div>
  );
}

// Every dropdown in the forms: a tap opens a clean list in the website's own font and colours (radio style).
// The list is shown by ONE PickerHost at the top of the page, so cards or popups with a transform can never clip or shift it.
function openPicker(cfg) { window.dispatchEvent(new CustomEvent("pm-picker", { detail: cfg })); }

function PickerHost() {
  const [cfg, setCfg] = useState(null);
  useEffect(() => { const on = (e) => setCfg(e.detail); window.addEventListener("pm-picker", on); return () => window.removeEventListener("pm-picker", on); }, []);
  const close = useCallback(() => { setCfg((c) => { if (c && c.onClose) c.onClose(); return null; }); }, []);
  if (!cfg) return null;
  return <PickerSheet title={cfg.title} options={cfg.options} value={cfg.value} emptyText={cfg.emptyText} searchPh={cfg.searchPh} onClose={close} onPick={(v) => { cfg.onPick(v); close(); }} />;
}

function SearchSelect({ id, label, value, options, onChange, placeholder, disabled, error, emptyText, searchPh, hint: h, compact, ariaLabel }) {
  const [open, setOpen] = useState(false);
  const li = LANG_IDX[LANG_NOW.v] ?? 0;
  const ph = placeholder || ["Tap to choose", "चुनने के लिए दबाएँ", "منتخب کرنے کے لیے دبائیں"][li];
  const cur = options.map((o) => (typeof o === "string" ? { v: o, l: o } : o)).find((o) => o.v === value);
  const show = () => {
    setOpen(true);
    openPicker({ title: label || ariaLabel || "", options, value, onPick: onChange, onClose: () => setOpen(false), emptyText: emptyText || ["No match found", "कोई मेल नहीं मिला", "کوئی نتیجہ نہیں ملا"][li], searchPh: searchPh || ["Type to search", "खोजने के लिए लिखें", "تلاش کے لیے لکھیں"][li] });
  };
  return (
    <div className={compact ? "fld pickc" : "fld"}>
      {label ? <label className="lbl" htmlFor={id}>{label}</label> : null}
      {h ? <div className="hint">{h}</div> : null}
      <button type="button" id={id} aria-label={ariaLabel} className={"inp pick" + (cur ? "" : " empty")} disabled={disabled} aria-haspopup="listbox" aria-expanded={open} onClick={show}>
        <span>{cur ? cur.l : ph}</span><span aria-hidden="true">▾</span>
      </button>
      {value && !disabled && !compact ? <button type="button" className="pick-x" aria-label={"Clear " + (label || "")} onClick={() => onChange("")}>✕</button> : null}
      <Err m={error} />
    </div>
  );
}

// Small button that opens the same white, saffron-radio list as SearchSelect (no native dropdown anywhere).
function PickBtn({ id, value, options, onChange, title, ariaLabel, className, style, noSearch }) {
  const [open, setOpen] = useState(false);
  const li = LANG_IDX[LANG_NOW.v] ?? 0;
  const opts = options.map((o) => (typeof o === "string" ? { v: o, l: o } : o));
  const cur = opts.find((o) => String(o.v) === String(value));
  const show = () => {
    setOpen(true);
    openPicker({ title: title || ariaLabel || "", options: opts, value, onPick: onChange, onClose: () => setOpen(false), emptyText: ["No match found", "कोई मेल नहीं मिला", "کوئی میل نہیں ملا"][li], searchPh: noSearch ? "" : ["Type to search", "खोजने के लिए लिखें", "تلاش کے لیے لکھیں"][li] });
  };
  return (
    <button type="button" id={id} aria-label={ariaLabel || title} aria-haspopup="listbox" aria-expanded={open} className={"inp pick " + (className || "")} style={style} onClick={show}>
      <span>{cur ? cur.l : ""}</span><span aria-hidden="true">▾</span>
    </button>
  );
}

function LocationPicker({ value, onChange, errors }) {
  const { lang } = useLang();
  const L = (en, hi, ur) => [en, hi, ur][LANG_IDX[lang] ?? 0];
  const e = errors || {};
  const d = value.district, b = value.block, p = value.panchayat;
  const blocks = (d && LOCATION_DATA[d]) || [];
  const det = getLocations();
  const pmap = (d && b && det[d] && det[d][b]) || {};
  const panchayats = useMemo(() => Object.keys(pmap).sort(), [pmap]);
  const villages = (p && pmap[p]) || [];
  const none = L("No match found", "कोई मेल नहीं मिला", "کوئی نتیجہ نہیں ملا");
  const search = L("Type to search", "खोजने के लिए लिखें", "تلاش کے لیے لکھیں");
  const choose = L("Tap to choose", "चुनने के लिए दबाएँ", "منتخب کرنے کے لیے دبائیں");
  const set = (patch) => onChange({ district: d, block: b, panchayat: p, village: value.village, ...patch });
  const hasP = panchayats.length > 0, hasV = villages.length > 0;
  return (
    <div>
      <SearchSelect id="loc-district" label={L("District", "ज़िला", "ضلع")} value={d} options={Object.keys(LOCATION_DATA)} placeholder={choose} emptyText={none} searchPh={search} error={e.district} onChange={(v) => set({ district: v, block: "", panchayat: "", village: "" })} />
      <SearchSelect id="loc-block" label={L("Block / Anchal", "ब्लॉक / अंचल", "بلاک / انچل")} value={b} options={blocks} disabled={!d} placeholder={d ? choose : L("Choose district first", "पहले ज़िला चुनें", "پہلے ضلع منتخب کریں")} emptyText={none} searchPh={search} error={e.block} onChange={(v) => set({ block: v, panchayat: "", village: "" })} />
      {hasP
        ? <SearchSelect id="loc-panchayat" label={L("Panchayat / Halka", "पंचायत / हल्का", "پنچایت / حلقہ")} value={p} options={panchayats} disabled={!b} placeholder={choose} emptyText={none} searchPh={search} error={e.panchayat} onChange={(v) => set({ panchayat: v, village: "" })} />
        : <Field id="loc-panchayat" label={L("Panchayat / Halka", "पंचायत / हल्का", "پنچایت / حلقہ")} hint={b ? L("Type the name of your Panchayat. Example: Kahara", "अपनी पंचायत का नाम लिखें। जैसे: कहारा", "اپنی پنچایت کا نام لکھیں۔ مثال: کہارا") : null} error={e.panchayat}><input id="loc-panchayat" className="inp" disabled={!b} autoComplete="off" placeholder={b ? L("e.g. Kahara", "जैसे: कहारा", "مثال: کہارا") : L("Choose block first", "पहले ब्लॉक चुनें", "پہلے بلاک منتخب کریں")} value={p} onChange={(ev) => set({ panchayat: ev.target.value })} /></Field>}
      {hasV
        ? <SearchSelect id="loc-village" label={L("Village / Mauja", "गाँव / मौजा", "گاؤں / موضع")} value={value.village} options={villages} disabled={!p} placeholder={choose} emptyText={none} searchPh={search} error={e.village} onChange={(v) => set({ village: v })} />
        : <Field id="loc-village" label={L("Village / Mauja", "गाँव / मौजा", "گاؤں / موضع")} hint={p ? L("Type the name of your Village or Mauja.", "अपने गाँव या मौजा का नाम लिखें।", "اپنے گاؤں یا موضع کا نام لکھیں۔") : null} error={e.village}><input id="loc-village" className="inp" disabled={!p} autoComplete="off" placeholder={p ? L("e.g. Bairiya", "जैसे: बैरिया", "مثال: بیریا") : L("Fill Panchayat first", "पहले पंचायत भरें", "پہلے پنچایت بھریں")} value={value.village} onChange={(ev) => set({ village: ev.target.value })} /></Field>}
    </div>
  );
}

function RequirementSection() {
  const { lang } = useLang();
  const i = LANG_IDX[lang] ?? 0;
  const cards = [
    { cls: "buy", href: "#/buy-request", icon: "home", title: ["I want to BUY", "मुझे खरीदना है", "مجھے خریدنا ہے"], pts: [["Tell us your budget and area", "अपना बजट और क्षेत्र बताइए", "اپنا بجٹ اور علاقہ بتائیے"], ["We find private matches for you", "हम आपके लिए निजी मेल ढूँढते हैं", "ہم آپ کے لیے نجی میچ ڈھونڈتے ہیں"], ["No public listing, no pressure", "कोई सार्वजनिक लिस्टिंग नहीं, कोई दबाव नहीं", "کوئی عوامی لسٹنگ نہیں، کوئی دباؤ نہیں"]], btn: ["Share buy requirement ›", "खरीद की ज़रूरत बताएँ ›", "خریداری کی ضرورت بتائیں ›"] },
    { cls: "sell", href: "#/sell", icon: "rupee", title: ["I want to SELL", "मुझे बेचना है", "مجھے بیچنا ہے"], pts: [["Tell us what you own and where", "बताइए आपके पास क्या है और कहाँ", "بتائیے آپ کے پاس کیا ہے اور کہاں"], ["We verify papers and find buyers", "हम कागज़ जाँचते हैं और खरीदार ढूँढते हैं", "ہم کاغذات جانچتے ہیں اور خریدار ڈھونڈتے ہیں"], ["Commission told upfront, in writing", "कमीशन पहले, लिखित में बताया जाता है", "کمیشن پہلے، تحریری بتایا جاتا ہے"]], btn: ["Submit sell request ›", "बिक्री अनुरोध भेजें ›", "فروخت کی درخواست بھیجیں ›"] },
  ];
  return (
    <Section id="sec-requirement">
      <SectionHead pill={["Share Your Need", "अपनी ज़रूरत बताएँ", "اپنی ضرورت بتائیں"][i]} id="req" sub={["Fill a short form. We call you, nothing is published.", "एक छोटा फ़ॉर्म भरें। हम आपको कॉल करेंगे, कुछ भी सार्वजनिक नहीं होता।", "ایک مختصر فارم بھریں۔ ہم آپ کو کال کریں گے، کچھ بھی عوامی نہیں ہوتا۔"][i]} />
      <div className="reqgrid">
        {cards.map((c, ci) => {
          const extra = c.cls === "buy"
            ? { badge: ["For buyers", "खरीदारों के लिए", "خریداروں کے لیے"], foot: ["Nothing is published. First meeting free.", "कुछ भी प्रकाशित नहीं होता। पहली मीटिंग मुफ़्त।", "کچھ بھی شائع نہیں ہوتا۔ پہلی میٹنگ مفت۔"], bubs: [[10, 9, 7, 0], [26, 14, 9, 1.4], [44, 8, 6.5, 3], [62, 16, 10, 0.6], [78, 10, 8, 2.2], [91, 7, 7, 4], [36, 6, 8.5, 5.2]] }
            : { badge: ["For sellers", "विक्रेताओं के लिए", "بیچنے والوں کے لیے"], foot: ["Commission told upfront, in writing.", "कमीशन पहले ही, लिखित में बताया जाता है।", "کمیشن پہلے ہی، تحریری طور پر بتایا جاتا ہے۔"], bubs: [[88, 9, 7.5, 0.4], [70, 14, 9, 2], [52, 8, 6.5, 3.6], [34, 16, 10, 1], [18, 10, 8, 2.8], [6, 7, 7, 4.4], [60, 6, 8.5, 5.4]] };
          return (
            <div key={c.cls} className={"reqcard " + c.cls}>
              <div className="bubwrap" aria-hidden="true">{extra.bubs.map((b, k) => <span key={k} className="bub" style={{ "--l": b[0] + "%", "--s": b[1] + "px", "--d": b[2] + "s", "--dl": b[3] + "s" }} />)}</div>
              <span className="reqmark" aria-hidden="true"><Icon name={c.icon} size={120} /></span>
              <div className="reqtop">
                <span className="reqicon"><Icon name={c.icon} size={26} /></span>
                <div className="reqttl">
                  <span className="buycta-badge"><Icon name="sparkle" size={12} />{extra.badge[i]}</span>
                  <h3>{c.title[i]}</h3>
                </div>
              </div>
              <div className="reqlist">{c.pts.map((x, k) => <div key={x[0]} className="reqpt" style={{ "--n": k }}><span className="reqtick"><Icon name="check" size={13} /></span><span>{x[i]}</span></div>)}</div>
              <A className="btn reqbtn" href={c.href}><span>{c.btn[i]}</span></A>
              <div className="reqfoot"><Icon name="shield" size={14} />{extra.foot[i]}</div>
            </div>
          );
        })}
      </div>
    </Section>
  );
}

export { FormProgress, BUY_SET, CONTACT_T, DETAIL_META, DetailFields, FACING, FIELDS, FORM_CHIPS, FORM_META, FormShell, LAND_PAPERS, LEGAL_KEYS, LOCATION_DATA, LOCATION_RAW, LocationPicker, NEXT_STEPS, PickBtn, PickerHost, PickerSheet, RENTIN_SET, RENTOUT_SET, RequirementSection, SELL_SET, SearchSelect, StepHead, YN, detailKeys, detailKind, detailLines, fd, getLocations, missingDetails, openPicker, scrollToError, warmFonts };
