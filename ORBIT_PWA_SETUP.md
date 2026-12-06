# Orbit PWA setup

This adds installable-app metadata, matching icons, app-file precaching and an update prompt. It does not change authentication, curriculum data, cloud sync, Git or deployment.

## 1. Copy the files

Copy the contents of this archive into your orbit project folder, beside package.json:

- vite.config.js
- index.html (replace the original basic Vite entry file)
- PwaPrompt.jsx
- PwaPrompt.css
- public/ (merge this folder; keep any unrelated existing assets)

If you already have a customized vite.config.js, keep its settings and add the VitePWA import/plugin from the supplied configuration to its plugins array. The original Orbit project had no Vite config file.

Keep your current src.jsx, style.css, AuthGate, AuthScreen, Supabase client, cloud store and sync files. This archive does not replace them.

The file vercel-pwa.headers.example.json is a hosting example. If no vercel.json exists, copy it to vercel.json. If one already exists, merge its headers entries into your existing headers array rather than replacing your other deployment settings.

## 2. Register the PWA UI

At the top of src.jsx, add:

```jsx
import PwaPrompt from './PwaPrompt.jsx';
```

At the bottom, replace the createRoot(...).render(...) call with:

```jsx
createRoot(document.getElementById('root')).render(
  <>
    <AuthGate>
      <App />
    </AuthGate>
    <PwaPrompt />
  </>
);
```

Keep your existing AuthGate import. The prompt is mounted outside AuthGate so app registration works on the login screen too.

## 3. Build and test

vite-plugin-pwa was installed in the preceding step. The React integration uses workbox-window; declare it directly as recommended in the plugin's React guide:

```bash
npm install -D workbox-window
npm run build
npx vite preview
```

Open the Local URL printed by the preview command. The PWA service worker is intentionally disabled during npm run dev; test the production build with Vite preview or on your deployed HTTPS URL.

Expected build outputs include dist/manifest.webmanifest, dist/sw.js and a Workbox runtime file. Keep package.json and package-lock.json together when you commit these changes yourself. Do not commit node_modules, dist or .env.local.

## 4. Redeploy and install

Commit and push the changes yourself, then let Vercel deploy the latest source. Keep Framework Preset Vite and Output Directory dist. No Vercel action has been taken on your behalf.

Open the deployed HTTPS URL in the browser, allow the first app-file caching to finish, and refresh once. The status prompt should say that the app files are ready for offline opening.

On Android Chrome, use the browser menu's Install app or Add to Home screen option (the wording varies). On desktop Chrome, use its install control or browser menu. On iPhone/iPad, open the site in Safari and use Share → Add to Home Screen. Installation controls and availability vary by browser; the live browser check is still required.

Use the deployed URL on your phone, not the laptop's localhost URL. Installability requires a secure context such as HTTPS; localhost is suitable for desktop development testing.

## Offline behavior

The service worker caches local app files and icons. It does not cache Supabase database or authentication responses. Cloud sync continues to use the existing sync adapter and its local account cache.

After a successful online visit, app files can load offline. Access to your roadmap also requires a previously stored usable sign-in session and cached account data. A new sign-in, an expired session that needs refreshing, and cloud syncing require a connection. Fonts served externally may fall back to system fonts offline.

To check offline behavior: sign in online, wait until app files are cached and progress is saved, refresh once, then test an offline reload. Reconnect and confirm pending progress reaches the cloud. Keep an Orbit backup before testing.

## Updates

Updates use prompt mode. A newly downloaded version displays Update Orbit and Later. Save open form edits before choosing Update Orbit; the app reloads only when the user chooses to activate it. The browser may also activate a waiting worker naturally after all old tabs/windows close.

Returning to the app while online checks its service worker for updates. The optional Vercel headers ensure sw.js is revalidated and the manifest is served with the appropriate content type.

## Verification performed

- Built successfully with React 19.3.1, Vite 8.4.1 and vite-plugin-pwa 2.0.0 in an isolated local build using fixtures for the user-owned auth/cloud modules.
- Confirmed generated manifest, standalone display, root start URL and icon files.
- Checked 192×192, 512×512 and 180×180 PNG sizes, including a separate maskable manifest entry with central artwork.
- Confirmed emitted precache/service-worker output and message-triggered update activation.

This was build/output verification. Live Supabase behavior, browser installation, device-specific rendering, offline reloads and your Vercel hosting headers still need testing after you add and deploy the files.

References:
- https://vite-pwa-org.netlify.app/frameworks/react
- https://vite-pwa-org.netlify.app/guide/prompt-for-update
- https://vite-pwa-org.netlify.app/deployment/vercel
