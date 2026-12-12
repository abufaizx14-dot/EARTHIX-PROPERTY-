# DPDP Act 2023 / DPDP Rules 2025: what is done and what you still must do

Not legal advice. Ask a lawyer to read the Privacy Notice once before you rely on it.

## Done in the website
- Consent bar, Privacy settings, no optional storage before consent, easy withdrawal (footer).
- Consent box on every form, proof saved (notice version + server time).
- Privacy Notice, Cookies page, Your data rights page, in English / Hindi / Urdu.
- Admin tab Privacy requests with Download and Erase; SQL functions for export, erase, subscriber erase, retention purge.
- No other people's data stored in the visitor's browser.

## You must do
1. Run `supabase/patch-2026-12-11-dpdp.sql` in Supabase > SQL Editor (once).
2. Set the Grievance Officer: edit `lib/app/privacy.js` (name) and check phone and email in Admin > Settings. Put a real person on it.
3. Reply to every data-rights request within 30 days (the law allows at most 90). Call the mobile number first to check it is the person.
4. Retention: the notice promises 12 months after the request closes. Run `select dpdp_purge_stale(12);` monthly, or schedule it with pg_cron (the line is in the patch).
5. If a breach happens (lost phone with admin login, leaked key): tell the affected people and the Data Protection Board of India without delay, rotate the Supabase and Cloudflare keys, and write down what happened.
6. Fonts load from Google Fonts. For the strictest setup, download the fonts and serve them from your own site.
7. When the notice changes in a way that matters, change `CONSENT_VERSION` in `lib/app/consent.js`: everyone is asked again.

## Dates (as published for the Rules notified in November 2025)
Board provisions started at once; consent-manager rules follow after 12 months; notice, consent, security, breach and rights duties apply after 18 months (around May 2027). The site already follows them.
