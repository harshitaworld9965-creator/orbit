# Orbit — Learn in your own rhythm

A personal sequential curriculum tracker. Approved neobrutalist visual identity: lilac, lime, pink, thick outlines, hard shadows and custom SVG cartoon illustrations.

## Run locally

Use Node 22.12+ or Node 24. Open a terminal in this folder:

```
npm install
npm run dev
```

Open the Local URL Vite prints. For a production build, run `npm run build`; the output is in `dist/`. Run the nine domain checks with `npm test`.

## Implemented frontend

- Today: Empty, Low, Steady and High energy check-in; suggested durations; break/resume; next unfinished topic independently for every subject.
- Roadmap: all stages, modules and individual concepts from both definitive PDFs. Expandable module checklists; progress by module, stage and subject.
- Edit roadmap: add, rename, delete and reorder subjects, stages, modules and topics. Earlier/Later controls work by keyboard and touch. IDs remain stable. Deleting a parent deletes its subtree; confirmation and an undo control are provided. Undo restores the original subtree while retaining subsequent progress elsewhere. The undo record lasts until another deletion or a page reload.
- Progress: overall completed topic count, percentages, subject and stage breakdowns, and a constellation with one dot per topic for curricula up to 600 topics. Larger custom curricula show a percentage instead of thousands of dots.
- Local saving: curricula, manual completion, preferences, current-day energy and break status persist in this browser. Reloading never reseeds an existing valid save. Multiple tabs in the same browser receive updates; simultaneous edits use the latest save.
- JSON backup export and validated restore, with confirmation before replacement. Invalid saved data is left untouched, with a recovery download and explicit fresh-start option. Saving failures are shown visibly.
- Lilac and Bubblegum palettes, responsive layout, labelled controls, native focus-trapped dialogs and reduced-motion support.

Every imported concept starts unchecked. Energy changes duration suggestions only; it cannot reorder or skip concepts. There are no deadlines, streaks, timers or pressure mechanics.

## Definitive source content

| Curriculum | Stages | Modules | Concepts |
| --- | ---: | ---: | ---: |
| AI Engineering V3.1 | 6 | 24 | 152 |
| Design Engineering V1.0 | 6 | 24 | 144 |

Source terminology, hierarchy and column sequence are preserved: left column top to bottom, then right column top to bottom. Original weekly headings are provenance only. The app displays sequential module numbers without calendar dates or deadlines. Design stage projects are optional reference briefs, not extra checklist concepts. Original non-checklist PDF pages remain in sourceReferencePages metadata and are not used as application schedules.

`data/*.json` contains source PDF hashes and per-concept page/bounding-box provenance. `data/verification.json` records the source checks. The original verified imports were compared concept-by-concept with words independently extracted inside each PDF bounding box. Domain tests check counts, initial state and identity uniqueness.

## Project files

- `src.jsx`: three pages, editor, dialogs and browser storage wiring.
- `illustrations.jsx`: original SVG mascot and icon components.
- `style.css`: approved styling and responsive rules.
- `model.mjs`: pure curriculum operations, stable IDs, progress, validation and persistence helpers.
- `model.test.mjs`: meaningful domain and storage regression checks.
- `data/`: full immutable seed curricula and verification report.

The browser save key is `orbit.frontend.v1`. The stored object has schemaVersion, curricula, palette, checkIn and paused. Initial imported IDs are deterministic; user additions use crypto.randomUUID(). Never regenerate IDs from edited titles or positions. Arrays are the editable sequence. Source seed files remain unchanged when the user edits their personal copy.

## Current boundary and next steps

This delivery is a complete frontend, not a hosted, synchronized product. Supabase authentication, database persistence, cross-device sync, PWA installation and Vercel deployment remain unimplemented. No backend services, repository, Git commits or deployments were created. The user owns those steps.

The standalone HTML is a bundled build for trying the app without installation. Fonts, styles and scripts are embedded. Browser-local saving depends on the browser allowing storage for that origin or local file; the UI reports blocked or full storage. Clearing browser data can erase local progress, so save a backup before changing devices, origins or hosting. The frontend source is the recommended base for the later Supabase and Vercel work.

Validation: nine domain tests and production build passed. Browser checks covered complete curriculum counts, checkbox persistence across reload, new subject/stage/module/topic creation, deletion confirmation and restoring checked nested content. Temporary verification data was removed afterwards. Mobile-specific browser emulation, backend synchronization, PWA and deployment checks remain for their later phases.
