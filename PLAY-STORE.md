# Why the phone says "Risks may exist" and how to remove it

Xiaomi / Redmi / Poco (HyperOS, MIUI) and some Oppo / Vivo phones run their own security scan on every app that does not come from a store. The scan shows "Installation source scan" and "Sensitive permissions detected" for **every** web app (PWA) added from Chrome. It is the phone's rule, not something in this website. The app asks for no permission (no camera, no contacts, no location).

What the website already does: full name "Earthix Property", HTTPS, correct manifest, privacy page, no special permission. The install sheet now tells the visitor to tap Continue.

Real fix (removes the warning completely): publish the same site in the Play Store as a Trusted Web Activity.
1. Open https://www.pwabuilder.com, paste the website address, press Package for Stores, choose Android.
2. Download the package it creates (it includes the signing key; keep the key safe).
3. Upload the .aab to Google Play Console (one-time fee of 25 USD), fill the store listing.
4. Put the `assetlinks.json` that PWABuilder gives you at `public/.well-known/assetlinks.json` and deploy.
