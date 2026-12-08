# Orbit · Portfolio Lab V1.0

Prepared against main commit ecba2f37626c6eb3f5a1e69bf057f5dffe19f4bd. This patch extends the existing React/Vite Orbit app. No files were staged, committed or pushed. No deployment or live progress write was performed.

## What is included

Portfolio Lab is a fourth track, with a peach accent and briefcase icon. Its projects use Project → Phase → Module → Checkpoint, independently from the three learning curricula. Existing AI, Design and Coding Fluency curriculum JSON and progress are retained.

Initial register:
- System Studio: Ready; all 12 phases, 40 modules and 215 supplied checkpoints in order. Every checkpoint starts Not started, with no completion date/history. The eight release milestones are included.
- Signal and Statute: Planned, with exactly the supplied descriptions/roles and no detailed roadmaps.

System Studio's source data is in data/portfolio-register.json, not embedded in UI components. The proposed TypeScript/testing stack is project content; Orbit itself remains JavaScript and uses its existing dependencies. No design identity, detailed architecture or start date for System Studio has been chosen.

## Managing projects

Use Add project to create a project without editing source or redeploying. Edit project handles name, description, target roles, competencies, proposed technologies, notes, and optional http(s) repository/deployment links. Project status is independently selectable: Planned, Ready, Active, Paused, Completed, Archived. Continue working resumes the saved checkpoint and sets a Planned/Ready/Paused project Active.

Use Edit roadmap to add/edit/reorder/remove phases, modules and checkpoints, or add/edit release milestones and their linked phases. Removed roadmap items go to a recoverable list inside the project with their original IDs and completion history. Restore parents before children. Projects are archived rather than permanently deleted.

Checkpoint choices are Not started, In progress, Completed, Deferred. In progress/Resume here sets the resume pointer. Completed records the exact timestamp, local date and time zone automatically. Reopening retains the last completion and historical dates; completing again adds history. Deferred remains incomplete but is skipped by the automatic next-checkpoint action. Project status is metadata and does not silently mark all its checkpoints completed.

Archived projects are excluded from active portfolio counts and overall project progress. Paused projects retain their contribution. Archived records, notes, dates and past heatmap entries are retained. Restore project restores its previous status.

## Progress and heatmap

The existing Concepts view retains its 440 original-concept meaning. The Project progress view combines Coding Fluency lessons with non-archived portfolio checkpoints, with unique point IDs and separate per-project cards. Initially this is 553 + 215 = 768 project steps; Signal and Statute have no denominator until a roadmap is added.

Portfolio checkpoint completions enter the existing heatmap once per checkpoint/local day, using the existing lesson event shape plus additive source:'portfolio' metadata. The new Portfolio checkpoints filter separates them from Coding project lessons. The action's recorded clock is reused for both the checkpoint date and activity, including across local midnight. Reopening/rechecking on the same day does not inflate daily activity. Archiving/removing content does not erase its past activity.

## Release milestones

Milestones derive achievement from their linked phases. The initial phase links are an implementation interpretation of the supplied milestones and can be edited in the app:
M01: phase 1; M02: phases 2–4; M03: phase 5; M04: phase 6; M05: phases 1–8; M06: phase 9; M07: phases 10–11; M08: phase 12.

M05 — Apply-ready public release — is independently achieved after phases 1–8 (145 checkpoints). Phases 9–12 are not required to begin applying for jobs. Completing all of System Studio is a separate achievement.

## JSON import and stable IDs

Import JSON validates before saving and shows a review with added/updated projects. Accepted formats are a single project or {"schemaVersion":1,"projects":[...]}. Files must be smaller than 5 MB. Export JSON provides a full round-trip example with stable IDs, progress and dates.

A minimal new roadmap is:

```json
{
  "schemaVersion": 1,
  "projects": [{
    "id": "my-new-portfolio-project",
    "name": "My next project",
    "description": "A project I want to explore.",
    "status": "planned",
    "targetRoles": ["Frontend Engineer"],
    "competencies": [],
    "phases": [{
      "id": "my-project-discovery",
      "title": "Discovery",
      "modules": [{
        "id": "my-project-definition",
        "title": "Product definition",
        "checkpoints": [{
          "id": "my-project-problem",
          "title": "Define the problem statement.",
          "status": "not-started"
        }]
      }]
    }]
  }]
}
```

Missing IDs receive UUIDs on first import. Export afterwards and reuse those IDs for updates. Every project/node/milestone ID must remain globally unique, including removed content. Different project IDs with the same name or source key are rejected as duplicates. Re-importing the same IDs updates matching roadmap titles and appends missing items; it does not duplicate the project, remove local content or reset statuses, completion history, notes, resume pointers, roles or links. Existing node order is preserved. Use the app's editing controls for explicit removals/reordering and project metadata changes.

Imported complete checkpoints must include valid original completion metadata; otherwise import them as Not started. Imports do not invent heatmap activity or completion dates. Importing another user's export into your own account creates your own copy; no shared account data or authorization identifiers are imported.

## Supabase migrations: NONE

The existing public.orbit_user_state table has user_id, JSONB state, revision and updated_at. Schema, constraints and RLS metadata were inspected read-only. RLS is enabled with authenticated owner-only SELECT/INSERT/UPDATE policies, including both USING and WITH CHECK on UPDATE. No private user rows were retrieved.

Portfolio projects are added inside the authenticated owner's existing state. The root schemaVersion remains 1. The portfolio track has kind:'portfolio', stages:[] for curriculum compatibility, and projects:[...]. The one-time portfolio-lab@1.0.0 import marker prevents reseeding after intentional removal. Upgrade runs only after cloud hydration and uses the existing pre-upgrade local recovery snapshot and revision-safe save flow. Repeated loads do not reset it.

There are no new environment variables, API keys, dependencies, auth flows or tables. Keep VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY as they are. The existing adapter, sync controller and PWA configuration are unchanged.

## Apply and verify

1. Extract this ZIP into the existing Orbit root beside package.json, preserving data/. Replace matching files only. Merge rather than overwrite if you edited an included file since the baseline commit.
2. Run in the project terminal:

```bash
node --test model.test.mjs sync.test.mjs fluency.test.mjs project-roadmap.test.mjs progress-view.test.mjs learning-activity.test.mjs portfolio.test.mjs
npm run build
node offline-check.mjs
npm run dev
```

3. Sign in locally. This first real account load will add and sync the new track to the existing state row. The assistant has not applied that live data upgrade. Confirm all prior tracks/progress are intact and System Studio is Ready with zero completions.
4. Test a checkpoint, its date, heatmap entry and project count. Try edit/reorder, remove/restore, archive/restore, JSON export/import and a new project. Wait for Saved to your account, then refresh.
5. Inspect tablet/phone/desktop layouts. After your deployment, update/reload installed clients and verify the same project/checkpoint on another device using the same account. Test pending offline edits/reconnect and the existing conflict/backup flow. Old cached builds do not manage Portfolio Lab and should be updated before use.

## Manual Git and deployment commands

Review changes first. Stage only the patch files:

```bash
git status
git add src.jsx model.mjs curriculum-upgrade.mjs progress-view.mjs ProgressPage.jsx LearningRhythm.jsx learning-activity.mjs PortfolioLab.jsx PortfolioIcon.jsx portfolio-core.mjs portfolio.css portfolio.test.mjs data/portfolio-register.json fluency.test.mjs project-roadmap.test.mjs progress-view.test.mjs PORTFOLIO-LAB-HANDOFF.md PORTFOLIO-PATCH-SHA256.json
git diff --cached --stat
git commit -m "Add Portfolio Lab with editable project roadmaps"
```

When you are ready to deploy:

```bash
git push origin main
```

Pushing the connected branch may automatically trigger Vercel. You own the push and any deployment/promotion. Keep .env.local, node_modules, dist and personal backups out of Git. No Vercel setting change is required.

## Files changed

Modified application files: src.jsx, model.mjs, curriculum-upgrade.mjs, progress-view.mjs, ProgressPage.jsx, LearningRhythm.jsx, learning-activity.mjs.
New application/data files: PortfolioLab.jsx, PortfolioIcon.jsx, portfolio-core.mjs, portfolio.css, data/portfolio-register.json.
Tests: new portfolio.test.mjs; fluency.test.mjs, project-roadmap.test.mjs and progress-view.test.mjs updated for the fourth-track and 768-step expectations while retaining the existing assertions about progress preservation and synchronization.
Documentation: this handoff and patch checksum manifest.

## Validation and limitations

70 automated tests passed: the existing 51 plus 19 portfolio tests. They cover exact seed counts/unstarted state, preservation of all existing tracks/preferences/history, automatic dates and same-day activity deduplication, concept/project separation, archive/restore totals, independent resume, metadata/safe URLs, add/edit/reorder/remove/restore at every roadmap level, apply-ready independence, import round trips/repeated imports/progress preservation, duplicate/unsafe/colliding IDs, release milestones, mocked two-device sync and account-cache isolation. Existing tests were updated only for the new track count and project denominator.

Production build and PWA manifest/service worker generation passed. Existing offline-check passed. Browser QA used a synthetic account without live Supabase requests. Checked checkpoint completion/date, next step, heatmap/project count, archive/restore, removal/restoration of a completed checkpoint, adding a project without source edits, JSON import preview/apply, retention after reload, desktop layout and embedded tablet (1009px content) / phone (375px content) layouts without page overflow.

Real authenticated cross-device sync, a second real account's access denial, and physical-device installed-PWA/offline operation were not exercised. Inspected RLS metadata and mocked sync tests are evidence of the design, not a substitute for those live checks. Concurrent edits retain Orbit's existing conflict-recovery behavior rather than introducing automatic merging. No live data was migrated and no deployment was performed during preparation.
