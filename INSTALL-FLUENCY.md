# Orbit — Coding Fluency Lab patch

Prepared against main commit c1ae5c61ff63076ab0c4484796e370454aabaa34. This is an incremental patch, not a replacement project. If you changed any included existing file after that commit, merge its changes instead of blindly replacing it.

## Apply locally

1. Download your current Orbit roadmap backup and keep a copy of your project folder.
2. Extract this ZIP. Copy its files into your existing Orbit project root (beside package.json), keeping the data/ folder structure. Replace only matching files. Do not delete other project files. The included curriculum replaces the identical Step 1 data file.
3. No new dependencies, environment variables or SQL changes are required. Keep your existing Supabase and authentication setup.
4. Run `node --test model.test.mjs sync.test.mjs fluency.test.mjs` and `npm run build`.
5. Run `npm run dev` and sign in with your existing account.

The first successful cloud load adds the new track to your existing roadmap and automatically syncs that addition to the existing Supabase state row. A local recovery snapshot is saved before the upgrade. This is a real account write when you launch your local app; no production database changes were made while preparing this patch.

## Verify before committing

- AI Engineering and Design Engineering retain your topics, edits, ordering and checked progress.
- Coding Fluency Lab appears in Today, Roadmap and Progress, with a mint accent and code-window icon.
- Its six stages contain 24 modules and 144 topics. All start Not started.
- Try the five statuses on the first topic. Only Fluent advances the next unfinished topic; you can move back to any earlier status.
- Progress awards 0/25/50/75/100 per topic; fully completed counts mean Fluent. Existing tracks still use binary checkboxes.
- Energy changes only duration/practice suggestions, never topic order.
- Check mobile layout and keyboard selection, then refresh to confirm persistence.
- When you later deploy, open the updated app on a second device and check that the same status appears. Reload/update older installed PWA clients before editing this new track.
- Verify installed-PWA launch and offline behavior on your own devices after deployment. This patch keeps your existing PWA configuration; it does not add offline cloud writes or conflict merging.

You own Git commits, pushes and Vercel deployment. Pushing to a connected branch may deploy automatically.

## Compatibility and safeguards

Schema version remains 1. The track is appended only after the cloud baseline loads; existing curricula are not reseeded. A persistent import marker prevents an intentionally deleted track from being re-added. Backup files remain readable. Old binary completion flags on new-track topics are normalized on hydration. Older clients cannot display intermediate fluency levels; use the refreshed app for this track.

Cloud revision checks and conflict recovery remain in place. JSON comparison now sorts object keys recursively while preserving every array order, preventing JSONB key ordering from generating repeated saves. No new table, auth policy or account is needed.

## Included files

Application: src.jsx, model.mjs, useOrbitState.js, sync-core.mjs, stable-json.mjs, curriculum-upgrade.mjs, FluencyTopic.jsx, fluency.css, data/coding-fluency-lab.json.
Tests: fluency.test.mjs and sync.test.mjs. The existing model.test.mjs remains in your project. The sync test change compares parsed baseline content because canonical JSON has a different key order.

Validation: 26 automated model, migration and mocked-sync tests passed. Production build passed and generated the PWA manifest and service worker. Real-device synchronization, authenticated browser interaction and installed-PWA behavior require your manual verification; automated sync tests do not establish those results.
