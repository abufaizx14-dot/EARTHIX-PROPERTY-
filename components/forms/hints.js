import { LANG_IDX } from "@/lib/app/constants";
import { LANG_NOW } from "@/lib/i18n";

// Small shared bits of the request forms, kept apart so public pages do not load the whole forms code.
const HOME_ACTIVE = { v: true };

const same = (s) => [s, s, s];

const EX = {
  name: ["e.g. Rahul Kumar", "जैसे: राहुल कुमार", "مثال: راہل کمار"], mobile: same("e.g. 9876543210"), email: same("e.g. rahul@gmail.com"),
  price: ["e.g. 2600000 (₹26 lakh)", "जैसे: 2600000 (₹26 लाख)", "مثال: 2600000 (₹26 لاکھ)"],
  budget: ["e.g. 3000000 (₹30 lakh)", "जैसे: 3000000 (₹30 लाख)", "مثال: 3000000 (₹30 لاکھ)"],
  notes: ["e.g. Corner plot, 40 ft road, papers ready", "जैसे: कोने का प्लॉट, 40 फ़ीट सड़क, कागज़ तैयार", "مثال: کونے کا پلاٹ، 40 فٹ سڑک، کاغذات تیار"],
  need: ["e.g. Road-touch plot near Kahara, clear papers", "जैसे: कहारा के पास रोड-टच प्लॉट, साफ़ कागज़", "مثال: کہارا کے قریب روڈ ٹچ پلاٹ، صاف کاغذات"],
  msg: ["e.g. I want to know the price of land near Salkhua", "जैसे: सालखुआ के पास ज़मीन का भाव जानना है", "مثال: سالتھوا کے قریب زمین کا بھاؤ جاننا ہے"],
  reqid: same("e.g. REQ-LX4K2P"), otp: same("e.g. 123456"), cap: same("e.g. 9"), area: same("e.g. 6"), minarea: same("e.g. 2"),
  maxp: same("e.g. 3000000"), amt: same("e.g. 2500000"), rate: same("e.g. 9"), yrs: same("e.g. 15"), down: same("e.g. 20"),
};

const HINT = {
  mobile: ["10-digit mobile number. We call or WhatsApp only on this number.", "10 अंकों का मोबाइल नंबर। हम इसी नंबर पर कॉल या व्हाट्सऐप करेंगे।", "10 ہندسوں کا موبائل نمبر۔ ہم اسی نمبر پر کال یا واٹس ایپ کریں گے۔"],
  area: ["Type a number, then pick the unit. Example: 6 Katha, 4 Acre or 980 Sq ft.", "संख्या लिखें, फिर इकाई चुनें। जैसे: 6 कट्ठा, 4 एकड़ या 980 वर्ग फुट।", "عدد لکھیں، پھر اکائی منتخب کریں۔ مثال: 6 کٹھا، 4 ایکڑ یا 980 مربع فٹ۔"],
  price: ["Your expected selling price in rupees, digits only.", "आपकी अपेक्षित बिक्री कीमत रुपये में, सिर्फ़ अंक।", "آپ کی متوقع فروخت کی قیمت روپے میں، صرف ہندسے۔"],
  budget: ["The most you can spend, in rupees, digits only.", "आप ज़्यादा से ज़्यादा कितना खर्च कर सकते हैं, रुपये में, सिर्फ़ अंक।", "آپ زیادہ سے زیادہ کتنا خرچ کر سکتے ہیں، روپے میں، صرف ہندسے۔"],
  notes: ["Anything that helps us: road, corner plot, papers, urgency.", "जो भी हमारी मदद करे: सड़क, कोने का प्लॉट, कागज़, जल्दी।", "جو بھی ہماری مدد کرے: سڑک، کونے کا پلاٹ، کاغذات، جلدی۔"],
  need: ["Anything special you want: road width, water, near market or school.", "कोई ख़ास ज़रूरत: सड़क की चौड़ाई, पानी, बाज़ार या स्कूल के पास।", "کوئی خاص ضرورت: سڑک کی چوڑائی، پانی، بازار یا اسکول کے قریب۔"],
  msg: ["Tell us what you want to know. We reply on your mobile number.", "बताइए आप क्या जानना चाहते हैं। हम आपके मोबाइल पर जवाब देंगे।", "بتائیے آپ کیا جاننا چاہتے ہیں۔ ہم آپ کے موبائل پر جواب دیں گے۔"],
  date: ["Pick a working day, Monday to Saturday.", "कार्य दिवस चुनें, सोमवार से शनिवार।", "کام کا دن منتخب کریں، پیر سے ہفتہ۔"],
  cap: ["A quick check that you are a person, not a robot.", "यह जाँच कि आप इंसान हैं, रोबोट नहीं।", "یہ جانچ کہ آپ انسان ہیں، روبوٹ نہیں۔"],
  reqid: ["The ID shown after you sent a request or booked a meeting.", "अनुरोध भेजने या मीटिंग बुक करने के बाद दिखा ID।", "درخواست بھیجنے یا میٹنگ بک کرنے کے بعد دکھایا گیا ID۔"],
};

const ex = (k) => (EX[k] || [""])[LANG_IDX[LANG_NOW.v] ?? 0];

const hint = (k) => (HINT[k] || [""])[LANG_IDX[LANG_NOW.v] ?? 0];

const BUY_LAST = { f: null };

export { BUY_LAST, EX, HINT, HOME_ACTIVE, ex, hint, same };
