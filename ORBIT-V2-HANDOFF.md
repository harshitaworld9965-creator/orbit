# Orbit · Coding Fluency Lab V2.0 handoff

Prepared from existing Orbit main commit e4bfe62cadf58328e3a7aa9bb4a7bc46e863981b. This patch extends that app; it is not a new app. Source files are prepared locally; your VS Code folder is not directly mounted here. No staging, commits, pushes, deployment or production state writes were performed.

## What changes

V2.0 is the primary view of the existing Coding Fluency track. The original six-stage, 24-module, 144-concept hierarchy remains the secondary Skill matrix, with the same IDs, edits, ordering and fluency. It is not a second active learning track. AI Engineering and Design Engineering seed files are unchanged and excluded from this patch.

The primary roadmap has 7 stages, 29 project blocks, 184 milestones and 553 subsections. Repeated project families describe evolving repositories; there are 19 families. Every milestone shows its concept links. The 19 additional integration concepts have their own fluency records in the secondary matrix; AI Engineering is not modified.

Today resumes the project lesson, rather than choosing a skill concept. Project checkboxes never modify fluency. Progress shows project learning separately from the original skill progress. Overall concept totals retain their original meaning and do not mix lesson checkboxes into fluency.

New fields support one resume pointer/active project, guided mode by default, optional independent mode, deferred lessons and concept reminders, an editable pattern library, and project substitutions with explicit concept coverage and replacement history. Independent/Fluent updates require a work-evidence note and explicit confirmation; existing states are preserved without retroactively demanding evidence.

## Required Supabase migrations: NONE

The existing public.orbit_user_state table stores the state as JSONB and already supports these additive fields. Authentication, the cloud adapter, revision checks, and RLS are unchanged. The existing RLS policies were inspected: authenticated owner-only SELECT, INSERT and UPDATE, with owner checks for both existing and resulting rows. The revision/updated_at trigger was also inspected.

The client data upgrade adds `projectLearning` to the existing Coding Fluency track inside the user's state. It does not replace the state row or reseed other curricula. It runs only after cloud hydration using the existing sync controller and archives the previous state locally first. A storage failure while archiving blocks that upgrade. Repeated loads are idempotent.

Canonical ordinal concept codes such as 01.03 are mapped to existing cfl-m01-t03 IDs. Nonstandard IDs can match exact module/topic names. Ambiguous or missing records are reported in the UI and left untouched; they are not recreated or downgraded. There were zero unresolved mappings against the checked-in V1 seed. Private live progress was not downloaded or migrated during preparation.

The V2 source uses underscore fluency codes; the app retains its existing hyphenated codes to keep saved progress compatible. Root save schemaVersion stays 1. V2 records have projectLearning.version = 2. The authoritative V2 content is a bundled static JSON file, not a duplicated user-state copy.

## Environment

Keep your existing VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY. No new environment variables, API keys, paid services or dependencies are required. Do not expose a service-role key.

## Apply and verify — complete in this order

1. In your current working Orbit app, open Roadmap and Save backup. Keep that downloaded JSON and a copy of your project folder.
2. Extract this patch into the existing project root beside package.json. Keep the data/ directory structure. Replace matching files only; do not delete other files. If you edited one of these files since the baseline commit, merge it rather than blindly replacing it.
3. Run `node --test model.test.mjs sync.test.mjs fluency.test.mjs project-roadmap.test.mjs`, then `npm run build`, then `node offline-check.mjs`.
4. Run `npm run dev`. Using your own authenticated account WILL perform the additive state upgrade and sync it to your existing Supabase row. This is the first real progress migration; none was applied by the assistant. Keep other devices closed during this first check. A local recovery snapshot is saved before upgrading, and your downloaded backup is the independent recovery copy.
5. Confirm AI/Design completions and original Coding Fluency levels remain exactly as before. Check Project roadmap / Skill matrix views. If a mapping warning appears, stop and share its codes; do not reset progress.
6. Review the suggested FORMA lessons. Select only what you have completed, then Confirm selected lessons. Verify the navigation divider and spacing lesson S01.P01.M05.03 before checking it; the resume pointer then advances to hero typography S01.P01.M06.01. Suggested lessons are not automatically marked complete.
7. Test one lesson checkbox, refresh, and confirm the lesson and resume are saved while fluency is unchanged. Test a pattern edit, deferral and independent-fluency evidence dialog. Check your phone-width layout locally where possible.
8. Inspect the changed files yourself. Stage only this patch's source, data, tests and documentation. Keep .env.local, node_modules, dist and roadmap backups out of Git. Use Source Control to stage, then commit with `Upgrade Coding Fluency Lab to project-led V2.0`.
9. Push only when ready for deployment. Pushing the connected branch may automatically trigger Vercel. You own both this push and any manual deployment in Vercel; no automation was triggered during preparation.
10. After Vercel is Ready, open the updated app in the browser and installed PWA, accept any update prompt/reload, and sign in with the same account. Verify progress on the phone and tablet. Update older clients before editing V2 records. Test offline launch after one successful online load; reconnect and check pending changes save. Conflicting device edits continue to pause saving for manual recovery rather than merge automatically.

## Validation performed

- All 34 automated tests passed: original model and sync behavior plus migration, five-state fluency, original ID preservation, unmatched/ambiguous mappings, separate lesson progress, deferrals, patterns, coverage history, independent evidence, simulated two-client reload and account-cache isolation.
- PDF/reference verification: all stage, project, milestone, subsection, original-concept and integration-concept titles found; all 553 subsection titles found in exact sequence. Counts 7 / 29 / 184 / 553 / 144 / 19 match the source. All milestone mappings resolve in both directions. Verification receipt includes source SHA-256 values.
- Production Vite build passed. PWA manifest and service worker generated. Application-shell JS/CSS assets and index.html were verified in the precache; authenticated Supabase responses are not cached by the service worker.
- Browser QA used a separate synthetic-account fixture with no live Supabase requests. Checked desktop project navigation, navigation completion → hero resume, pattern creation/reload, preserved original fluency, independent-evidence dialog, Stage 7 prerequisite guidance, and a 375px content-width embedded phone layout without horizontal overflow.

## Unverified checks and limitations

No real authenticated cross-device sync, sign-in with a second real account, actual phone/tablet PWA installation or offline startup was performed. Mocked sync and inspected policies do not substitute for those deployment checks. No production progress was read or changed: automatic approval review rejected an unscoped full-record read as potentially exposing other users' data. The work continued with synthetic fixtures and a client-side recovery backup; there is no live-data backup in this patch.

Existing offline behavior is retained: a previously loaded account can work from its cached state, but cloud access still requires a network and first-time authentication is not available offline. Offline concurrent edits use existing conflict recovery. Do not restore an old pre-V2 backup unless intentionally rolling back the roadmap; it does not contain subsequent V2 lesson records. Do not clear browser storage when pending unsynced work exists.

## Changed/new files

Modified: src.jsx, model.mjs, curriculum-upgrade.mjs, FluencyTopic.jsx, fluency.test.mjs.
New: ProjectLab.jsx, project-lab.css, project-roadmap.mjs, project-roadmap.test.mjs, offline-check.mjs, data/coding-fluency-v2.json, data/coding-fluency-v2.verification.json, this handoff and patch checksum manifest.

Auth components, Supabase client/adapter, sync core/hook, PWA configuration/icons, existing main stylesheet, dependencies and AI/Design curriculum files are not included or changed.
