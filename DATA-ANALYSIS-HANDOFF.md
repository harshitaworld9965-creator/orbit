# Orbit — Data Analysis update

## Apply this update

This is a file patch for your existing Orbit app, on top of the Portfolio Lab V1 patch supplied earlier. Apply the Portfolio Lab patch first if you have not copied it into your project yet. This archive contains only the 13 files added/changed for Data Analysis; it does not replace your entire project. Do not copy any older patch over this one afterward.

1. Extract this ZIP. Copy its files into the existing Orbit project root, preserving the `data/` folder and replacing matching files. Keep all other existing files, including your environment configuration and public/PWA assets.
2. In your project terminal run:

```sh
npm test
npm run build
node offline-check.mjs
npm run dev
```

No dependency installation is needed if the existing Portfolio Lab app already runs. The package change only makes `npm test` run all test files.

3. Sign in normally. The cloud baseline loads before the additive curriculum upgrade. Open Roadmap → Data Analysis. Expect five stages, 15 modules, 90 checkpoints and five milestones. Every newly added checkpoint starts Not started.
4. Change a checkpoint's fluency. Check its module/stage/track progress, Concepts progress and the heatmap. Wait for Saved to your account, reload, then check your other device. Existing project progress is intentionally separate.

Nothing was staged, committed, pushed or deployed. You handle those steps after your local verification.

## Content and UI

The supplied JSON is preserved byte-for-byte in `data/data-analyst-orbit-syllabus.json`. An adapter maps name → title and checkpoints → concepts, using the existing five-level fluency model. All source stage/module IDs, terminology, ordering, project skills and milestone-to-module links are retained. Checkpoint strings receive deterministic IDs based on original module ID and original position. Editing or reordering afterward retains their saved IDs.

The five stages contain 17, 17, 24, 18 and 14 checkpoints. The four portfolio-project modules are Sales Performance Review, Customer and Order Analysis, Business Performance Dashboard and End-to-End Business Case Study. They live exclusively inside Data Analysis, have the same expandable modules/fluency controls as learning modules, and show the exact supplied skills. No Portfolio Lab projects, links, imports, events or totals are created from them.

Data Analysis has a teal chart icon/accent. Today shows its independent next unfinished checkpoint. Roadmap uses the existing stage navigation, expandable modules and editing tools. The Milestones disclosure links to the corresponding modules and derives achievement from their checkpoint completion. Removing a linked module shows it as unavailable rather than achieved.

Not started / Understood / Practised with guidance / Independently implemented / Fluent contribute 0 / 25 / 50 / 75 / 100 percent fluency, matching Orbit's established controls. Fluent is fully complete; earlier states contribute partial progress without skipping the next checkpoint. Milestones require every linked-module checkpoint Fluent.

All Data Analysis checkpoints, including project-module checkpoints, appear in the existing **Concepts** progress view. The initial concept denominator increases from 440 to 530, without changing previous completion counts. The separate Project progress view continues counting Coding Fluency lessons and active Portfolio Lab checkpoints; its denominator is unchanged by Data Analysis. The heatmap automatically includes Data Analysis in the track filter. Fluency increases and completion record the action's local date, using the existing one-record-per-item/per-day rule; import/hydration invents no historical activity.

## Preservation and storage

The one-time import marker is `data-analysis@1.0.0`. Existing tracks, activity and preferences are left intact. An existing Data Analysis tab is matched by canonical ID, saved syllabus ID or exact case-insensitive title. Its nodes are matched by stable ID or exact title; saved IDs, progress, edits and ordering take precedence, missing source nodes are appended, and milestone links resolve preserved module IDs. Multiple matching tabs or global ID collisions cause a visible migration error rather than an automatic destructive merge. After the first successful import, later source reloads do not reseed deleted or reordered content.

No Supabase SQL migration is required. The existing `orbit_user_state.state` JSONB stores the additive track, using the same authenticated-user queries, revision checks, account cache and synchronization. Authentication, cloudStore, synchronization code, PWA config and existing curriculum JSON are unchanged. Portfolio Lab's project register is byte-identical to the previous patch.

## Files changed for this update

- `data/data-analyst-orbit-syllabus.json`: supplied authoritative syllabus, unchanged.
- `data-analysis.mjs`: JSON adapter, additive migration and linked milestone calculation.
- `DataAnalysis.jsx`: chart icon, milestone disclosure, module-type/skills metadata.
- `data-analysis.css`: scoped teal styling and responsive controls.
- `curriculum-upgrade.mjs`: runs the new upgrade after existing upgrades, after cloud hydration.
- `src.jsx`: Today card, Data Analysis tab, real roadmap/fluency controls and module metadata.
- `ProgressPage.jsx`: Data Analysis card/icon and clearer Concepts progress description.
- `data-analysis.test.mjs`: nine source-fidelity, migration, progress, editing, activity and synchronization tests.
- `fluency.test.mjs`, `portfolio.test.mjs`, `project-roadmap.test.mjs`, `progress-view.test.mjs`: expected five-track/530-concept counts; existing behavior assertions retained.
- `package.json`: `npm test` now runs the complete test suite.

The archive also contains this handoff and a SHA-256 manifest for the 13 update files.

## Verification completed

- All 79 automated tests passed, including all existing regression tests.
- Exact hierarchy, every checkpoint string/sequence, module types/skills, progress labels and milestone links were compared to the supplied JSON.
- Production Vite build passed; PWA manifest, maskable icon and full app-shell precache check passed.
- Browser QA used a separate synthetic account with fake local cloud storage: five-track navigation, opening project modules from milestones, fluent and partial states, Concepts totals, heatmap detail, and reload persistence verified.
- 390px phone and 1024px tablet iframe layouts and 1348px desktop preview checked. No horizontal document overflow in the phone/tablet curriculum, and the phone fluency control worked.
- Two-device revision synchronization/account isolation covered by synthetic tests. Your live Supabase account, actual devices and deployed service-worker update still need the manual smoke check above; no live user progress was read or written during QA.
