# Orbit · Progress and navigation refinement

Baseline: main commit 74b1ae53c47b4364fea97f5ed649cfe5adac0b52. Apply to the existing V2 Orbit application. This is a small source patch, not a new project.

## Included changes

- Progress has Concepts / Project lessons buttons. Each displays its own count; selecting one updates the main count, percentage bar and constellation. One lesson = one dot; the 144 original Coding concepts remain separate. Concepts retains the existing 440-concept totals and partial fluency behavior. The 19 integration skills remain separately labelled on the Coding card, rather than silently changing the concept denominator.
- Project view includes all seven stage lesson bars. Coding Fluency's main ring represents project completion, with skill fluency clearly secondary and the original skill-stage bars in an expandable section. AI and Design progress remains available through Concepts.
- Project percentages use one decimal place so a single checked lesson contributes visibly (1 / 553 = 0.2%), rather than displaying 0% until several lessons are completed.
- The selected view is saved in the existing signed-in account state at optional uiPreferences.progressView. Existing saves remain valid; the default is Project lessons when a V2 track exists, otherwise Concepts. Changing this preference syncs through the existing adapter. No curriculum or progress records are rewritten by selecting a view.
- Today has a clear Continue learning panel with the active project and next lesson. Resume opens and focuses the current lesson in the roadmap.
- Compact Stage and Project selectors replace the large stage sidebar and multi-card project chooser. Every stage and project remains accessible in canonical order. Browsing does not change the saved active project unless explicitly requested.
- Milestone concepts are expandable so the selected project's lessons get more space. Guidance, patterns, deferrals, substitutions, lesson checkboxes and skill editing retain their existing functionality. Search, new animations and changes to deferral behavior are not included.
- Smaller mobile headings, responsive progress cards and more restrained shadows retain Orbit's neobrutalist lilac/mint/lime design.

## Files

Modified: src.jsx, ProjectLab.jsx.
New: ProgressPage.jsx, progress-view.mjs, orbit-ux.css, progress-view.test.mjs, this guide and UI-PATCH-SHA256.json.

No changes to curriculum JSON, model, migration, auth, database adapter, sync controller, existing stylesheet, dependencies, PWA config or environment settings.

## Install and check

1. Extract the patch and copy its files into your existing Orbit project root beside package.json. Replace matching files only. If these source files were edited after the baseline commit, merge them instead of replacing your changes.
2. Run:

```bash
node --test model.test.mjs sync.test.mjs fluency.test.mjs project-roadmap.test.mjs progress-view.test.mjs
npm run build
node offline-check.mjs
npm run dev
```

3. Open the local app. Progress should show Concepts and Project lessons with separate counts. Switch views, refresh, and check that your choice remains. Use keyboard Enter/Space as well as touch or mouse.
4. Check one actual lesson and verify its Project lessons count, dot and stage bar increase while concept progress remains unchanged. Undo the checkbox if it was only a test.
5. Check Today → Resume learning and the Stage/Project selectors. Check mobile layout and original AI/Design and skill matrix behavior.

## Validation

All 38 automated tests passed (34 existing tests plus four focused tests for project totals/dots, independence from fluency, remembered view/account cache isolation, and legacy/empty saves). Production build passed; the existing offline-check confirmed manifest and application-shell precache output.

Browser QA used a separate mock-account fixture, without live Supabase requests. Verified keyboard switching, 440 concept dots vs. 553 lesson dots, remembered selection after reload, immediate checked-lesson count/dot/bar updates, direct resume focus, all seven stage options and embedded 375px content width without horizontal overflow in Progress and the roadmap.

Real authenticated cross-device sync and installed-device PWA behavior were not exercised. The existing sync and PWA configuration are unchanged; verify the account preference on your other devices after your deployment.

## Supabase / Git / deployment

No Supabase SQL migration, new dependency or environment variable is required. Only the optional account UI preference is added through normal state saving.

No files were staged, committed or pushed; nothing was deployed. You control those steps. When local checks pass, review and stage only this patch's files, commit, then push when ready. A push to your Vercel-connected branch can deploy automatically. Do not stage .env.local, node_modules, dist or personal backups. Update/reload installed clients after deployment.
