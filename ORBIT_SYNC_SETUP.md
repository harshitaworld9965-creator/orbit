# Orbit cloud sync — frontend patch

This patch wires the already-created Supabase table into the approved Orbit frontend. It does not create tables, change authentication settings, commit code or deploy anything.

## Install

1. In your currently running Orbit, use Roadmap → Save backup to keep a copy of your local progress.
2. Keep a copy of your current src.jsx before replacing it.
3. Copy the files in this archive directly into the orbit folder, beside package.json. Replace src.jsx with the supplied version. Add useOrbitState.js, sync-core.mjs and SyncPanel.jsx. The sync.test.mjs file is optional to run the regression checks.
4. Keep your existing AuthGate.jsx, AuthScreen.jsx, supabaseClient.js, cloudStore.js, .env.local and style.css. This archive does not replace them. Your login styling remains in style.css.
5. Save, then refresh the app. If the dev server is stopped, run npm run dev.

AuthGate must pass user to App, as in the previous step:

```jsx
return cloneElement(children, {
  key: session.user.id,
  user: session.user,
});
```

cloudStore.js must export loadOrbitState(userId) and saveOrbitState(userId, state, revision), exactly as supplied earlier. It must return rows with state, revision and updated_at. A null revision inserts a new row. An existing revision performs the filtered update and throws ORBIT_CONFLICT when no row matches. Do not replace this with an unconditional upsert.

## Check the live connection

- Wait for the footer to say Saved to your account.
- Mark one topic complete. Wait for Saved to your account again, then refresh. The topic should remain complete.
- Inspect orbit_user_state in the Supabase Table Editor. Your account should have one row. Updating a topic should increase revision.
- Sign in to the same account on a second device when the app is accessible there. It should load the saved progress. A focused tab checks for changes every 15 seconds; returning to a tab also checks immediately. A localhost URL from one laptop does not open the same app on a different device; cross-device testing needs a reachable development URL or later deployment.
- If a banner reports an error, keep a backup and share the error text. Do not share passwords or secret keys.

## Behavior

The cloud is read before initial saves are enabled. A fresh device loads the existing row; an absent row is created using the current local roadmap. Reads and writes validate the curriculum schema.

Local state and the last acknowledged cloud revision are stored together in one account-specific browser cache. The original pre-login local save is kept; it is imported for the first account only. A fresh, unchanged seed is not treated as conflicting user progress. Separate accounts get separate caches.

Writes are debounced and serialized. Edits made while a request is pending remain local and are sent afterwards. Cloud updates use the revision check provided by cloudStore.js and the database trigger you created. A request that takes more than 20 seconds reports an error and releases the loading screen. Because an interrupted write might still have reached the server, the next read reconciles it before retrying.

Offline changes stay in the account cache when browser storage is available. On reconnect, pending work uploads only if the cloud baseline is still compatible. Conflicting copies pause automatic cloud saving instead of overwriting either copy.

The conflict banner offers a backup and an explicit load-cloud action. It first downloads the local roadmap and stores a separate local recovery record before replacing the visible copy. There is no automatic merge of concurrent edits. You can restore a chosen backup using the existing Restore backup control after reviewing both copies.

Local storage errors are shown separately. If both cloud access and local storage fail, keep the page open and download a backup. Clearing browser data removes cached pending changes; already-saved cloud data remains in Supabase.

## Verification

Eleven mock-cloud regression checks passed, covering initial hydration, first insert, revision updates, offline pending state, conflicts, stale writes, failed requests, lost acknowledgements, edits made during a save, account isolation and request timeouts.

The patched frontend built successfully using local fixtures for the user-owned AuthGate and cloudStore modules. This verifies module wiring and bundling, not a live Supabase account, its keys, table policies or network connectivity. The live checks above are still required on your machine.

To run the included mock checks from the orbit folder:

```bash
node --test sync.test.mjs
```

PWA installation and deployment remain separate later steps. No credentials are included in this patch.
