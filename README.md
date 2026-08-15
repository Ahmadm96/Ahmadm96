# Prospect Finder

A Chrome extension for finding prospect emails and phone numbers, the same
way Lusha's and Cognism's own browser extensions work: it calls **your**
Lusha or Cognism account's API and shows the result. It has no contact
data of its own — every lookup spends a credit in your provider account.

## Features

- **On LinkedIn**: adds a "Find email & phone" button on `linkedin.com/in/*`
  profile pages.
- **Bulk mode** (popup): paste a list of leads (LinkedIn URLs, emails, or
  `Name, Company` lines), run them all, and export the results as CSV.
- Results are cached locally so re-looking-up the same person doesn't spend
  a second credit.

## Setup

1. `chrome://extensions` → enable **Developer mode** → **Load unpacked** →
   select this folder.
2. Click the extension icon → **Provider & API key settings** (or right-click
   the icon → Options).
3. Pick **Lusha** or **Cognism** and paste an API key from that provider's
   dashboard:
   - Lusha: Dashboard → Settings → API
   - Cognism: Settings → API & Entitlements (requires an API-enabled plan)
4. The key is stored only in `chrome.storage.local` on your machine and is
   sent directly to the provider's API — it never goes anywhere else.

## Usage

- **LinkedIn**: open a profile, click "Find email & phone" under the name.
- **Bulk**: click the extension icon, paste leads (one per line), click
  "Find contacts", then "Export CSV" once it finishes.

## Important notes

- **This needs a paid Lusha or Cognism plan with API access.** Neither
  company gives free access to raw contact data through the API — you're
  spending the credits your plan already includes.
- **Respect each provider's terms of service** for how retrieved contact
  data can be stored, exported, and used (e.g. GDPR/CCPA obligations when
  prospecting into the EU/UK/California). Don't use this against LinkedIn's
  own terms — it only reads the currently-open profile page you're already
  viewing, it doesn't scrape LinkedIn itself.
- API endpoints and response formats (`lib/providers.js`) were built from
  public Lusha/Cognism documentation. If a lookup fails unexpectedly, open
  `chrome://extensions` → Prospect Finder → **service worker** to see the
  raw API response and adjust the field names in `lib/providers.js` — the
  rest of the extension only depends on the `{ email, phone }` shape
  `enrichLead()` returns, so provider-specific fixes stay isolated there.

## File overview

| File | Purpose |
|---|---|
| `manifest.json` | Extension config (MV3) |
| `background.js` | Service worker; routes lookup requests to the right provider adapter |
| `lib/providers.js` | Lusha/Cognism API adapters, normalized to `{ email, phone }` |
| `lib/storage.js` | Settings + lookup cache (`chrome.storage.local`) |
| `content.js` / `content.css` | LinkedIn profile-page button + inline result |
| `popup.html` / `popup.js` | Bulk lookup UI + CSV export |
| `options.html` / `options.js` | Provider + API key settings |
