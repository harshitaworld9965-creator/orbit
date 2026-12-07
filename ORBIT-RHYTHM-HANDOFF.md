# Orbit · Your learning rhythm

Prepared against main commit 5aa4f68f07e5c5260658bcd2d1db63792acf4eb1. This is an incremental patch for the existing Orbit app with the Progress switch already installed. No Git staging, commits, pushes, deployments or live database writes were performed.

## Behavior

Progress now includes a GitHub-style daily heatmap beneath its main visualization. It has a year selector, All tracks / per-track filters, an activity-type filter and tap/click day details. The mint panel and lilac intensity levels fit Orbit. Mobile shows a short horizontally scrollable window with larger day squares; desktop shows the year. Keyboard users can enter the calendar once, use arrow keys (up/down = day, left/right = week), Home/End, then Enter/Space to open a day.

Dates are captured automatically when a user:
- Marks an existing concept complete.
- Completes a project subsection.
- Increases a Coding Fluency or integration-skill fluency level.

There is no manual date-entry form. The year selector only changes the view.

Each distinct item counts once per local date. Multiple fluency improvements update that item's detail; they do not add extra squares/counts. Checking, reopening and rechecking an item on the same day counts once. Reopening a lesson does not remove the historical activity, while its roadmap completion stays unchecked. Completing the same item again on a later day may record learning on that later day.

Completing lessons still does not change fluency. Existing topic/lesson sequencing, energy rules, progress totals, resume pointers and PWA behavior are unchanged. There are no streaks, deadlines, warnings about empty days or activity targets.

## Dates, old progress and synchronization

The device's local calendar date and IANA time zone are captured at the action, together with UTC timestamps. Later syncing does not move an offline action to the upload date. Device clocks/time-zone settings must be correct. The cloud test browser uses its own local time zone, which may differ from yours.

Existing checked progress stays intact and undated. Loading cloud data, initializing V2, restoring a backup or reviewing the suggested previously completed FORMA lessons does not invent activity dates. The first new learning action creates optional learningActivity.version = 1 in the existing account state. The root save schema remains 1. Date-keyed records keep item and track title snapshots so historical entries remain meaningful after renaming/deleting curriculum items.

The history is stored and synced with the existing account-scoped JSON state, not sent to a new service. Existing local cache and revision/conflict safeguards apply. Offline edits retain history locally and queue normal saving. Concurrent conflicting device edits continue to pause syncing for recovery; this patch does not add automatic event merging. Use the existing backup/recovery flow before discarding a conflicting copy.

No Supabase SQL migration, new environment variable, new dependency, authentication change or new project is required. No existing data was migrated or backfilled by the assistant. Old backups do not contain later history; intentionally restoring one can roll that history back along with the rest of the save.

## Files

Modified: src.jsx, useOrbitState.js, model.mjs, ProgressPage.jsx.
New: learning-activity.mjs, LearningRhythm.jsx, learning-rhythm.css, learning-activity.test.mjs, this handoff and RHYTHM-PATCH-SHA256.json.

Explicit learning edits opt into activity capture in the existing state setter. Cloud hydration/replacement and direct backup restoration bypass capture. Model validation checks optional dated history so malformed saves use the existing recovery behavior rather than silently discard records.

Curriculum data, existing sync controller, cloud adapter, auth, progress-view logic, project model, package/dependencies and PWA configuration are not changed.

## Apply locally

1. Extract the ZIP into the existing Orbit project root, beside package.json. Replace matching files only. If you edited any included file after the baseline commit, merge those changes rather than overwrite them.
2. Run:

```bash
node --test model.test.mjs sync.test.mjs fluency.test.mjs project-roadmap.test.mjs progress-view.test.mjs learning-activity.test.mjs
npm run build
node offline-check.mjs
npm run dev
```

3. Check the new panel on Progress. Your existing progress will not populate earlier squares. Mark one actual lesson/concept done, return to Progress, and check today's square and item title. Repeatedly toggling that item should not increase today's count. The current roadmap state remains independent of recorded history.
4. Wait for Saved to your account, then refresh. Verify filters, calendar keyboard navigation, the existing Concepts / Project lessons switch and mobile layout.
5. You own Git and deployment. Review/stage only this patch's files when satisfied. Keep .env.local, node_modules, dist and personal backups out of Git. Pushing your Vercel-connected branch can deploy automatically.
6. After your deployment, update/reload all installed PWA clients before using the new feature on them. Older clients do not record new events. Check the same dated record on another device signed into your account. Check offline launch/edit/reconnect on your own installed devices as well.

## Validation

51 automated tests passed: the existing 38 plus 13 activity tests for automatic dating, input immutability, separate lesson/fluency behavior, same-day deduplication, integration skills, no historical backfill, suggested-lesson review, local midnight and time-zone offsets, repeat activity across days, exact track/type filters, historical title retention, Gregorian leap years and year boundaries, malformed records/legacy recovery, account-isolated offline cache, revision sync/reload and concurrent-save protection.

Production Vite build passed and PWA manifest/service worker were generated. Existing offline-check passed for manifest icons and app-shell precache. Browser QA used an explicitly labelled synthetic-account fixture, with no live Supabase requests. Verified a real UI lesson checkbox created today's entry automatically, track/type filters, day details, arrow/Enter calendar navigation, persistence after reload, and desktop/mobile layout. The embedded 375px-wide mobile view had no page horizontal overflow; its calendar scrolls internally and uses larger day targets.

Real authenticated cross-device sync and physical-device installed-PWA behavior remain for your manual verification. Preview-only synthetic history and auth/cloud fixtures are excluded from this patch; your actual heatmap starts from new recorded actions.
