


// ---------- IMAGE CONFIG (only place with image URLs; "" = SVG scene fallback) ----------
const IMG_ILLUSTRATIVE = true;

const DEV_MODE = false;

const IMG = {
  logo: "/logo.webp",
  hero: ["", "", "", "", ""],
  categories: { farmland: "", plots: "", roadtouch: "", orchard: "", pond: "", house: "", flat: "", rental: "", hostel: "", shop: "", office: "", warehouse: "" },
  properties: { p1: [""], p2: [""], p3: [""], p4: [""], p5: [""], p6: [""], p7: [""], p8: [""], p9: [""], p10: [""], p11: [""], p12: [""] },
  avatars: {},
  // Real video clips per property: YouTube link or direct .mp4 link, e.g. videos: { p1: ["https://youtu.be/XXXXXXXXXXX"] }.
  // Real photos per property go in properties above, e.g. p1: ["https://...jpg", "https://...jpg"]. Empty = built-in photo views + preview clip.
  videos: {},
};


// ---------- LANGUAGES ----------
const LANGS = ["en", "hi", "ur"];

const LANG_IDX = { en: 0, hi: 1, ur: 2 };

const LANG_CODE = { en: "EN", hi: "हिं", ur: "اردو" };

const LANG_NAME = { en: "English", hi: "हिन्दी", ur: "اردو" };

const BRAND = ["Earthix Property", "अर्थिक्स प्रॉपर्टी", "ارتھکس پراپرٹی"];

const BRAND_DEFAULT = BRAND.slice();

const BRAND_TAG = ["Saharsa Property Dealer", "सहरसा प्रॉपर्टी डीलर", "سہرسا پراپرٹی ڈیلر"];

const BRAND_TAG_DEFAULT = BRAND_TAG.slice();

// Admin → Brand can change the website name (EN/HI/UR) and logo. BRAND and IMG.logo are updated in place from settings.
function applyBrand(st) {
  const b = (st && st.brand) || {};
  const n = Array.isArray(b.names) ? b.names.map((x) => String(x || "").trim()) : [];
  for (let i = 0; i < 3; i++) BRAND[i] = n[i] || n[0] || BRAND_DEFAULT[i];
  const tg = Array.isArray(b.tags) ? b.tags.map((x) => String(x || "").trim()) : [];
  for (let i = 0; i < 3; i++) BRAND_TAG[i] = tg[i] || BRAND_TAG_DEFAULT[i];
  IMG.logo = b.logo || "/logo.webp";
}

const brandSwap = (str, i) => (typeof str === "string" && BRAND[i] !== BRAND_DEFAULT[i] ? str.split(BRAND_DEFAULT[i]).join(BRAND[i]) : str);


// ---------- REAL DATA ----------
const OLD_OFFICE_EN = "Earthix Building, near Tiranga Chowk, Kusmi Maharath Road, Simri Bakhtiyarpur, Saharsa, Bihar – 852127";

const PREV_OFFICE_EN = "2nd Floor, Earthix Software Solutions Pvt. Ltd., Tiranga Bhawan, Ashraf Chowk, Kusmi, Simri, Bhaktiarpur, Kasimpur, Bihar 852127";

const PREV_MAP_URL = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(PREV_OFFICE_EN);

const MAP_PIN = "MJQV+9V2 Kusmhi, Sarbela, Teliyahat, Bihar 852127";

const OFFICE = [
  "Near Madni Jama Masjid, Haque House, MJQV+9V2, Kusmhi, Sarbela, Teliyahat, Bihar 852127",
  "मदनी जामा मस्जिद के पास, हक़ हाउस, MJQV+9V2, कुसमही, सरबेला, तेलियाहाट, बिहार 852127",
  "مدنی جامع مسجد کے قریب، حق ہاؤس، MJQV+9V2، کسمہی، سربیلا، تیلیاہاٹ، بہار 852127",
];

const PHONES = ["7295085691", "9534869249"];

const WHATSAPP_NUMBER = "919534869249";

const HOURS = ["Mon–Sat, 10:00 AM – 6:00 PM", "सोम–शनि, सुबह 10:00 – शाम 6:00", "پیر تا ہفتہ، صبح 10:00 – شام 6:00"];

const EMAIL = "abufaiz.x13@gmail.com";

const OLD_EMAIL = "hello@propertymilan.in";

const WEB = (typeof window !== "undefined" && window.location && /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(window.location.hostname) && !/^\d+\.\d+\.\d+\.\d+$/.test(window.location.hostname)) ? window.location.hostname : "earthixproperty.in";
 // CHANGE the fallback to your real domain
const OLD_MAP_URL = "https://www.google.com/maps/search/?api=1&query=Simri+Bakhtiyarpur+Saharsa+Bihar+852127";

const MAP_URL = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(MAP_PIN);

const LAND_RECORDS_URL = "https://biharbhumi.bihar.gov.in";

const BLOCKS = ["Banma Itahari", "Kahara", "Mahishi", "Nauhatta", "Patarghat", "Salkhua", "Sattar Kataiya", "Sour Bazar", "Simri Bakhtiyarpur", "Sonbarsa"].sort((a, b) => a.localeCompare(b));

const BLOCKS_FILTER = [...BLOCKS, "Saharsa Town"].sort((a, b) => a.localeCompare(b));

const COMMISSION_DEFAULT = 2;

const SLOTS = ["10:00 AM", "11:30 AM", "02:00 PM", "04:00 PM"];

const waLink = (num, text) => "https://wa.me/" + num + (text ? "?text=" + encodeURIComponent(text) : "");


const CATEGORIES = [
  { slug: "farmland", name: ["Farmland", "कृषि भूमि", "زرعی زمین"] },
  { slug: "plots", name: ["Plots", "प्लॉट", "پلاٹ"] },
  { slug: "roadtouch", name: ["Road-touch", "रोड-टच", "روڈ ٹچ"] },
  { slug: "orchard", name: ["Orchard", "बाग़ान", "باغ"] },
  { slug: "pond", name: ["Pond / Fishery", "तालाब / मत्स्य", "تالاب / مچھلی"] },
  { slug: "house", name: ["House", "मकान", "مکان"] },
  { slug: "flat", name: ["Flat", "फ्लैट", "فلیٹ"] },
  { slug: "rental", name: ["Rental", "किराया", "کرایہ"] },
  { slug: "hostel", name: ["Hostel / PG", "हॉस्टल / पीजी", "ہوسٹل / پی جی"] },
  { slug: "shop", name: ["Shop", "दुकान", "دکان"] },
  { slug: "office", name: ["Office", "कार्यालय", "دفتر"] },
  { slug: "warehouse", name: ["Warehouse", "गोदाम", "گودام"] },
];

const GROUPS = {
  land: ["farmland", "plots", "roadtouch", "orchard", "pond"],
  residential: ["house", "flat", "rental", "hostel"],
  commercial: ["shop", "office", "warehouse"],
};

const catBySlug = (slug) => CATEGORIES.find((c) => c.slug === slug) || null;

const catName = (slug, lang) => { const c = catBySlug(slug); return c ? c.name[LANG_IDX[lang] ?? 0] : slug; };

const groupOf = (slug) => Object.keys(GROUPS).find((g) => GROUPS[g].includes(slug)) || "";

const EMI_CATEGORIES = ["house", "flat", "shop", "office"];


// ---------- LAND UNITS (single source of truth; base = sq ft) ----------
const UNITS = ["Katha", "Dhur", "Bigha", "Decimal (Dismil)", "Acre", "Sq ft"];

const SQFT_PER_DECIMAL = 435.6;

const SQFT_PER_ACRE = 43560;

function unitFactor(unit, sqftPerKatha) {
  const k = Number(sqftPerKatha) > 0 ? Number(sqftPerKatha) : 720;
  switch (unit) {
    case "Katha": return k;
    case "Dhur": return k / 20;
    case "Bigha": return k * 20;
    case "Decimal (Dismil)": return SQFT_PER_DECIMAL;
    case "Acre": return SQFT_PER_ACRE;
    case "Sq ft": return 1;
    default: return null;
  }
}

function toSqft(value, unit, sqftPerKatha) {
  const f = unitFactor(unit, sqftPerKatha);
  const v = Number(value);
  return f === null || !isFinite(v) ? null : v * f;
}

function fromSqft(sqft, unit, sqftPerKatha) {
  const f = unitFactor(unit, sqftPerKatha);
  const v = Number(sqft);
  return f === null || !isFinite(v) ? null : v / f;
}

function pricePerKatha(price, areaValue, unit, sqftPerKatha) {
  const sq = toSqft(areaValue, unit, sqftPerKatha);
  if (!sq || sq <= 0 || !(Number(price) > 0)) return null;
  return Number(price) / fromSqft(sq, "Katha", sqftPerKatha);
}

const fmtNum = (n, d = 2) => (n === null || n === undefined || !isFinite(n) ? "–" : Number(n).toLocaleString("en-IN", { maximumFractionDigits: d }));

const fmtINR = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");

export { BLOCKS, BLOCKS_FILTER, BRAND, BRAND_DEFAULT, BRAND_TAG, BRAND_TAG_DEFAULT, CATEGORIES, COMMISSION_DEFAULT, DEV_MODE, EMAIL, EMI_CATEGORIES, GROUPS, HOURS, IMG, IMG_ILLUSTRATIVE, LAND_RECORDS_URL, LANGS, LANG_CODE, LANG_IDX, LANG_NAME, MAP_PIN, MAP_URL, OFFICE, OLD_EMAIL, OLD_MAP_URL, OLD_OFFICE_EN, PHONES, PREV_MAP_URL, PREV_OFFICE_EN, SLOTS, SQFT_PER_ACRE, SQFT_PER_DECIMAL, UNITS, WEB, WHATSAPP_NUMBER, applyBrand, brandSwap, catBySlug, catName, fmtINR, fmtNum, fromSqft, groupOf, pricePerKatha, toSqft, unitFactor, waLink };
