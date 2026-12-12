# SEO guide: "earthix", "earthixproperty", "earthix property" search par site aaye

Code mein jo ho chuka hai:
- Title, description, keywords aur structured data (Organization + WebSite) mein naam ke sab roop: Earthix, Earthix Property, EarthixProperty, Earthix Properties, Earthix Saharsa, Earthix Real Estate (+ Hindi/Urdu naam).
- Home description mein pehli line: "Earthix Property (also searched as Earthix or EarthixProperty)".
- Har page ka alag title/description/canonical, hreflang (en/hi/ur), sitemap.xml, robots.txt, share image `public/og.jpg` (1200x630), `public/llms.txt` (AI search ke liye).
- Logo 237 KB se 33 KB: page tez, Google ko speed score achha.

Google ko pata chalne ke liye ye 6 kaam tumhe karne hain (code se nahi hote):
1. **Google Search Console** kholo, site add karo (Domain property), DNS TXT se verify karo, phir Sitemaps mein `https://<tumhara-domain>/sitemap.xml` daalo. "URL Inspection" mein home page daal ke "Request indexing" dabao.
2. **Bing Webmaster Tools** mein Search Console se import karo (ek click).
3. **Google Business Profile** banao: naam exactly "Earthix Property", category "Real estate agency", address wahi jo site ke Contact page par hai, phone wahi. Ye "earthix" search par map aur card dilata hai. Sabse zyada asar isi ka hai.
4. Facebook / Instagram / YouTube pages ka naam bhi "Earthix Property" rakho aur Admin > Settings mein unke links daalo (structured data `sameAs` mein jaate hain).
5. Domain: `earthixproperty.com` / `earthix.in` jaisa naam ho aur dono ek hi site par redirect ho. `NEXT_PUBLIC_SITE_URL` env mein wahi final domain daalo.
6. Kuch jagah (WhatsApp status, directories, local listing sites) par site ka link daalo. Naye brand ko ranking mein 2-8 hafte lag sakte hain, koi bhi guarantee nahi de sakta.

Dhyan: single-file CODE.jsx mein URL "#" wala hai, Google "#" ke baad ka hissa nahi dekhta, isliye asli SEO ke liye zip (Next.js) wali site hi deploy karo.
