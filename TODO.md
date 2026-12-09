# TODO

Design source: Figma "Modest Human Brands" > "Desktop - MDrive" (sections: Setup (connect, then move your media), Browse, Upload, Review, Release). Last compared with the code on 2026-11-14; backend sync (review, media detail, file facts) and the dev proxy port fix added after that.

Latest full comparison (2026-12-04) added the new Analytics section and the code-drive membership rule on `x-user-id`.

## Cross-repo sync (see `docs/integration-audit.md`)

- [ ] Upload pipeline between code-drive and code-media does not complete today (missing `x-api-key` on both directions, file-name and `mediaId` mismatch, photo dimensions, media URL pointing at code-media). Needs fixes in the other two repos (plans, not applied: `docs/patch-plan-mdrive.md`, `docs/patch-plan-mmedia.md`, including GPU-with-CPU-fallback in MMedia and Docker verification); this app needs no change

## Design vs code gaps: frontend only (existing API is enough)

- [ ] Comment resolve and ⋯ menu (edit, delete): need endpoints in code-drive
- [ ] Timeline entries and reply field show the version ("on v2"): comments need a version from code-drive

## Needs API changes in code-drive first

- [ ] Release banner names the requester ("Sarah Connor submitted a review"): the API gives no name, so the text says "The client"
- [ ] Released files are not shown a "Release approved" card with Undo as in the design; Undo is a button in the banner
- [ ] Versions: the trigger button position is not in the design; a version has no status of its own (chip shows the media status on the current version only); compare shows two versions, no slider or overlay; thumbnails per version are the presigned original (large files load slowly)
- [ ] Video: the real CDN must serve `/media/video/s_1280x720/<slug>` (code-drive still redirects every /media request); no thumbnail on the scrub bar; the 2 second pin window is a guess
- [ ] Media search and filter query params on `GET /api/projects/:projectId/media`
- [ ] Projects page has no "Plan" filter tab (new projects show under All only); no client or description fields; no "Archive" or "Edit project" (1.3)
- [ ] Bulk media selection for move and delete (endpoints exist, no design)
- [ ] Zip card has no percentage or "176 MB of 284 MB" (the API reports only preparing or ready, so the bar pulses); the saved file is named by the server, not "<project>.zip" (the link has no file name header)

## Larger features designed but not started

- [ ] Migration wizard, real: needs a migration API; destination check and integrity check, Verified and Failed counts, Pause, "Run in background"
- [ ] Migration review steps: "Three things need you" screen, duplicates review (Compare, Duplicate Photo and Video), assign project for unassigned files, file names preview, "View migration log"
- [ ] Setup design polish: the Storage frames use a three-tab header and the Access frame has no "Step 1 of 3" label, while the code uses one shared step shell; align the frames and the shell
- [ ] Storage landing screen (Figma "Setup 2 of 3 · Storage"): list connected storages, Add storage, reachable after setup (today migration is only reachable during first-run setup)
- [ ] Service worker registration fails in the nginx build (`/sw.js` 404 or wrong type); check the vite PWA output and the nginx location
- [ ] Migration plan card shows sample figures (mock) and no real connection or bucket names; steps 2 and 3 and the moving and done screens still use the old layout (cycle 11)
- [ ] Analytics: needs a real endpoint (views, downloads, comments with previous period, per-day views, top projects, sources, devices, countries); project side panel (1.2) and project card menu (1.3) not built; header on the page has no search or "New project"
- [ ] Migration (cycle 11, skipped on purpose 2026-12-07): screens 8.4 to 8.11 and the real migration API are not built; steps 2 and 3, moving and done keep the old layout and the mock run
- [ ] Live streaming (P7): skipped for now on the user's say
- [ ] System row in Analytics (P8): skipped for now on the user's say