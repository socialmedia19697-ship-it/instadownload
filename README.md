# InstaDownload

A beginner-friendly Node.js website starter for finding and downloading media returned by Meta's official Instagram API for the Instagram Professional account connected by the site owner.

## Important limitation

This is **not** a universal public Instagram downloader. Meta's official Instagram API does not provide a general endpoint to download arbitrary public posts from a pasted permalink. This app searches the authorized account's own media list and matches the pasted permalink. It will not scrape Instagram pages, access private accounts, or bypass access controls.

## Requirements

- Node.js 20 or newer
- A Meta developer app configured for Instagram API access
- An Instagram Professional (Business or Creator) account authorized for that app
- An access token with the required basic media-reading permission

## Run locally

1. Install Node.js from https://nodejs.org/.
2. Open a terminal in this `instadownload` folder.
3. Install packages:

   ```bash
   npm install
   ```

4. Copy `.env.example` to `.env`.
5. Fill in `IG_USER_ID`, `IG_ACCESS_TOKEN`, and a supported `GRAPH_API_VERSION` from the Meta developer documentation/app dashboard. Never put the access token in frontend JavaScript or commit `.env` to Git.
6. Start the site:

   ```bash
   npm start
   ```

7. Open http://localhost:3000.

The homepage loads without Meta credentials, but resolving media returns a setup message until valid credentials are configured.

## Meta setup overview

1. Go to https://developers.facebook.com/ and create/configure a Meta app with the Instagram API product/use case.
2. Configure Instagram login/API access for your Professional account and request only the permission needed to read your account's media (for Instagram Login this is commonly `instagram_business_basic`; confirm the current permission name in Meta's documentation for your selected login setup).
3. Add your account as an app role/tester if required and complete the authorization steps in the Meta dashboard.
4. Obtain the Instagram user ID and access token for the account that authorized your app.
5. Set the three environment variables on your local machine or hosting provider. Use the correct Graph API version currently supported by Meta; the sample deliberately uses `vXX.X` so you must choose the current version rather than relying on a stale hard-coded version.
6. Test using a permalink belonging to the connected account. Other accounts' media will not be returned by this app.

Official resources:
- Instagram API changelog: https://developers.facebook.com/docs/instagram/platform/instagram-api/changelog/
- Meta's Instagram API Postman collection: https://www.postman.com/meta/instagram/documentation/6yqw8pt/instagram-api

## Deploy to Render

1. Create a GitHub repository and push this project (do not include `.env`).
2. Sign in at https://render.com/ and choose **New + → Web Service**.
3. Connect the GitHub repository.
4. Use these settings:
   - Runtime: Node
   - Build command: `npm install`
   - Start command: `npm start`
5. In Render's Environment settings, add `IG_USER_ID`, `IG_ACCESS_TOKEN`, and `GRAPH_API_VERSION`. Add `PORT` only if Render asks; Express reads the platform-provided port automatically.
6. Deploy. Open the generated `onrender.com` URL and test `/api/health` and then an authorized permalink.
7. Add your custom domain in Render when ready and follow its DNS/HTTPS instructions.

## Security and production checklist

- Keep tokens in environment variables or a managed secret store only.
- Use a long-lived token where Meta's current flow supports it, and implement a secure refresh/re-authorization process before production.
- Do not log tokens or return them to the browser.
- Add a real privacy policy, terms, contact address, abuse reporting and copyright/takedown process before public launch.
- Review Meta platform terms, app review requirements and applicable copyright/privacy laws.
- This starter has rate limiting and basic URL validation, but it is not a complete production security review.

## How it works

`POST /api/resolve` validates that the input is an Instagram post/Reel permalink, calls the official Graph API for the configured account's media, matches the permalink, and returns available `media_url` values. The browser displays direct download links. No media files are stored by this starter.
