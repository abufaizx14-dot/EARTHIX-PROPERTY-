# Round 54
- GTmetrix check (57 %, TBT 821 ms): PwaInstall and ErrorWatch now start only when the browser is idle, so there is less JavaScript work while the page loads.
- Not a code bug: GTmetrix tests from Seattle (far from the server, TTFB 716 ms) and Google PageSpeed uses a different simulation, so the two scores are never equal. Biggest remaining costs are the shared JavaScript bundle (~390 KB) and the HTML data (~335 KB).

# Round 53
- Image delivery: cards now ask for the right size (new 360 px variant + tighter `sizes` on deal, category and placement cards), so phones download smaller pictures.
- Hydration: OfflineBanner no longer reads navigator.onLine during the first render (server and browser now render the same first HTML).
- NOT fixable from code: React #418 (text) may also come from Cloudflare rewriting the HTML - turn OFF Email Address Obfuscation, Rocket Loader and Auto Minify (HTML) in Cloudflare > Speed / Scrape Shield. Slow first byte (2 s) is server/DB time; smart placement and stale-while-revalidate are already on.

# Round 52
- FIXED Subscribe "Could not send (code L3 is not defined)": the thank-you message used L3 without importing it, so the page crashed AFTER the server had accepted the email. Import added. (The server side was fine.)

# Round 51
- Google search / browser-tab icon: the FULL logo (emblem + EARTHIX PROPERTY banner) now sits fully inside the circle on a dark background (source file logo.webp is only 256px, a bigger original gives a sharper icon): /favicon.ico (16-96px) and /icons/favicon-48/96/192.png, emblem fills the circle Google crops to. Declared in the page head.

# Round 50
- CSP: 'unsafe-inline' removed from script-src. Every page request now gets a fresh nonce (middleware.js + lib/csp.js); Next.js stamps it on its scripts and layout.js on the font script. style-src keeps 'unsafe-inline' (React inline styles).
- Emergency switch: Cloudflare variable CSP_RELAXED=1 brings the old relaxed script policy back (no code change).

# Round 49
- Speed: Worker placement "smart" (closer to Supabase, lower first-byte time); public data served stale-while-revalidate (visitor never waits for the 4 DB reads after the first one); uploaded pictures are sent in phone sizes (/api/media/x.webp?w=480|720|960 through the Cloudflare Images binding, original file if that fails) with srcset + matching hero preload.
- Accessibility: hero timeline buttons are 24px wide x 24px tall (touch-target rule).
- Layout: footer logo and property thumbnails now have width/height.
- Console error React #418 (hydration): the "x weeks ago" text of reviews is now written after load (clock dependent). If the error stays, turn off Cloudflare Email Address Obfuscation, Rocket Loader and Auto Minify (HTML).

# Round 48
- FIXED: uploaded Hero card photo/video vanished after refresh. Cause (Round 42): the server sends uploaded files as short /api/media/... addresses, but the hero card only accepted https: and data:image, so it dropped them and showed the default picture. Now /api/media/ is accepted.
- Subscribe/forms: the error now always shows what went wrong in brackets (code or short reason).

# Round 47
- Logo: new /logo-72.webp for the 36px header logo (was 96px file -> PageSpeed "image larger than needed").
- Admin save: every change is now sent to the server (no longer skipped if first load was slow), auto-retry 2x, flush when the tab is hidden, and a clear toast: "Saved on the server" or the real reason it failed. Admin loading no longer fails completely if one optional table errors.
- Subscribe/forms: when the server answer is not JSON the error now shows (code httpNNN); DB key/permission/table problems show code badkey/perm/notable.

# Round 46
- Console 404 fix: images no longer use /_next/image (not available on Cloudflare); plain <img> everywhere.
- Accessibility: hero timeline buttons now 24px touch area; outline buttons (Browse properties) AA contrast.
- Security: Content-Security-Policy is now ENFORCED (+upgrade-insecure-requests); HSTS 2 years + includeSubDomains (no preload); http->https 308 redirect in middleware.
- After deploy test: forms, Turnstile, map, videos, admin. Also enable Cloudflare SSL/TLS > Edge Certificates > Always Use HTTPS.

# Round 45
- Admin Overview: new "Manage everything" hub - every admin job in 5 groups (Leads, Catalogue, Website look, Website words, System). Each card opens the right tab; Website cards open the exact Content section (Hero card, Banner slides, Category photos, Website text, Shayari, Meeting lists).
- Website Editor menu card is brighter (follows the theme colour set in Admin > Brand).

# Round 44
- Admin menu: bottom of the menu is now three cards - Website Editor (opens Admin > Website > Content), View Website, Log out (red). On website pages an signed-in admin sees Admin panel + Log out cards.
- Admin login now opens the admin panel with a full page load, so the new sign-in is seen at once and the public website is not shown instead.

# Round 43
- Removed the "Sample listing" and "Illustrative image" tags from property cards and the property page photo.
- Showcase row: first card now starts 16px from the left edge (same as the gap between two cards). Scroll-snap used to push it to the edge.

# Round 42 (v42) - PageSpeed round 2
- Uploaded pictures/videos no longer sit inside the page HTML (it was ~2 MB). They are served as cached files from /api/media/<hash>.<ext> (lib/mediaStrip.js, app/api/media/[name]/route.js). Admin pages still receive the original data and load full settings from the database.
- First hero picture is preloaded (LCP).
- Logo: small 96px copy (/logo-96.webp) for header-size use instead of the 256px file.
- Contrast: top bar, language buttons, card price/area, section pills, review sort labels, newsletter button, Book a Meeting button, CTA buttons now use --a11y-d (theme colour darkened, 7:1 or better on any hue).
- Touch targets: carousel dots and review rating bars now have a 24px+ hit area.
- Box-shadow glow animations (edge glow, CTA glow) replaced/removed so they do not repaint on the main thread.
- Google data: property page now has a BreadcrumbList (Home > Properties > listing), the listing always carries an image and the offer URL; share/search image is only a real https address (an uploaded data: picture is never used).
- Forms: when sending fails the site now shows a short reason code, e.g. "Could not send. Please try again. (code 42501)", and a clear message if the server secret is missing. Server logs the real error.
- Not changed: Google Fonts (still from Google), Cloudflare Web Analytics beacon (turn it off in Cloudflare dashboard if you do not need it), 54 KiB CSS file, Next.js own JS.

# Round 41 (v41)
- Logo icon: on the home page it opens the big logo; on every other page it goes to Home.
- Newsletter: button disabled while sending, clear green success line, errors shown as alert, email trimmed.

# Round 40 (v40) - PageSpeed fixes + Website text editor
- Illustrated card images are static files (/scenes/*.svg, cached 1 year); home HTML no longer carries ~2 MB inline data URLs.
- Cloudflare Turnstile loads only near viewport; Google Map in footer loads on tap.
- CSP allows Cloudflare Web Analytics beacon.
- Fixed invalid ARIA (role=listitem on links); removed opacity-0 entrance animations; deferred a forced reflow in Reviews.
- Darker text colours for low-contrast labels.
- Admin > Content > Website text: edit any site text/heading in en/hi/ur, with reset.

## Round 39 (v39)
- NEW Admin > Website > Placements: choose where properties appear. Pick pages (one or many) and a position (top / bottom of any page, or inside Home after Categories / Showcase / Reviews), Grid or Slider, Small / Medium / Large cards, and the properties (hand-picked with up/down order, or Latest added, or Featured). Live preview for phone and desktop width. Saved in settings.placements (existing site_json row), no SQL change.
- "Automatic spots" switches: new properties no longer have to appear by themselves in the home "Top picks" strip and "Showcase" row. Default stays ON so nothing changes until the admin turns them off.
- Hero slide pipeline: numbered gold timeline (01 ━━ ━━ 08) with tap-friendly segments and a diamond marker on the current slide.
- Footer: phone is back to the original light look; desktop keeps the 3-column layout but on a white background.
- New files: lib/app/placements.js, components/home/Placements.jsx, components/admin/AdminPlacements.jsx.

## Round 38 (v38)
- Stat strip: "Admin-verified" box is back (4 boxes). It shows a real count when listings are verified, otherwise a check mark, never an invented number. Strip and search card now have a 16 px gutter on phones so box edges are no longer cut at the screen side.
- Hero banner slide pipeline: the old dots became big white blobs on phones (tap-padding bug). Now a glass capsule with thin segments and a gold active segment; tap area is an invisible ::before. Same fix for the other dots (.dots, .sdots).
- Footer redesigned: royal dark-ink footer, desktop 3 columns (brand + social | Properties + Company | Contact with tel/mail links and Get Directions button), bottom bar with copyright left and legal links right; stacked on phone.

## Round 37 (v37)
- Sell / Buy / Rent progress pipeline redesigned: gold progress ring, gold-rimmed medallion steps joined by lines that fill as fields are done, glowing current step, check mark when done. Same props and accessibility (role=progressbar).
- Google title/description: home title is now "Earthix Property | Premium Land, Plots & Homes in Saharsa" (no "dealer" word) with a clean English description (Hindi and Urdu versions too). Removed the "Zameen, Plot, Ghar, Dukan" suffix.
- Footer contact block is marked data-nosnippet and has spaces between phone, email and address, so Google cannot glue them into the snippet.
- New 1200x630 royal share card public/og-earthix.jpg (also copied to og.jpg). og:image, twitter:image (summary_large_image), JSON-LD image all point to it; new file name makes WhatsApp/Facebook/Google drop the old cached picture.
- BUG FIX: fallback domain in lib/app/constants.js was "eartixproperty.in" (typo, missing h). It is used for canonical/og/sitemap when NEXT_PUBLIC_SITE_URL is not set. Now "earthixproperty.in". Please also set NEXT_PUBLIC_SITE_URL=https://earthixproperty.in in Cloudflare build variables.

## Round 36 - hero strip and Tools studio
- Hero: the 3 trust boxes (100% private / Transparent commission / Admin-verified listings) are now one glass strip inside the card, flush at its bottom edge on every width.
- Tools page redesigned as a royal "studio": ink and gold header cards, tabs on phone and two cards side by side on desktop. Unit converter: big value box, unit chips, Sq ft featured, result grid. EMI: amount, rate and years with sliders, amount in words, EMI result panel with principal / interest donut and total payable. (new file components/tools/ToolsStudio.jsx)

## Round 35 - your three decisions
- Verified only on real listings, "Sample listing" tag on samples, admin "Sample listing" tick; calendar without invented Filling fast / Full; only WhatsApp icon unless a real URL is saved; card verified logo made small. Details in AUDIT-v35.md.

## Round 34 - PageSpeed, trust and accessibility (see AUDIT-v34.md)
- Hero and banner sliders load only the first picture first; fonts no longer block the first paint and unused fonts are gone; photo srcset; real counter numbers in HTML; footer Admin link removed; HSTS, COOP and CSP Report-Only; llms.txt fixed; 48 px tap targets, darker orange for contrast, smaller cookie card, distinct link labels.

## Round 32-33 - Cloudflare Error 1102 on admin login
- Admin pages no longer render the whole public property/review list on the server (middleware marks admin requests, layout sends only settings and locations). Admin loads its own data in the browser, so the server work per admin request is much smaller.
- Installed app / PWA "Application error": after a new deploy old tabs and the installed app hold old script names. New `lib/app/reload.js` + `app/global-error.js` + page `error.js` + AppShell listeners reload once quietly (max 1 per minute, no loop) and clear the old Earthix cache.
- `sw.js` (earthix-v3): a page request that gets a server error (5xx such as 1102) or no answer is retried 2 more times before anything is shown; installed app checks for a new service worker every time it is opened.
- If 1102 still shows: Cloudflare Free allows only about 10 ms CPU per request; the Workers Paid plan ($5/month) raises it to 30 s and is the full fix.

# Round 31 (2026-12-13): the website menu is the admin menu

- The extra purple "Menu" button and the separate admin drawer from Round 28 are removed. The menu is the same burger menu as the website (same look). While the admin is open it shows the **admin sections** (Overview, Requests, Enquiries, Meetings, Properties, Reviews, Locations, Brand & Logo, Founder, Content, Messages, Settings, Backup, with counts for new items) instead of the website links, then the language switch, **Logout**, and as the very last button **Back to website**. Choosing a section opens it and closes the menu. Outside the admin the menu is unchanged.
- On desktop the burger is shown inside the admin and the website links in the header are hidden there, so only admin content is on screen.
- Technical: `AdmPublish` in `Admin.jsx` hands the section list to the menu (`window.__pmAdm`, event `pm-adm-sync`), `Header.jsx` reads it.

# Round 30 (2026-12-13): welcome card once, Urdu keeps the same layout, cookie card

- **Welcome / meeting card shows once per visit.** It used to come back every time the visitor returned to the home page. It is now remembered for the browser tab (`earthix_property_welcome_seen`), so going to another page and back never shows it again. A new visit shows it again.
- **Urdu no longer breaks the layout.** The page used to mirror completely in Urdu (logo, icons, menu, arrows all swapped sides). Now the page structure is identical in English, Hindi and Urdu (logo left, menu right, icons in the same places); only the Urdu text itself reads right to left (CSS on `html[lang=ur]`). Numbers, mobile and email fields stay left to right. The meeting calendar no longer mirrors either.
- **Cookie card.** Only two equal buttons now: **Reject all** and **Accept all** (the extra "Choose" button is gone; detailed settings stay in the footer "Privacy settings"). If nobody answers for **30 seconds** the card closes by itself and counts as Reject all (choice saved as "timeout", nothing optional is stored), with a thin timer line at the bottom. The timer uses a real clock time, so it also closes on time on phones that pause timers in the background.

# Round 29 (2026-12-12): centre Done card, Save where you work, categories, admin login lands in the dashboard

- **Centre "Done" card.** Every action in the admin (save content, save property, status change, hide, delete, photo saved and so on) now shows a card in the middle of the screen: animated green tick, "Done" and what happened, with an OK button (closes by itself in 3 seconds, or Esc/Enter/tap outside). A problem shows an amber "Please check" card with the reason and stays longer. Outside the admin the small toast is unchanged.
- **Save button where you are.** The Save button in Content, Property, Brand, Founder and Settings is now a bar that stays at the bottom of the screen while you scroll, so you never hunt for it at the end of a long page.
- **Categories.** Content is split into 5 chips: Hero card, Banner slides, Category photos, Shayari, Meeting lists (with counts), one topic at a time. The property form has numbered sections: 1 Basic details, 2 Price and listing, 3 Main photo, 4 More photos, videos and map.
- **Admin login.** Entering the admin email on the normal Login page now goes to the admin login instead of the website; an admin who is already logged in and opens Login is sent to the dashboard. The Install pill and WhatsApp button are hidden inside the admin so they do not cover the Save bar.

# Round 28 (2026-12-12): admin redone (menu drawer, drag-and-drop photo pipeline, tidy cards), PWA name and splash

- **Admin menu on the right.** A purple "Menu" button (with a red count of new requests and enquiries) opens a right-side drawer with every section grouped (Overview, Leads, Catalogue, Website, System), icons, the open section highlighted, close X, Esc and tap-outside, and Logout at the bottom. The old row of chips is gone.
- **Photo flow.** New drag-and-drop box (`components/admin/ImgDrop.jsx`) for the property main photo, the property gallery and every picture in Brand, Founder and Content: drop or choose, see thumbnails (over 2 MB is marked red), press **Save**, a 3-step pipeline (Reading, Compressing, Saving) with a progress bar runs, then **Done** shows "291 KB to 69 KB". Image links are still possible behind "Use an image link instead". A saved photo shows a small preview instead of a huge text code.
- **Tidy cards.** Smaller headings and hints, section dividers, category photos in a 2-up grid, gallery as a square grid, one sticky title bar.
- **PWA.** Installed name is now the full "Earthix Property" (name and short name; iPhone too). Splash background is white (it was brown) and the theme colour is white. New icons: white glass background with the logo filling about 86 percent. Service worker version bumped so phones fetch the new icons; uninstall and reinstall the app once to see the new icon and splash.
- **"Risks may exist".** This is the phone's own (Xiaomi, Redmi, Poco, Oppo, Vivo) scan of any app not from a store; a website cannot switch it off. The install sheet now says so in 3 languages, and `PLAY-STORE.md` explains the real fix (Trusted Web Activity through PWABuilder and the Play Store).

# Round 27 (2026-12-12): tap the logo to see it

- Tapping the logo mark in the header (and footer) now opens a full-screen frosted viewer with the big logo, the brand name and tagline, a close (X) button and a "Go to home" button. It also closes with Esc or a tap outside, and page scroll is locked while open. The name next to the logo still goes to the home page. Works in English, Hindi and Urdu.

# Round 26 (2026-12-12): property cards made compact

- Property cards on phones were too tall (square photo, empty space under the More button). Photo is now 16:10, card width 78% (max 300 px), smaller title/padding, and cards no longer stretch to the height of a neighbour. Video-tour cards keep their own ratio. Card height on a phone: about 355 px (was about 830 px in the screenshot).

# Round 25 (2026-12-12): 2 MB photo limit with strong compression, one-page forms with luxury progress pipeline

- **Photo limit + compression.** Every admin photo upload (property main photo, gallery of up to 12, brand, founder, hero and category images) now refuses a file above **2 MB** with a clear message. Accepted photos are squeezed to the smallest practical size: WebP when the browser supports it (JPEG otherwise), starting at 1280 px and stepping the size and quality down until the picture is about 60 KB (main photo 90 KB, hero 110 KB). A toast shows the result, for example "1.8 MB → 52 KB". Logos with transparency stay PNG. Shared code: `smartImage()` in `lib/app/image.js`.
- **Forms are one page now.** Sell, Buy requirement and Rent no longer have Next/Back. "Your details" and "Property details" sit on one page; on Submit every missing field is shown at once. The consent panel still appears last, as before.
- **Luxury progress pipeline.** A dark-ink and champagne-gold card above the form: live percentage, glowing gold bar and three nodes (Your details, Property, Ready). It fills as the person types. Works at 320 px to desktop, has ARIA progressbar and respects reduced-motion.
- Tests: new unit test; browser-tested on phone, 320 px and desktop (CODE.jsx). The zip itself was only syntax-checked.

# Round 24 (2026-12-12): close (X) buttons that vanished on wide screens, login without tick box

- **Close (X) button fixed at the root.** All close buttons shared the class of the menu button, and on screens 1080 px and wider that class is hidden. So on a tablet, a laptop or a phone in "desktop site" mode the X of the welcome card (the side popup), the review box, the info sheet and others was invisible or dead. Every close button now has its own class `xbtn`: always shown, 38-40 px round, touch-safe. Tested by tapping/clicking the X of the welcome card and the meeting popup on phone, tablet-landscape, desktop and phone-in-desktop-mode.
- **Login:** the "I agree" tick box is removed. A short line under the form says that continuing means agreeing to the Terms and Privacy notice and that the email is used only to log in (Hindi/Urdu too).

---

# Round 23 (2026-12-12): admin login lock, "Earthix Property" in the cookie list

- **Admin login = email + password with a strict lock**, per admin email: 3 wrong tries -> locked 30 min -> 1 try -> locked 1 hour -> 1 try -> locked 24 hours -> 1 try -> 24 hours again (repeats). A correct password clears it. While locked even the correct password is refused. The screen shows a red lock card with a live countdown, the fields are disabled, and after a lock it says "You have 1 try". Unknown emails are counted the same way, so the answer never tells which emails are admins.
- **Zip (server-side, cannot be skipped from the browser):** `app/api/admin/login/route.js` checks the password on the server; the counting is done by the database (`supabase/patch-2026-12-12-admin-guard.sql`, table `admin_login_guard`, locked tables, no browser access). The browser no longer calls the password endpoint. **To switch on: run the SQL patch.** Optional second layer: Supabase Dashboard > Authentication > Hooks > "Password verification attempt" > `public.hook_password_verification_attempt` (blocks even direct calls to Supabase; available on some Supabase plans only).
- **Single-file CODE.jsx:** same rule and same screen, counted on the device (clearing browser data clears it). The real lock there is the database patch + hook above. Demo mode (no Supabase) now also uses email + password (demo: admin@earthixproperty.demo / Admin@12345) instead of mobile + password + OTP.
- Unit tests for the exact sequence (30 min, 1 hour, 24 hours, 24 hours) and for the SQL numbers: `npm test` (19 checks).
- **Storage names** in the Cookies list now read `earthix_property_*` (consent, lang, saved, helpful, rv_last, session, db_v3, admin_guard). Older `pm_*` / `earthix_*` values are moved across once.
- PWA sheet text says "Earthix Property icon".

---

# Round 22 (2026-12-12): one heading per page, small logo, brand SEO, tests and error alerts

- **One h1 per page.** In the single-file app the hidden home page no longer counts as a second heading (aria-hidden + inert). Checked on 23 pages, phone and desktop.
- **Logo 237 KB -> 33 KB** (256 px WebP, still sharp at the sizes it is shown). The single file is also 280 KB lighter.
- **SEO for the brand name.** Earthix / EarthixProperty / Earthix Property / Earthix Saharsa etc. in titles, description, keywords, Organization + WebSite structured data (`alternateName`), 1200x630 share image `public/og.jpg` (large Twitter/WhatsApp card), `public/llms.txt`, author/publisher tags. See `SEO-GUIDE.md` for the Search Console / Google Business Profile steps that only the owner can do.
- **Error alerts.** Browser errors go to `/api/log` -> Cloudflare log line `[client-error]` (message + page path only: no query, no IP, no form data; max 5 per visit). Set a Cloudflare Workers Logs alert on that text. Uptime monitor: point it at `GET /api/health` (503 when Supabase is down).
- **Tests.** `npm test` = 14 checks in 1 second (mobile/e-mail rules, DPDP consent proof, error-report cleaning, PWA manifest + icons, service worker rules, logo size, brand names, no service_role key in browser code, consent not in the form's first step, 6 OTP boxes). `npm run test:e2e` = browser smoke test on a running site (every page: status, no sideways scroll, one h1; consent panel at Send; no JS errors; health, manifest, service worker). Form validation moved to `lib/validate.js` so tests can load it.

---

# Round 21 (2026-12-12): app install button (PWA), safety headers, error page

- **Install app button**, bottom-left, small iPhone-look glass pill (phone icon with an arrow, "Install / App"). Shows only after the privacy bar is answered, after a short pause. Android / Chrome / Edge: one tap opens the browser's own install box. iPhone / iPad: Apple gives websites no install box, so it opens a sheet with the 3 taps (Share, Add to Home Screen, Add). The little x hides it for 14 days (remembered only if the person allowed preferences). Hidden once the app is installed.
- **Real PWA files:** `public/manifest.webmanifest`, `public/sw.js`, `public/offline.html`, icons in `public/icons/` (192, 512, maskable, Apple 180), manifest + Apple meta tags in the layout, `middleware.js` lets these files through. The service worker keeps only site files (scripts, fonts, images, icons). It never keeps pages, forms, API answers or the admin, so no personal data is stored there.
- **Safety headers** (nosniff, referrer policy, frame, permissions) in `next.config.js` and `public/_headers`. Strict Content-Security-Policy is not added yet: it needs a test run with Turnstile, Google fonts, maps and Supabase, otherwise it can break forms.
- **Page error screen** `app/[locale]/error.js` instead of a blank page. Favicon / Apple icon now use the small PNG icons, not the 237 KB logo.
- To test install: deploy on https, open on Android Chrome (button appears; Chrome needs the manifest + service worker + https). On iPhone use Safari.

---

# Round 20 (2026-12-12): glass cookie card, old brand name removed from storage

- **Cookie / privacy card** is now frosted transparent white glass with a champagne-gold edge, dark ink text and a dark-and-gold main button (bar and "Your privacy choices" panel). The on/off switch in the panel was squashed by a global checkbox rule: fixed.
- **"Property Milan" was only a leftover technical name** (storage names `propertymilan_db_v3`, `pm_consent`, `pm_lang` ... shown on the Cookies page, and the backup file name). All renamed to Earthix names (`earthix_property_db_v3`, `earthix_property_consent`, `earthix_property_lang`, `earthix_property_saved`, `earthix_property_helpful`, `earthix_property_rv_last`, `earthix_property_session`, backup `earthix-property-backup.json`). Old values are moved across once on first load, so nobody loses saved data or login.

---

# Round 19 (2026-12-12): consent at the last step, 6-box OTP, popup close button

- **Consent is the LAST step.** The tick box is gone from the first step of every form (Sell, Buy, Rent, Enquiry, Meeting, Contact, Newsletter). The person fills the form, presses Submit, and only when everything is valid a "Last step: your consent" panel replaces the button: 18+ tick, what data / why / how long / who sees it / rights (notice open), Back and "Agree and send". Nothing is sent until the box is ticked. If any field is edited, the panel closes so what is sent is what is on screen. Rent: consent first, then the email OTP.
- **OTP login = 6 boxes** (login page and the rent-owner OTP). Auto-advance, paste and SMS/email autofill of the whole code, backspace/arrows, numeric keyboard. Wrong code: boxes turn red, shake, a red cross draws, then boxes clear. Right code: boxes turn green, slide to the middle, become one green circle with a tick, then login continues. `OTP_LENGTH` in `lib/otp/index.js` must match the length set in Supabase (6 by default).
- **Meeting popup close (X).** Bigger 44px hit area, always above the popup content, touch-safe, heading never runs under it, welcome card can no longer sit over a popup. (Could not reproduce the failure in tests, so this is hardening: please tell me the phone model if it still fails.)
- **Layout.** Consent panel and OTP boxes tested at 320, 390 and 1280 px, no sideways scroll; buttons stack on phones.

---

# Round 18 (2026-12-11): purple glass request buttons, DPDP Act consent system

- **Purple glass buttons.** "Send Request" on every property card, the final "Submit" of the Sell / Buy / Rent forms, the Enquiry "Send Request" and the "Send my request" data-rights button are now dark and bright purple glass (class `btn-glass`, and `btn-req` on the card). Light sheen on the top half, bright violet edge and glow, a soft sweep on hover (off for reduced-motion), clear keyboard focus ring.
- **Consent first (DPDP Act 2023, Rules 2025).** The old bar closed itself after 6 seconds, which is not consent. New bar stays until the visitor answers: "Only necessary", "Choose", "Accept preferences", all equal. Nothing optional is written before the answer. Footer has **Privacy settings** to change or withdraw at any time. The welcome card now waits until the visitor has answered.
- **What is stored on the device.** Necessary: the consent record, the login session. Only with consent: language cookie, saved properties, "helpful" marks. Request, meeting and enquiry details are no longer kept on the phone (CODE.jsx kept them in the browser; that is fixed).
- **Forms.** One consent box everywhere (Sell, Buy, Rent, Enquiry, Meeting, Contact, Newsletter): unticked, says what data and why, 18+ line, link to the notice, how long it is kept, how to withdraw. The server refuses a form without consent and stores the notice version and its own timestamp.
- **Privacy Notice and Cookies page** rewritten in English, Hindi and Urdu (who we are, what, why, who sees it, how long, rights, children, security and breach, complaints). New page **Your data rights** (see, correct, erase, withdraw, complain, nominee).
- **Admin > Privacy requests** (zip only): list with days left, Download their data, Erase their data.
- **Database:** run `supabase/patch-2026-12-11-dpdp.sql` once (already in `schema.sql` for new projects). Adds consent columns, `data_requests`, and the admin functions export / erase / purge. See `DPDP-CHECKLIST.md` for what the owner must still do.

---

# Round 17 (2026-12-01): hero card first paint, premium look, slides banner width

- **Hero card shows its picture at once.** The default hero illustration was turned into an image file by script and decoded after the page painted, which showed a grey screen first. It is now drawn inline in the page (so it is in the very first paint, also in the server HTML); the waiting colour is a soft sky-to-earth gradient instead of grey, and there is no shimmer. Uploaded photos are preloaded at top priority. Files: `components/home/HeroCard.jsx` (`HeroPic`), `app/globals.css` (last block).
- **Premium hero card:** a rounded card (28px phone, 34px desktop) with a soft deep shadow and a fine light inner edge, a darker fade at the bottom for readable text, tighter heading, glass pill and chips.
- **Slides banner:** only about 4px of space on each side on phones (it was 20px), the hero card uses the same 4px, so both line up. On desktop both align with the page content width.

---

# Round 16 (2026-11-30): header, founder card, office address

- **Header:** new look. A slim brand-coloured bar on desktop (phone, hours, address, language switch), a taller main bar with the logo, links that show the current page with an accent underline, a "Book a Meeting" button and Login, and a soft shadow once you scroll. On phones: a round call button next to the menu button. Files: `components/layout/Header.jsx`, `app/globals.css` (last block).
- **Founder card:** the picture was a full-screen square; it is now a compact portrait card (about 210px wide on phones, 260px beside the message on desktop). File: `app/globals.css`.
- **Office address:** the default address is now "Near Madni Jama Masjid, Haque House, MJQV+9V2, Kusmhi, Sarbela, Teliyahat, Bihar 852127" in English, Hindi and Urdu (`lib/app/constants.js`), used by the footer, contact page, meeting pop-up, WhatsApp text, map and Google details (`lib/seo.js`). Sites still holding the previous default address switch to the new one automatically (`lib/app/store.js`).
- **Admin > Settings > "Office address and map":** change the address in 3 languages, the map pin (Plus Code or place name), an optional Google Maps link, with a live map preview and a test button. Leaving the link empty makes Get Directions follow the pin. Files: `components/admin/Admin.jsx` (`AddressPanel`), `components/layout/SocialMap.jsx`. After changing, press Save settings so everyone sees it.

---

# Round 15 (2026-11-29): menu, pop-up close button, home structure, smoothness

- **Menu (drawer)** rebuilt: it was only 210px wide. Now about 88% of the phone width (max 360px), rounded edge, sticky header with the brand name and a round close button, clear 58px rows with an icon tile, label and arrow, a highlighted current page (tinted row with an accent bar), small group labels, and a pinned bottom bar with Book a Meeting and WhatsApp. Files: `components/layout/Header.jsx` (`Drawer`), `app/globals.css` (last block).
- **Pop-up close button:** the X in the Book-a-meeting pop-up (and the other pop-ups) reused the hamburger class, which is hidden on desktop screens, so it did not show. It is now a round button on every screen and stays visible while the pop-up scrolls.

- **Home page structure:** the home page is shorter and no longer repeats itself. Removed: the "Buy or Sell, Privately" request cards (the new "What would you like to do?" section does that job) and the second "More picks for you" strip (Top picks and Fresh From Our Books stay). On phones the Ecosystem section is a swipeable row of 4 cards instead of a ~2000px tall tree. File: `components/pages/PropertyPages.jsx` (`Home`).
- **Founder block** without a photo is now a compact avatar card instead of a full-screen orange square (`components/pages/MorePages.jsx`, `app/globals.css`).
- **Smoothness:** the ~55 decorative endless animations (glows, shines, bobbing icons, pulsing rings) now run once and stop, which removes constant repainting while scrolling; on phones the blur-behind effect is off and section spacing is tighter. Loading shimmers still animate. File: `app/globals.css` (last block).

---

# Round 14 (2026-11-28): hero buttons moved into their own section

- The Buy / Sell / Rent buttons and the Book-a-meeting button are removed from the hero card under the header; the card keeps its picture, headline, line of text and the three small info chips. File: `components/home/HeroCard.jsx`.
- New section "What would you like to do?" right under the hero slides: four cards (Buy, Sell, Rent and a highlighted Book a Meeting) with an icon, title, one clear line and an arrow. Four in a row on desktop, two on tablets, one per row on phones. Files: `components/home/HomeSections.jsx` (`HeroActions`), `app/globals.css` (last block).

---

# Round 13 (2026-11-28): compact "Full property details"

The details card on the property page is about half its old height: smaller price and title, section labels in small grey capitals, facts in a two-column grid (label above value, long values take the full width), smaller neutral-coloured text, the repeated price row is removed, the 8 most useful facts show and the rest sit under "More details", and "Nearby" and "Documents to check before you pay" are tap-to-open sections. Files: `app/globals.css` (last block), `components/property/PropertyCard.jsx` (`SpecList`).

---

# Round 12 (2026-11-27): professional layout system

Desktop was a stretched phone layout. Now (`app/globals.css`, last block; `components/pages/PropertyPages.jsx`):
- **Container and type scale:** 1280px container, consistent section spacing (80px desktop), headline and body scale, neutral dark-grey text instead of brown, neutral grey borders and soft neutral shadows on every card (the peach gradient fills are gone; colour stays in buttons, icons, pills and highlights, so themes still apply).
- **Property list:** results first, then the "Not finding the right property?" banner as a slim horizontal strip; page title left-aligned; 3 cards per row with 4:3 pictures; price and chips no longer collide on narrow cards.
- **Property detail:** two columns on desktop (gallery, videos, map on the left; price, facts and contact buttons on the right).
- **Forms (Buy, Sell, Rent):** two columns on desktop: a fixed info panel on the left (title, trust points, what happens next) and the steps and form on the right.
- **Home:** the Ecosystem section is a 4-column grid instead of a narrow tree; "Fresh from our books" is a 4-column grid.

---

# Round 11 (2026-11-26): admin dashboard + structure, faster pages, no tap blink

**Admin**
- New shell: left sidebar with grouped sections (Overview / Leads / Catalogue / Website / System) on desktop, a sticky scrolling tab strip on phones, and a top bar with the section title and Logout. Files: `components/admin/Admin.jsx` (`AdminPage`), `app/globals.css` (end).
- New detailed dashboard (`components/admin/AdminDashboard.jsx`), layout ideas from 21st.dev dashboard blocks, drawn with plain SVG so it follows the website colour theme: 8 KPI cards with weekly trend and sparklines, "needs attention" chips, Leads-over-time area chart (7 / 30 / 90 days, touch / hover tooltip), Request-mix donut (Buy, Sell, Rent out, Rent need), Request pipeline, Top areas, Properties by category with verified share, Upcoming meetings, Follow-ups due, Recent activity, Quick actions.

**Speed**
- Page JS is split per route: the admin, forms and info pages are separate chunks (`components/routes/RouteClient.jsx`). Small shared pieces moved out so public pages no longer pull the admin or the forms in: `lib/app/live.js` (`allProps`, `allReviews`), `lib/app/image.js` (`compressImage`), `components/layout/OfflineBanner.jsx`, `components/forms/hints.js` (`ex`, `hint`, `HOME_ACTIVE`, `BUY_LAST`).
- Server remembers the public data for 20 s (`lib/data.js`), so changing page does not wait for 4 database queries every time. Admin changes reach visitors within 20 s.
- `app/[locale]/loading.js`: a skeleton appears the moment a link is tapped; links prefetch again (`components/core/A.jsx`).

**Tap blink**
- Pages and admin tabs no longer fade in from transparent on every change (that fade was the blink), and cards no longer shrink on touch.

Not built or run here (no network): run `npm install && npm run build` once before deploying.

---

# Round 10 (2026-11-26): white page, website colour themes, scroll bug fixed

1. **Scroll bug fixed.** The whole hero area was clickable and opened the Buy page when you touched an empty spot (this happened while scrolling). Only real buttons and links open pages now. File: `components/home/HomeSections.jsx` (`Hero`).
2. **White page.** The faded saffron page background (glow blobs, dot pattern, alternate section tints) is gone; the page is clean white. Cards, chips, buttons and headings keep the colour.
3. **Website colour themes from Admin.** Admin > Settings > "Website colour": Saffron (default), Dark Green, Dark Blue, Dark Purple, Teal, Maroon, Rose, Charcoal, or Custom (colour, strength and depth sliders). Every colour on the site is now built from three values (`--hue`, `--sat`, `--lum`) so the same saffron style appears in the chosen colour. Saved in `settings.theme`, applied on the server (no flash) and live after Save. Files: `lib/app/theme.js`, `components/admin/ThemePicker.jsx`, `app/[locale]/layout.js`, `components/AppShell.jsx`, `app/globals.css` (all warm colours converted, new rules at the end).
4. **Smoother scrolling.** Removed the two full-screen fixed gradient layers behind every page (they were repainted on every scroll), removed the 300 ms tap delay on buttons, and stopped hover glow layers on touch screens.

Not built or run here (no network): run `npm install && npm run build` once before deploying.

---

# Round 9 (2026-11-26): every request form is now 2 steps

Buy, Sell and Rent forms went from 6 steps to **2 steps**:
1. **Your details**: name, mobile number, consent.
2. **Requirement** (only what is needed):
   - Buy: what you want, district / block (panchayat and village optional), maximum budget, optional note.
   - Sell: category, district / block / village, area + unit, expected price, optional photos and note.
   - Rent: give or take, property type, district / block (village needed for owners), monthly rent, optional photos (owners) and note.

Removed from all forms (asked in the office instead): facing, distance from road / town / highway, irrigation, clear title, how will you pay, purpose, timeline, stay duration, minimum budget, all category-wise detail questions, map link and video link.

Files: `components/forms/BuyRequest.jsx` (shared `ContactStep`, `TwoStepNav`), `Sell.jsx`, `Rent.jsx`, `FormKit.jsx` (two-step wording; the old extra details step is removed), `components/layout/Misc.jsx` (WhatsApp text no longer breaks when purpose / timeline are missing). The server needs no change: it only requires name and mobile; older requests with the removed fields still show in Admin and Account. The quick Enquiry and Meeting forms were already short and are unchanged.

Not built or run here (no network): run `npm install && npm run build` once before deploying.

---

# Round 8 (2026-11-25): property card rebuilt, any-social video plays inside the card

1. **Bigger picture, smaller text.** Card picture is now square on a phone (5:4 on wider screens) instead of 4:3, the price sits on the picture, and the text under it is smaller: title 14.5px, location, 4 small fact tiles, slim buttons. The long chips/description only show under "More". Files: `components/property/PropertyCard.jsx`, `app/globals.css` (end).
2. **One gallery of photos and videos.** The card slider now holds the photos and then the videos. Tap a photo: the full-screen viewer opens with every photo AND video in one strip (video thumbnails have a play mark). Tap a video slide: it plays right inside the card.
3. **Video links from any social site.** Paste the link in Admin > Properties > Video clips: YouTube (also Shorts), Instagram (post / reel), Facebook (video / reel), TikTok, X, Vimeo, Dailymotion, Google Drive or a direct .mp4. Wide videos play in a 16:9 box like YouTube, reels / shorts / TikTok play in a tall box. In the full-screen viewer the same shapes are used. A link that cannot be embedded shows an "Open video" button. File: `lib/app/video.js` (new, `parseVideo`).
4. Detail page video boxes and the home "See Earthix Property in Action" video use the same player.

Note: Instagram, Facebook, TikTok and X only play when the post is public and the owner allows embedding.

Not built or run here (no network): run `npm install && npm run build` once before deploying.

---

# Round 7 (2026-11-25): hero picture, social icons, section order, live map

1. **Hero card opens with the picture directly.** The dark red-brown colour that showed before the picture is gone (now a neutral grey shimmer that is covered the moment the picture paints). The first picture is also downloaded at top priority and preloaded before the card paints. Files: `app/globals.css` (end), `components/home/HeroCard.jsx`, `components/core/media.jsx`.
2. **Footer social icons rebuilt** with real brand logos in brand colours: WhatsApp, Facebook, Instagram, X, LinkedIn, YouTube, Telegram, each with its name under it and a "Follow us" heading. A profile link saved in Admin > Settings is used; until a link is saved, the icon opens a search for EARTHIX PROPERTY on that site (Telegram opens a share link). New Admin fields: X, LinkedIn, Telegram URL. Files: `components/layout/SocialMap.jsx` (new), `components/layout/Footer.jsx`, `components/admin/Admin.jsx`, `lib/app/store.js`.
3. **"Why Earthix Property" now sits under "Trusted by Property Owners"** (reviews first, then the why cards). File: `components/pages/PropertyPages.jsx`.
4. **Live Google map above the footer** (zoomable embed, no API key). The pin follows the map link / address saved in Admin. Includes the address, Get Directions and Call buttons. File: `components/layout/SocialMap.jsx`, shown by `Footer.jsx`.

Not built or run here (no network): run `npm install && npm run build` once before deploying.

---

# Round 6 (2026-11-25): hero card tuning

Smaller headline, lighter text under it, brighter picture (lighter dark layer plus a small brightness boost), glass meeting button about 20% smaller. New admin controls in Admin > Content > Hero card background: picture brightness (4 levels), card height (30-80% of the screen), headline size (small / normal / large), meeting button size (70-120%). Saved in `settings.heroCard` (`h`, `tsize`, `mbtn`, `dim`).

---

# Round 5 (2026-11-25): hero card is now a full-width banner

Hero card changed: edge-to-edge (no side margin, no rounded corners), about twice as tall (about half a phone screen), and the detailed text is back: district badge, headline, paragraph, Buy / Sell / Rent buttons, a big white "Book a Free Meeting" button with a pulsing calendar icon, and the 3 trust chips (tap to open the same info popups as before). Admin background controls are unchanged (Admin > Content > Hero card background). Files: `components/home/HeroCard.jsx`, end of `app/globals.css`.

---

# Changes in this version (2026-11-25, round 4)

1. **Old hero text page removed.** The big block with the pill, headline, paragraph, buttons, gold line, district note and chips is gone from the home page.
2. **New hero card right under the header** (about 25% of a phone screen): rounded card with a photo or video behind a short headline, the Buy / Sell / Rent buttons and "Book a Meeting". The district badge sits at the top of the card. The highlights slider now comes after this card. Files: `components/home/HeroCard.jsx` (new), `components/home/HomeSections.jsx`.
3. **Admin controls the background.** Admin > Content > "Hero card background": add photos (uploaded and resized) and videos (direct .mp4/.webm link), reorder, hide, delete, set how dark the overlay is and how many seconds each one stays. Several items crossfade; videos play muted and loop. Nothing added = default photo. File: `components/admin/Admin.jsx`. Saved in `settings.heroCard`.
4. Styles are at the end of `app/globals.css`.

---

# Changes in this version (2026-11-25, round 3)

1. **Reviews are now one swipeable row.** Same card structure, but in a single horizontal row: swipe on phone, arrows on desktop, snap to each card. Star filter and sort still work. Files: `components/home/Reviews.jsx`.
2. **Reviewer photo.** The "Write a review" form has an optional photo (centre-cropped to 160x160, about 10 KB). The card shows the photo in a round frame; without a photo it shows the coloured initials as before. Admin > Reviews: add a photo when adding a review, see the photo on pending reviews, and "Remove photo" before approving if needed. Files: `components/home/Reviews.jsx`, `components/admin/Admin.jsx`.
3. **Categories section rebuilt.** The home page shows only 4 cards (Farmland, Plots, House, Shop; change them in `HOME_CATS` in `components/home/CatCard.jsx`), then a "View all categories" button that opens the full page. New card: photo, dark gradient, group tag, name, live listing count and an arrow. The full categories page uses the same card, grouped Land / Residential / Commercial. Files: `components/home/CatCard.jsx` (new), `components/home/HomeSections.jsx`, `components/pages/MorePages.jsx`.
4. Styles for all of the above are at the end of `app/globals.css`.

Not built or run here (no network): run `npm install && npm run build` once before deploying.

---

# Changes in this version (2026-11-25, round 2)

1. **Shayari band removed** from the home page (admin shayari settings are untouched).
2. **"How Earthix Property Works" and "How We Verify & Keep You Safe" removed from the home page.** They are now in the menu (Services): the first opens `/how-it-works`, the second opens a new page `/safety` (verification cards + fraud-safety tips). Files: `components/pages/MorePages.jsx` (SafetyPage), `app/[locale]/safety/page.js`, `RouteClient.jsx`, `sitemap.js`.
3. **Footer rebuilt, about half the height** (about 576px on a phone, was over 1200px): short tagline, 2 link columns, compact contact lines, small social icons, one legal line. Fonts: Cormorant Garamond (tagline, headings), Plus Jakarta Sans (links), thin gold lines. Hindi / Urdu keep Noto fonts. The long paragraph, the large spinning logo and the "Stay updated" block are gone.
4. **Language switch removed from the header.** It is now at the top of the menu. Files: `components/layout/Header.jsx`.
5. Styles: end of `app/globals.css`.

Not built or run here (no network): run `npm install && npm run build` once before deploying.

---

# Changes in this version (2026-11-25)

1. **Hero banner slider** right under the header (8 ready slides, swipe / auto-play / dots / counter). Admin > Content > "Hero banner slides": add unlimited slides, reorder, hide, delete, colour, emoji, optional photo, title / small text / button in EN, HI, UR and the page the button opens. Files: `components/home/HomeSections.jsx`, `components/admin/Admin.jsx`.
2. **Property Tools block removed from the home page.** It stays in the menu and on `/tools`.
3. **New image viewer** (`components/property/PropertyCard.jsx`): opens with an animation from the tapped photo, pinch / mouse-wheel / double-tap zoom, drag to move, swipe to change photo, swipe down to close, thumbnails, + / - buttons, keyboard (arrows, + - 0, Esc).
4. Property cards in "Fresh from our books" are half the size with a More / Less button.
5. Styles for all of the above are at the end of `app/globals.css`.

Not built or run here (no network): run `npm install && npm run build` once before deploying.

---

# Changes in this version (2026-10-19)

1. **Form spam protection can no longer be bypassed.** Public tables have no insert policy any more. `/api/submit/*` (Turnstile + rate limit) writes with the server-only `SUPABASE_SERVICE_ROLE_KEY`. New file: `lib/supabase/admin.js`.
2. **Admin save cannot wipe listings.** `lib/app/backend.js` now writes only changed rows and deletes only rows this admin panel had loaded. The last property can also be deleted now.
3. **Rent view is an allowlist.** `rent_listings_public` exposes only `details`, not "everything except a few keys".
4. **Submit route:** rent listing + request are all-or-nothing, missing ids get a generated id, duplicate ids return `duplicate_id`, requests above 120,000 characters return `too_large`.
5. **Middleware:** visitors without a Supabase cookie skip the Supabase call; if Supabase is down, public pages still open.
6. **Meeting slots:** concurrent bookings are serialised (advisory lock), so a slot holds at most 2.
7. Rate-limit message says "wait a minute" (limit is 60 s).

## You must do before deploying
- Existing Supabase project: run `supabase/patch-2026-10-19-security.sql` once in SQL Editor. (New project: `schema.sql` already includes it.)
- Add Cloudflare **Secret** `SUPABASE_SERVICE_ROLE_KEY` (Supabase > Project Settings > API > service_role). Without it every form returns an error. Never prefix it with NEXT_PUBLIC_.

## Not changed (known)
- Server-rendered pages share a few module-level variables (`LANG_NOW`, brand, store). Under heavy concurrent traffic a page could briefly render with another request's language/brand. Needs a larger refactor to pass the language through React context.
- Form photos are stored as base64 inside JSON rows (works, but heavy). Moving them to the `property-images` bucket is a later improvement.
- Not built or run here (no network): run `npm install && npm run build` once before deploying.
