# EARTHIX PROPERTY

Property marketplace for Saharsa, Bihar – Next.js 15 (App Router, JavaScript) · Tailwind CSS · Supabase (Postgres, Auth, Storage) · Cloudflare Workers (`@opennextjs/cloudflare`).

EARTHIX PROPERTY is an independent business. Founders: Abuzar Gaffari and Abu Faiz.
Earthix Building, near Tiranga Chowk, Kusmi Maharath Road, Simri Bakhtiyarpur, Saharsa, Bihar – 852127.

## What is in this project

| Area | Where |
|---|---|
| Real URLs | `/{en,hi,ur}`, `/{locale}/properties`, `/{locale}/property/[slug]`, `/{locale}/rent`, `/{locale}/contact` and the other pages (`sell`, `buy-request`, `track`, `tools`, `faq`, `legal`, `about`, `how-it-works`, `categories`, `saved`, `success-stories`, `login`, `dashboard`, `admin`) |
| Old `/buy` links | permanently redirect to `/properties` (`next.config.js`) |
| SEO | `generateMetadata` per page, Open Graph, canonical + `hreflang`, `app/sitemap.js`, `app/robots.js`, JSON-LD (`LocalBusiness`, `WebSite`, `RealEstateListing`, `FAQPage`), Urdu pages are `dir="rtl"` |
| UI | `components/` (the original design, split by area) and `app/globals.css` (the original stylesheet, unchanged) |
| Translations | `lib/i18n/en.json`, `hi.json`, `ur.json` (UI dictionary `T`, headings `H`, phrase table `TR`) |
| Database | `supabase/schema.sql` (tables, RLS, storage bucket), `supabase/seed.sql` (the 12 properties and 9 reviews from `code.jsx`) |
| Auth | Admin: Supabase email + password, guarded by `middleware.js`. Owners: email OTP (6 digits) |
| OTP | `lib/otp/index.js` is the only place that knows about the provider, so a phone provider (MSG91) can be added later |
| Spam protection | Cloudflare Turnstile on the enquiry and meeting forms (verified in `app/api/submit/[kind]/route.js`); Cloudflare Rate Limiting binding on every form and OTP endpoint |

How a request flows: `middleware.js` adds the locale and guards `/admin` → `app/[locale]/layout.js` reads published data from Supabase on the server (anon key + RLS) → the page's `generateMetadata` and JSON-LD are produced on the server → the page UI is server-rendered HTML (crawlable links such as `/en/property/<slug>`) and then hydrates.

Rent listings are private matching: owner name/number are stored in `rent_listings` (owner and admin only). The public sees approved listings through the view `rent_listings_public`, which has no name, number or email.

## Setup, step by step

### 1. Extract and install
```bash
unzip earthix-property.zip && cd earthix-property
npm install
cp .env.example .env.local      # fill the values in step 2, 5
```

### 2. Create the Supabase project (separate project for EARTHIX)
1. supabase.com → New project (do not reuse another business's project).
2. SQL Editor → paste `supabase/schema.sql` → Run. Then paste `supabase/seed.sql` → Run. (Already running an older copy? Run only `supabase/patch-2026-10-19-security.sql`.)
3. Project Settings → API: copy **Project URL** and the **anon public** key into `.env.local` as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Also copy the **service_role** key: it is used only by `/api/submit/*` on the server (store it as a Cloudflare **Secret** named `SUPABASE_SERVICE_ROLE_KEY`; never prefix it with `NEXT_PUBLIC_`, never put it in a client component).
4. Authentication → URL Configuration: Site URL = your domain (`NEXT_PUBLIC_SITE_URL`); add `http://localhost:3000` to Redirect URLs for local work.

### 3. Create the admin user
1. Authentication → Users → **Add user** → email + password, tick *Auto Confirm User*.
2. SQL Editor:
```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```
3. Open `/en/admin/login` and sign in. There is no password in the front-end code.

### 4. Email OTP template and SMTP (important for production)
1. Authentication → Emails → Templates: edit **Magic Link** and **Confirm signup** so the body shows the code, e.g. `Your EARTHIX PROPERTY code is {{ .Token }}` (it is the 6-digit code; no link is needed).
2. The default Supabase mail service has a very low hourly limit. Set your own SMTP: Authentication → Emails → SMTP Settings → enable custom SMTP with **Resend** (host `smtp.resend.com`, port `465`, username `resend`, password = your Resend API key, sender = an address on a domain you verified in Resend).
3. Authentication → Providers → Email: keep *Confirm email* on; OTP length is 6.

### 5. Turnstile keys
Cloudflare dashboard → Turnstile → Add widget → your domain(s) → copy the **site key** (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`) and **secret key** (`TURNSTILE_SECRET_KEY`). For local work Cloudflare publishes always-pass test keys (see `.dev.vars.example`).

### 6. Run locally
```bash
npm run dev          # Next.js dev server on http://localhost:3000
npm run preview      # builds with OpenNext and runs on the Workers runtime (uses .dev.vars)
```
`cp .dev.vars.example .dev.vars` for `preview`.

### 7. Push to GitHub
```bash
git init && git add . && git commit -m "EARTHIX PROPERTY"
git remote add origin https://github.com/YOU/earthix-property.git && git push -u origin main
```

### 8. Deploy on Cloudflare Workers (auto-deploy from GitHub)
1. Cloudflare dashboard → **Workers & Pages → Create → Import a repository** → pick the repo.
2. Build command: `npx opennextjs-cloudflare build`  ·  Deploy command: `npx opennextjs-cloudflare deploy`.
3. Settings → **Variables and Secrets**:
   * Build variables (Workers Builds → Variables; needed at build time): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`.
   * Runtime variables of type **Secret**: `TURNSTILE_SECRET_KEY` and `SUPABASE_SERVICE_ROLE_KEY`.
4. `wrangler.jsonc` already declares the Images binding (`IMAGES`) and the Rate Limiting binding (`RATE_LIMITER`, 10 requests / 60 s per IP and endpoint). Change `limit`/`period` there if you want it stricter.

### 9. Domain and Google
1. Workers → your worker → Settings → **Domains & Routes** → add your custom domain.
2. Google Search Console → add the property → Sitemaps → submit `https://your-domain/sitemap.xml`.

## Day to day
* Admin panel `/en/admin`: add/edit/delete/publish properties, approve or reject rent listings (tab *Rent listings*), see enquiries, meetings and requests.
* Photos: upload to the Supabase Storage bucket `property-images` (public read, admin write) and paste the public URL into the property. Until a property has a photo the site shows its built-in artwork.
* Seed properties have no photos on purpose.

## Notes
* Pages are rendered per request (`dynamic = "force-dynamic"`), so edits in the admin panel show up immediately.
* Hindi and Urdu texts of the new OTP page and its error messages were written for this project; everything else is the original wording from `code.jsx`.
