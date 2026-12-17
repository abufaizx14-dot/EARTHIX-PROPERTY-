# Earthix Property: speed, trust and accessibility audit (Rounds 34-35)

## Stack found (from the files, nothing assumed)
Next.js 15.3 App Router (`app/[locale]`), React 19, custom CSS (`app/globals.css`, no Tailwind in use), Supabase (anon key in the browser, service role only in server routes), Cloudflare Workers through OpenNext (`wrangler.jsonc`), middleware for locale redirect and admin guard, static files with `public/_headers`.

## What caused the 12 s blank screen (found in the code)
| # | Cause | Where | Fix in v34 |
|---|---|---|---|
| 1 | All 8 hero slides were mounted at once, so 8 pictures downloaded with the first screen (the 5,160 KiB) | `components/home/HeroCard.jsx` | Only slide 1 loads first. The rest load after the page has loaded and the browser is idle, only the visible slide and the next one |
| 2 | Same for the banner slider below the hero | `components/home/HomeSections.jsx` | Same rule (visible slide + 2 neighbours after idle, or when swiped) |
| 3 | 6 Google font families (about 20 weights) in one render-blocking stylesheet; one family (Cormorant Garamond) is not used anywhere | `lib/app/head.js`, `app/[locale]/layout.js` | Fonts are added by a tiny script (never blocks paint). First: Plus Jakarta Sans 500-800 and Inter 400-700 (+ Devanagari or Nastaliq only on /hi or /ur). After idle: Great Vibes, Caveat Brush, Playfair, Hindi serif. Cormorant removed |
| 4 | Photos from Unsplash/Pexels had no `srcset` and a fixed 900-1200 px size | `components/core/media.jsx` | `srcset` 480/720/960 w, `auto=format&q=70` for Unsplash (WebP/AVIF), hero preload uses the same srcset |
| 5 | Counters rendered `0+` in the server HTML (animated from 0) | `components/home/Info.jsx` | Real number is in the HTML; the count-up animation is removed |
| 6 | `/` to `/en` redirect | `middleware.js` | Already a server-side 308 at the edge (no client hop). Left as is: serving `/` without a redirect would need a locale-aware URL change in many places |

Not done, on purpose: I could not preload the one critical font file or add `size-adjust` fallbacks, because both need the real font files from Google and this workspace has no internet. CLS is already 0.018. Next step if wanted: self-host the two main fonts with `next/font` on your own machine.

## Trust and content (your decisions are still open)
| Item | What the code does | Status |
|---|---|---|
| 1 "Verified" badges | `verified` is a flag inside each property's data. Sample properties in `lib/app/seed.js` carry `verified: true`, and the admin form used to label every saved property "Showcase property" | **Done (round 35):** new `lib/app/sample.js`. A property is a sample if it is one of the starter rows p1-p12 or the admin ticks the new "Sample listing" box. Samples get a "Sample listing" tag and never show "Admin-verified" (cards, counters, filter, server HTML). Real listings show neither tag nor fake badge. Counter reads "Listings" with the real count, or "Sample listings" while only samples exist; a counter that would be 0 is left out |
| 2 Counters "0+" | Fixed (see above) | Done |
| 3 Calendar "Open / Filling fast / Few left / Full" | Computed from `getDb().meetings`, which is the visitor's own device storage, so it was NOT shared real availability across visitors | **Done (round 35):** "Filling fast / Few left / Full / N free slots / Booked" are removed. The calendar now shows only real things (Sunday and past times are closed) and says "our team confirms your time by phone". Shared live counts would need a new SQL function; not done |
| 4 Admin link in footer | Removed from the footer. The route still exists and is protected by login and the lock. A small "Staff?" link remains on the public Login page | Done (tell me if you want that one gone too) |
| 5 Social icons | Admin can save real profile URLs. Until then each icon opens a search page for the brand on that site; WhatsApp uses the saved number. No invented handles exist | **Done (round 35), your choice "only WhatsApp":** icons without a saved real URL are hidden, no search-page stand-in. Add real links in Admin > Settings and the icon appears by itself |
| 6 Cookie banner | Smaller (text 12.5 px, padding reduced), still bottom-anchored; "Reject all" and "Accept all" look the same | Done |
| 7 Claims | See "Claims check" below | Reported |

## Claims check (read from code and SQL, nothing was run against Supabase)
- "Details never made public": `enquiries`, `meetings`, `requests`, `messages` have RLS on and no anonymous select policy (only admin, or the signed-in owner by e-mail). Public rent listings come from `rent_listings_public`, which leaves out owner name and number. OK.
- "No document is uploaded or saved": true for papers (the meeting page only says what to bring). But the Sell form lets a visitor attach up to 4 property photos (each under 10 KB), which are saved inside the request. The wording should say "documents", not "photos"; consider adding "Photos you attach are stored privately".
- "Track my request" uses `track_item(id, mobile)` which needs both and returns only a status. It is callable directly from the browser, so it is not covered by the Worker rate limiter. Suggested later fix: add an attempt counter inside that SQL function (not applied, no database change was made).
- No service_role key is used in client code (only in `lib/supabase/admin.js` on the server).

## Accessibility changes (every visual change)
- Orange accent `--teal` darker: lightness 42.9 % to 39.5 % (4.0:1 to 4.6:1 on white). Section pills and hero pill use `--teal-dark`; banner button text darker.
- Tap targets 48 px: menu button, call button, logo tap area (padding only), heart, card arrows, "Video tour", "More", "Helpful", "View all", banner buttons, area chips, footer "Privacy settings" and "Get directions", card titles, slider dots (bigger hit area, same dot size).
- Same-name links now have distinct labels ("View all properties for sale", banner button + its title).
- The "Verified" shield on cards was far too big (no size rule): now 11 px, same as the text.

## Headers and files
- `next.config.js`: HSTS (1 year, no preload, no includeSubDomains), COOP `same-origin-allow-popups`, CSP in **Report-Only** (nothing is blocked; the browser console lists what a strict policy would block).
- `public/_headers`: HSTS, immutable cache for `/_next/static/*`, 7 days for `logo.webp` and `og.jpg`.
- `public/llms.txt` rewritten in the llms.txt format (title, summary, link lists).
- `package.json`: `browserslist` for modern browsers.
- Already fine and unchanged: hreflang with x-default, canonical per language, og:image 1200x630 (95 KB), twitter card, sitemap in 3 languages, robots.

## Not verified here
Next.js and Cloudflare cannot run in this workspace, so lab numbers (FCP, LCP, payload) were NOT re-measured. Run PageSpeed again after deploying and compare with 55 / 11.9 s / 13.7 s.
