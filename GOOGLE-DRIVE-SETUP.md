# Google Drive backup setup (free)

Story2Anime stores each user's backup in that same user's Google Drive private appDataFolder. The backup counts against the user's Drive quota, not Story2Anime storage.

## One-time owner setup

A Google OAuth Web Client ID is required before the Connect button can request Drive permission. This is a free app-owner configuration step.

1. Open Google Cloud Console and create or select a project.
2. Enable Google Drive API.
3. Configure the OAuth consent screen. During testing, add test Google accounts; publish the consent app when ready for general users.
4. Create an OAuth Client ID of type Web application.
5. Add this authorised JavaScript origin exactly: https://adeyemilukman495-netizen.github.io
6. Put the Client ID in config.js as window.S2A_CONFIG = { googleClientId: "YOUR_CLIENT_ID.apps.googleusercontent.com" };
7. Commit config.js to the GitHub Pages branch.

Never add a client secret, refresh token, or service-account key to this static repository.

## How it works

- Local edits save to localStorage and IndexedDB first.
- While Google Drive is connected and online, changes sync to one JSON backup in the user's private appDataFolder.
- Offline work stays local and syncs when connectivity returns while the short-lived access token remains valid.
- After reload or token expiry, the user reconnects Drive. Consent is remembered by Google; no subscription is needed.
- On another device, connect the same Google account to restore the latest project and project library.
- The browser-only flow keeps access tokens in memory and does not store refresh tokens. This avoids long-lived credentials in browser storage but means reconnecting may be needed after reload.