import { BRAND, BRAND_TAG, LANGS, LANG_IDX, BLOCKS, PHONES, EMAIL, WEB, UNITS, catName, fmtINR } from "@/lib/app/constants";
import { L3, PAGE_TITLES, FAQS } from "@/lib/app/content";
import { trEn, T } from "@/lib/i18n";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://" + WEB).replace(/\/$/, "");
export const pickLang = (arr, lang) => (Array.isArray(arr) ? arr[LANG_IDX[lang] ?? 0] || arr[0] : arr);
const OG_LOCALE = { en: "en_IN", hi: "hi_IN", ur: "ur_PK" };
const NOINDEX = ["login", "dashboard", "admin", "track", "saved"];

// Same titles and descriptions the single-file app set in the browser, now produced on the server for every page.
function texts(lang) {
  const li = LANG_IDX[lang] ?? 0, brand = BRAND[li];
  const KW = L3(lang, "Zameen, Plot, Ghar, Dukan", "ज़मीन, प्लॉट, घर, दुकान", "زمین، پلاٹ، گھر، دکان");
  const PD = {
    "": [L3(lang, brand + " – Saharsa Property Dealer | " + KW, brand + " – सहरसा प्रॉपर्टी डीलर | " + KW, brand + " – سہرسا پراپرٹی ڈیلر | " + KW),
         L3(lang, "Earthix Property (also searched as Earthix or EarthixProperty): buy or sell farmland, plots, road-touch land, houses and shops in Saharsa, Bihar. Private, admin-verified property matchmaking in Simri Bakhtiyarpur, Sonbarsa, Mahishi, Kahara and across Saharsa district. Commission told upfront.", "सहरसा, बिहार में कृषि भूमि, प्लॉट, रोड-टच ज़मीन, घर और दुकान खरीदें या बेचें। सिमरी बख्तियारपुर, सोनबरसा, महिषी, कहरा और पूरे सहरसा ज़िले में निजी, एडमिन-सत्यापित प्रॉपर्टी मैचमेकिंग। कमीशन पहले बताया जाता है।", "سہرسا، بہار میں زرعی زمین، پلاٹ، روڈ ٹچ زمین، گھر اور دکان خریدیں یا بیچیں۔ سمری بختیار پور، سونبرسا، مہشی، کہرا اور پورے ضلع سہرسا میں نجی، ایڈمن سے تصدیق شدہ پراپرٹی میچ میکنگ۔ کمیشن پہلے بتایا جاتا ہے۔")],
    buy: [null, L3(lang, "Browse showcase farmland, plots, road-touch land, houses and shops for sale in Saharsa district. Photos, price per katha and documents to check, from " + brand + ".", "सहरसा ज़िले में बिकाऊ कृषि भूमि, प्लॉट, रोड-टच ज़मीन, घर और दुकान देखें। फ़ोटो, प्रति कट्ठा कीमत और जाँचने वाले काग़ज़।", "ضلع سہرسا میں برائے فروخت زرعی زمین، پلاٹ، روڈ ٹچ زمین، گھر اور دکان دیکھیں۔ تصاویر، فی کٹھا قیمت اور جانچنے کے کاغذات۔")],
    sell: [null, L3(lang, "Sell your land, plot, house or shop in Saharsa privately. Nothing is published; our admin team finds verified buyers and tells the commission upfront.", "अपनी ज़मीन, प्लॉट, घर या दुकान सहरसा में निजी तौर पर बेचें। कुछ भी सार्वजनिक नहीं होता; हमारी टीम सत्यापित खरीदार ढूँढती है और कमीशन पहले बताती है।", "اپنی زمین، پلاٹ، گھر یا دکان سہرسا میں نجی طور پر بیچیں۔ کچھ بھی عام نہیں کیا جاتا؛ ہماری ٹیم تصدیق شدہ خریدار ڈھونڈتی ہے۔")],
    tools: [null, L3(lang, "Free katha, bigha, decimal and sq ft land unit converter, price per katha calculator and home-loan EMI calculator for Saharsa and Bihar.", "कट्ठा, बीघा, डिसमिल और वर्ग फ़ुट का मुफ़्त ज़मीन यूनिट कन्वर्टर, प्रति कट्ठा कीमत और होम-लोन EMI कैलकुलेटर।", "کٹھا، بیگھا، ڈسمل اور مربع فٹ کا مفت زمین یونٹ کنورٹر اور ہوم لون EMI کیلکولیٹر۔")],
    contact: [null, L3(lang, "Contact " + brand + ", Simri Bakhtiyarpur, Saharsa, Bihar. Call, WhatsApp or book a free meeting.", brand + " से संपर्क करें, सिमरी बख्तियारपुर, सहरसा। कॉल, व्हाट्सऐप या मुफ़्त मीटिंग बुक करें।", brand + " سے رابطہ کریں، سمری بختیار پور، سہرسا۔ کال، واٹس ایپ یا مفت میٹنگ بک کریں۔")],
  };
  return { PD, brand, li };
}
export const pagePath = (lang, name, slug) => "/" + lang + (name === "home" ? "" : "/" + (slug ? name + "/" + slug : name));

export function buildMetadata({ name, lang, settings, property, slug, imageUrl }) {
  const { PD, brand, li } = texts(lang);
  const key = name === "home" ? "" : name === "properties" ? "buy" : name;
  let title, desc;
  if (property) {
    title = pickLang(property.title, lang) + " – " + catName(property.category, lang) + " · " + property.locality + ", " + property.block + " | " + brand;
    desc = pickLang(property.title, lang) + ": " + catName(property.category, lang) + " in " + property.locality + ", " + property.block + ", Saharsa. " + fmtINR(property.price) + (UNITS.includes(property.unit) ? " · " + property.area + " " + property.unit : "") + ". " + brand + ".";
  } else if (!key) { title = PD[""][0]; desc = PD[""][1]; }
  else { title = (PAGE_TITLES[key] ? trEn(PAGE_TITLES[key], lang) + " | " : "") + brand + " — " + BRAND_TAG[li]; desc = (PD[key] && PD[key][1]) || pickLang(T.heroSub, lang); }
  const path = pagePath(lang, property ? "property" : name, property ? slug : "");
  const languages = {};
  LANGS.forEach((l) => { languages[l] = SITE_URL + pagePath(l, property ? "property" : name, property ? slug : ""); });
  languages["x-default"] = SITE_URL + pagePath("en", property ? "property" : name, property ? slug : "");
  const image = imageUrl || SITE_URL + "/og.jpg";
  const noindex = NOINDEX.includes(key);
  return {
    metadataBase: new URL(SITE_URL),
    title, description: desc, applicationName: brand, publisher: "EARTHIX PROPERTY", creator: "EARTHIX PROPERTY", authors: [{ name: "EARTHIX PROPERTY", url: SITE_URL + "/" }],
    keywords: "earthix, earthix property, earthixproperty, earthix property saharsa, earthix saharsa, earthix real estate, earthix property dealer, property dealer in saharsa, land for sale in saharsa, plot in saharsa, zameen saharsa, saharsa property, simri bakhtiyarpur property, abuzar gaffari earthix".split(", "),
    alternates: { canonical: SITE_URL + path, languages },
    robots: noindex ? { index: false, follow: false } : { index: true, follow: true, "max-image-preview": "large" },
    openGraph: { title, description: desc, url: SITE_URL + path, siteName: brand, type: property ? "article" : "website", locale: OG_LOCALE[lang], images: [{ url: image, width: 1200, height: 630, alt: brand }] },
    twitter: { card: "summary_large_image", title, description: desc, images: [image] },
    icons: { icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }], apple: "/icons/apple-touch-icon.png" },
  };
}

// LocalBusiness: EARTHIX PROPERTY is an independent business (not a co-brand). Founders: Abuzar Gaffari and Abu Faiz.
export function localBusinessLd(settings = {}) {
  const so = settings.socials || {};
  return {
    "@context": "https://schema.org", "@type": ["LocalBusiness", "RealEstateAgent"],
    "@id": SITE_URL + "/#business", name: "EARTHIX PROPERTY",
    legalName: "EARTHIX PROPERTY", alternateName: [BRAND[1], BRAND[2], "Earthix Property", "Earthix", "EarthixProperty", "Earthix Properties", "Earthix Property Saharsa", "Earthix Saharsa", "Earth Ix Property", "Earthix Real Estate"],
    url: SITE_URL + "/", logo: SITE_URL + "/icons/icon-512.png", image: SITE_URL + "/og.jpg",
    email: settings.email || EMAIL, telephone: "+91" + ((settings.phones && settings.phones[0]) || PHONES[0]),
    openingHours: "Mo-Sa 10:00-18:00", priceRange: "\u20B9\u20B9",
    founder: [{ "@type": "Person", name: "Abuzar Gaffari" }, { "@type": "Person", name: "Abu Faiz" }],
    address: { "@type": "PostalAddress", streetAddress: "Near Madni Jama Masjid, Haque House, MJQV+9V2", addressLocality: "Kusmhi, Sarbela, Teliyahat", addressRegion: "Bihar", postalCode: "852127", addressCountry: "IN" },
    areaServed: [{ "@type": "AdministrativeArea", name: "Saharsa district, Bihar" }].concat(BLOCKS.map((b) => ({ "@type": "AdministrativeArea", name: b + ", Saharsa, Bihar" }))),
    knowsAbout: ["Farmland in Saharsa", "Plots in Saharsa", "Road-touch land", "Houses for sale in Saharsa", "Shops for sale in Saharsa"],
    sameAs: [so.facebook, so.instagram, so.youtube].filter(Boolean),
  };
}
export function websiteLd() {
  return { "@context": "https://schema.org", "@type": "WebSite", name: "EARTHIX PROPERTY", alternateName: [BRAND[1], BRAND[2], "Earthix", "EarthixProperty", "Earthix Property"], url: SITE_URL + "/", inLanguage: ["en", "hi", "ur"] };
}
export function propertyLd({ property, lang, imageUrl }) {
  const brand = BRAND[LANG_IDX[lang] ?? 0];
  return {
    "@context": "https://schema.org", "@type": "RealEstateListing",
    name: pickLang(property.title, lang), url: SITE_URL + pagePath(lang, "property", property.slug),
    description: pickLang(property.title, lang) + " - " + catName(property.category, lang) + " in " + property.locality + ", " + property.block + ", Saharsa, Bihar.",
    ...(imageUrl ? { image: imageUrl } : {}),
    offers: { "@type": "Offer", price: Number(property.price) || undefined, priceCurrency: "INR", availability: "https://schema.org/InStock" },
    contentLocation: { "@type": "Place", name: property.locality + ", " + property.block + ", Saharsa, Bihar", address: { "@type": "PostalAddress", addressLocality: property.locality, addressRegion: "Bihar", addressCountry: "IN" } },
    provider: { "@type": "RealEstateAgent", name: "EARTHIX PROPERTY", url: SITE_URL + "/" },
    broker: { "@type": "RealEstateAgent", name: brand },
  };
}
export function faqLd() {
  return { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQS.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
}
