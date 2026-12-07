# TODO

Design source: Figma "Modest Human Brands" > "Desktop - MDrive" (sections: Setup (connect, then move your media), Browse, Upload, Review, Release). Last compared with the code on 2026-11-14; backend sync (review, media detail, file facts) and the dev proxy port fix added after that.

Latest full comparison (2026-12-04): `docs/design-change-list.md`. It adds the new Analytics section and the code-drive membership rule on `x-user-id`; where the lists below differ, that file is newer.

## Done

- [x] Vue 3 + Vite-Plus single-page application setup
- [x] Browser credential access screen (`/access`) with localStorage persistence
- [x] Projects catalog grid with status filtering (`/projects`)
- [x] Project media browser with review status tabs and counts (`/projects/:projectId`)
- [x] Full-screen media viewer modal with zoom and filmstrip navigation
- [x] Pinned spatial review comments on images, with threaded replies
- [x] Direct-to-storage batch file uploader dialog (progress, retry, cancel)
- [x] Asset approval and rejection action triggers
- [x] Presigned asset download handler (released files only)
- [x] Submit review dialog, sends the note to `POST /api/projects/:id/review`; Submit is disabled while files are still in review (the API answers 409)
- [x] Lucide icons in the viewer toolbar, tiles, back link and upload dialog (replaces text glyphs)
- [x] Upload dialog polish: dropzone icon, per-file icon, "4 GB max each" hint
- [x] Reject dialog: a reason is required; it is posted as a comment, then the status becomes rejected (undoing a rejection skips the dialog)
- [x] Multi-select on released tiles with the bottom bar (N selected, Clear, Download N files); one file downloads as it is, several as a zip (cycle 5)

- [x] Access errors match the code-drive membership rule: User ID must be a Notion page id, and the server reason (for example "Unknown organization") is shown on the access page

- [x] Visual parity pass (Cycle B in `docs/design-change-list.md`): header search, status colours and labels, toolbar Search and Filter, tile footer, grid spacing, viewer buttons, reject card, Submit review dialog

## Cross-repo sync (see `docs/integration-audit.md`)

- [ ] Upload pipeline between code-drive and code-media does not complete today (missing `x-api-key` on both directions, file-name and `mediaId` mismatch, photo dimensions, media URL pointing at code-media). Needs fixes in the other two repos (plans, not applied: `docs/patch-plan-mdrive.md`, `docs/patch-plan-mmedia.md`, including GPU-with-CPU-fallback in MMedia and Docker verification); this app needs no change

## Design vs code gaps: frontend only (existing API is enough)

- [x] Header search field (centered; "Search projects" / "Search media"); media search filters loaded items
- [x] Media toolbar: Search and Filter controls next to the sort toggle (type filter on loaded items; status uses the review tabs)
- [x] Floating upload progress card after the dialog is dismissed ("Uploading 3 files, 1.2 GB of 1.4 GB, 2 of 3 files, 1 min left"); uploads keep running across pages
- [x] Upload dialog: uploading starts as soon as files are added; footer is Cancel and Continue
- [x] Pin popovers on the stage: hover bubble (name, time, text), inline "Add a comment" composer at the pin, comment popover with Reply and close; Comment button in the viewer bar
- [ ] Comment resolve and ⋯ menu (edit, delete): need endpoints in code-drive
- [x] Comment author: the API takes name and role from the verified member (`GET /api/access` gives the name shown in the header)
- [x] Activity timeline: comments and replies in time order, "Reply to <name>" field below
- [ ] Timeline entries and reply field show the version ("on v2"): comments need a version from code-drive
- [x] Projects page subtitle "N projects · M awaiting your review" from the API totals
- [x] Release request banner and tile chips (Awaiting, Held back, Released) (cycle 4)

## Needs API changes in code-drive first

- [x] Submit review endpoint `POST /api/projects/:id/review` (409 while pending; stores note and time in Notion "Review Note" and "Reviewed At") and dialog connected. Not yet run against real Notion
- [x] Release flow (cycle 4): Submit review also requests release for the approved files; team sees "Review release" with per-file hold back, approve release and Undo release; new Awaiting tab (awaiting + held); Submit review is hidden for the team
- [ ] Release banner names the requester ("Sarah Connor submitted a review"): the API gives no name, so the text says "The client"
- [ ] Released files are not shown a "Release approved" card with Undo as in the design; Undo is a button in the banner
- [x] Media metadata API: `GET /api/media/:id` returns size, createdAt, uploader, EXIF (null until the media processor sends them to the upload webhook as `metadata.sizeBytes`, `durationSec`, `uploadedBy`, `exif`). Frontend: the viewer panel loads it and lists size, created, uploader, version and EXIF rows when present
- [x] Tile footer data API: list items carry `createdAt`, `version`, `sizeBytes`, `durationSec`, `uploadedBy`. Frontend: the tile footer shows uploader, video duration and version (resolution stays in the viewer)
- [x] Versions (cycle 6): "+" tile in the filmstrip opens "Upload new version" (one file of the same kind, optional change note); "Version N · History" button opens the history popover (note, uploader, Compare, Details, Back/Next, timeline); Compare shows two versions side by side
- [ ] Versions: the trigger button position is not in the design; a version has no status of its own (chip shows the media status on the current version only); compare shows two versions, no slider or overlay; thumbnails per version are the presigned original (large files load slowly)
- [x] Video review (cycle 7): player, scrub bar with timecoded dots, pins that show near their second, timecode in the timeline; code-drive gives `videoUrl` and accepts `timecodeSec` on comments
- [ ] Video: the real CDN must serve `/media/video/s_1280x720/<slug>` (code-drive still redirects every /media request); no thumbnail on the scrub bar; the 2 second pin window is a guess
- [ ] Media search and filter query params on `GET /api/projects/:projectId/media`
- [ ] Create project: "New project" button, dialog and endpoint
- [ ] Bulk media selection for move and delete (endpoints exist, no design)
- [x] Zip download (cycle 5): several selected files are zipped by the server (code-media builds it); card "Preparing download" then "Download ready" with "Save zip"; one file still downloads as it is; at most 100 files
- [ ] Zip card has no percentage or "176 MB of 284 MB" (the API reports only preparing or ready, so the bar pulses); the saved file is named by the server, not "<project>.zip" (the link has no file name header)
- [x] Project list returns `awaitingReview` per project and in `totals`

## Larger features designed but not started

- [x] First-run setup (Connect, Storage, Done) with the `onboarded` flag, like MConnect; `/access` kept for reconnecting
- [x] Storage migration wizard UI, mocked (`src/api/migration.ts`): source and destination, what to move, review, moving progress, done. Figma frames renamed into "Setup" order
- [ ] Migration wizard, real: needs a migration API (see `docs/api-contract-proposals.md`); destination check and integrity check, Verified and Failed counts, Pause, "Run in background"
- [ ] Migration review steps: "Three things need you" screen, duplicates review (Compare, Duplicate Photo and Video), assign project for unassigned files, file names preview, "View migration log"
- [ ] Setup design polish: the Storage frames use a three-tab header and the Access frame has no "Step 1 of 3" label, while the code uses one shared step shell; align the frames and the shell
- [ ] Storage landing screen (Figma "Setup 2 of 3 · Storage"): list connected storages, Add storage, reachable after setup (today migration is only reachable during first-run setup)
- [x] Lists were stale until the next code-drive sync: code-drive now writes every Notion page it creates or updates into its cache at once (checked with the sync turned off)
- [ ] Service worker registration fails in the nginx build (`/sw.js` 404 or wrong type); check the vite PWA output and the nginx location