# Design vs code: change list

Date: 2026-12-04. Compared Figma "Modest Human Brands" > "Desktop - MDrive" (7 sections) with `code-drive-web` at commit `170154a`, and checked the latest `code-drive` commits for effects on the web app.

Method: frames compared from screenshots and the component source. Exact spacing and token values were not measured. The app was not run (`node_modules` is not installed in this checkout). No mobile or tablet designs exist.

**API** column: `no` = web only; `yes` = needs new or changed code-drive endpoints; `mock` = can be built against a mock first.

## Update 2026-12-04: decisions and Cycle A

Decided: the code is right about the download icon (3.4) and about submitting a review (7.1), the "Submit review" button belongs in the design (3.6), and the design inconsistencies are fixed in Figma.

Done in Figma:

- Download icon dimmed (30%) on every tile that is not Released, and in the viewer toolbar.
- "Submit review" secondary button added to the Collection Toolbar component, before "+ New".
- Submit review dialog: Submit disabled with the warning "Approve or reject the 3 files still in review before submitting."
- "Analytics" link shown in the Release section headers.
- "Analytics · All projects" now uses the shared Top Bar (old header layer hidden, not deleted).
- Second "Three things need you" frame hidden, not deleted.
- "Assign project": repeated lines in the Studio Launch and Kapoor Engagement rows hidden.

Done in code (Cycle A): 0.1 and 0.2.

Noticed, not changed: the "Download ready" card (Release section) has no background, so the tiles show through it.

## Update 2026-12-04: Cycle B (visual parity)

Done in code: 2.1, 2.4, 3.1, 3.2, 3.3, 3.5, 5.3, 5.9 and the chip colour and note label of 7.1. Lint, 57 tests and the build pass; checked in the browser against stubbed API data, not against a running code-drive.

Choices made where the design does not say:

- Toolbar "Search" focuses the header search. Media search matches filename and uploader on the loaded files only, and says so while more pages exist.
- "Filter" narrows by media type; status already has the review tabs.
- "Edit" projects keep the blue chip, because no frame shows that status.
- The viewer keeps "Fit to screen"; a rejected file shows a red Reject button and an approved file a ring on Approve.
- The long user id in the header is truncated.

Still different: the design's viewer bar has a Comment button (belongs with 5.4 to 5.7, Cycle D), and "Analytics" in the header waits for Cycle F.

## Update 2026-12-04: Cycle C (upload)

Done in code: 4.1, 4.2 and 4.3. Lint, 60 tests and the build pass; checked in the browser with stubbed API and file transfer, not against a running code-drive or R2.

Choices made where the design does not say:

- "Continue", the close button and Escape hide the dialog and leave uploads running; only the footer "Cancel" stops them.
- Dismissing the progress card hides it without stopping anything. "+ New" on the project shows the list again.
- The card stays when leaving the project page, covers uploads from all projects, and ends as "Upload complete" or "N files failed to upload".
- The browser asks before closing the tab while files are uploading.
- File rows have no progress bar (the chip shows the percentage); the error text of a failed file stays under its row.

Design note, not changed: the progress card component ("Toast") has no background fill; the code uses the raised surface colour.

## Update 2026-12-04: Cycle D (pins and comments)

Done in code: 5.4, 5.5, 5.6 (thread, reply, close), 5.7 (reply layout) and the Comment button in the viewer bar. Lint, 65 tests and the build pass; checked in the browser against stubbed API data, not against a running code-drive.

Choices made where the design does not say:

- The Comment button in the viewer bar opens the composer for a comment on the whole file (no pin).
- The panel's "Reply to <name>" field answers the latest thread; clicking a timeline entry picks that entry's thread and opens its pin.
- The timeline lists comments and replies together, oldest first, and counts both.
- The composer is a single line (Enter sends). Escape closes the composer or popover first, then the viewer.
- Cards sit beside the pin inside the image; on phones they dock to the bottom of the screen.

Left out until code-drive supports it:

- Resolve and the ⋯ menus (no resolve, edit or delete endpoint).
- "on v2" in timeline entries and the reply field (comments carry no version).
- 5.8 video player: code-drive gives no playable video URL (`url` is an image URL for every media type, and the media route currently redirects elsewhere), and comments have no `timecode` field. Decided 2026-12-04: hold the player until both exist.

Noticed, not changed: comments are saved with the User ID as the author name, which is now a Notion page id, so the timeline and avatars show that id. A real name has to come from code-drive or the access form.

## 0. Urgent: backend changed, web not adapted

code-drive now requires, on every `/api/**` call, an `x-user-id` that is a **Notion User page id** of a Verified or Active member of the organization (`server/middleware/org-user.ts`). The web already sends the header, but:

| #   | Change needed                                                                                                                                                                  | API |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --- |
| 0.1 | **Done.** Access form: say that User ID is the Notion user page id and validate its format (today any text, placeholder "Your user id")                                        | no  |
| 0.2 | **Done.** Errors: every 403 becomes "The API key was rejected" and sends the user to `/access`. Keep the server message so "Unknown organization" and "not a member" are shown | no  |
| 0.3 | **Done (cycle 1).** Header shows the member's name from `GET /api/access` ("Account" while it loads)                                                                           | no  |
| 0.4 | **Done (cycle 1).** The API sets the comment author (name and role) from the verified member; the web no longer sends one                                                      | no  |

## 1. New in Figma since the last comparison: Analytics section

| #   | Change                                                                                                                                                                             | API                                                   |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| 1.1 | `/analytics` page: 7/30/90 day switch; Views, Downloads, Client comments with change vs previous period; views-per-day bar chart; Top projects, Access sources, Devices, Countries | yes (mock)                                            |
| 1.2 | Project detail side panel: title, status dropdown, description, client/date/counts, per-project analytics, Top files, Access sources, Activity feed, "Share link", "Review files"  | yes (no description, activity or analytics endpoints) |
| 1.3 | Project card menu: Edit project, Preview, Analytics, Copy link, Archive                                                                                                            | Copy link: no; others: yes                            |
| 1.4 | "Analytics" item in the header next to "Projects"                                                                                                                                  | no                                                    |

## 2. Header and projects page

| #   | Change                                                                                                                                                   | API                                |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| 2.1 | **Done.** Search field centred in the header ("Search projects" / "Search media"); move it out of the page body                                          | no for projects (API has `search`) |
| 2.2 | "New project" button, with dialog (the dialog itself is not designed)                                                                                    | yes                                |
| 2.3 | Subtitle "12 projects, 3 awaiting your review" (code: "12 projects")                                                                                     | yes (awaiting count)               |
| 2.4 | **Done** (Shoot grey; Edit unchanged). Status chip colours: Shoot is grey in the design, blue in code (`domain/project.ts` `statusTone`); check Edit too | no                                 |

## 3. Project media page

| #   | Change                                                                                                                                                                                             | API                                                     |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| 3.1 | **Done.** Status badges: **Review is amber** (code blue); released files read **"Released"** (code "Release"; the tab stays "Release"); "Not approved" casing (code "Not Approved")                | no                                                      |
| 3.2 | **Done** (client side). Toolbar: icon on the sort control; **Search** and **Filter** controls                                                                                                      | no (client side on loaded items); server filtering: yes |
| 3.3 | **Done.** Tile footer: grey panel, larger borderless download icon, duration as `01:09` (code `1:09`), version as a purple pill (code plain text); resolution is not in the design (code shows it) | no                                                      |
| 3.4 | **Done in design (code rule kept).** Download icon looks active on every tile; code dims it unless released. Decide: keep the rule (recommended, matches the release flow) or follow the picture   | no                                                      |
| 3.5 | **Done.** Grid gaps are much tighter (about 4px; code 16px)                                                                                                                                        | no                                                      |
| 3.6 | **Done in design.** "Submit review" button sits in the code toolbar but in no browse frame; the design's entry point looks like "Review files" in the side panel (1.2). Decide where it lives      | no                                                      |

## 4. Upload

| #   | Change                                                                                                                           | API |
| --- | -------------------------------------------------------------------------------------------------------------------------------- | --- |
| 4.1 | **Done.** Start uploading as soon as files are added; footer is only Cancel and Continue (code has a manual "Upload N" step)     | no  |
| 4.2 | **Done.** File rows: name with status chip beside it, action on the right; no file size; hint "4 GB max each" (code "4 GB each") | no  |
| 4.3 | **Done.** Floating progress card after closing the dialog (bytes, files, time left)                                              | no  |

## 5. Viewer and review

| #   | Change                                                                                                                                  | API                             |
| --- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| 5.1 | Detail rows: Resolution as pixels ("1596 × 898", code shows "1080p"); no Type, Aspect ratio rows; Location and EXIF rows depend on data | pixels: yes                     |
| 5.2 | **Done.** Filmstrip vertically centred, with a "+" (new version) tile                                                                   | "+": yes                        |
| 5.3 | **Done.** Approve button is always filled purple and Reject is a white X (code colours them only by state and red)                      | no                              |
| 5.4 | **Done.** Pin hover bubble (name, time, text)                                                                                           | no                              |
| 5.5 | **Done.** Inline "Add a comment" composer at the pin; the always-visible composer at the panel bottom is gone                           | no                              |
| 5.6 | Comment popover on a pin: thread, reply, close **done**; resolve and menu open                                                          | resolve and menu: yes           |
| 5.7 | Timeline without per-item "Reply", "Reply to <name>" field below: **done**; entries show "on v2": open                                  | version: yes                    |
| 5.8 | **Done.** Video: player, scrub bar with timecoded pins, "00:19 / 00:48", timecodes in the timeline (code shows a still image)           | playable URL and timecodes: yes |
| 5.9 | **Done.** Reject dialog: compact "Reason · visible to team" row over the stage (code: red-bordered textarea)                            | no                              |

## 6. Versions

| #   | Change                                                                                           | API |
| --- | ------------------------------------------------------------------------------------------------ | --- |
| 6.1 | **Done.** Version history popover (note, author, status, Compare, Details, timeline of versions) | yes |
| 6.2 | **Done.** Compare view, two versions side by side                                                | yes |
| 6.3 | **Done.** "Upload new version" dialog with a change note                                         | yes |

## 7. Review submit, release, download

| #   | Change                                                                                                                                                                                                                                          | API               |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| 7.1 | **Done** (rule in design; chip colour and note label in code). Submit review dialog: "Still in review" chip amber; label "Team note · optional" in a row layout. Decided: Submit stays disabled while files are in review (the API answers 409) | colour/label: no  |
| 7.2 | "Release requested" banner (client view) and with "Review release" button (team view)                                                                                                                                                           | yes (state, role) |
| 7.3 | "Review release" dialog: per-file check, Awaiting / Held back chips, View, "Approve release (n)"                                                                                                                                                | yes               |
| 7.4 | "Released" banners and the "Release approved" card with "Undo release"                                                                                                                                                                          | yes               |
| 7.5 | Zip download: "Preparing download" card, "Download ready · Save zip" (code downloads files one by one)                                                                                                                                          | yes               |
| 7.6 | Selection: design shows only a purple border; code also has a round check button on released tiles (keep for accessibility, recommended)                                                                                                        | no                |

## 8. Setup and storage

| #    | Change                                                                                                                                                                                                                             | API  |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| 8.1  | Connect screen: card without border, rows with icons (#, person, key), label left, value right, underlines; copy "Details stay in this browser." Code uses boxed inputs inside a "Step 1 of 3" shell that this frame does not have | no   |
| 8.2  | Wizard layout: two columns with a three-part progress ("1 Source & destination, 2 What to move, 3 Review & start"), header "Documents" and "Cancel", and a live "Migration plan" preview card                                      | mock |
| 8.3  | Source/destination: cards with icon and chevron; "This computer" is source only (code also offers it as destination); disabled card says "Same as the source"; footer shows the chosen destination                                 | no   |
| 8.4  | "What should we move?": scope rows (projects, collections, folder structure, versions, size), skip rules, duplicate policy. Code has media-kind checkboxes, which the design does not have                                         | mock |
| 8.5  | "Review and start": destination write test, destination folder, optional integrity check, what happens to source files, "Skip integrity check" / "Start migration"                                                                 | mock |
| 8.6  | Moving: Pause, time left, Moved / Verified / Failed, "Run in background", "Review as files arrive"                                                                                                                                 | mock |
| 8.7  | "Three things need you" (duplicates, projects, file names)                                                                                                                                                                         | mock |
| 8.8  | "Resolve duplicate groups" list, and the photo and video side-by-side pickers                                                                                                                                                      | mock |
| 8.9  | "Assign project" screen (audio preview, suggested projects, collection)                                                                                                                                                            | mock |
| 8.10 | Done: "Your media is on Amazon S3", storage row with Manage, counts, "View migration log", "Go to Projects" (code: "You are all set")                                                                                              | mock |
| 8.11 | Storage settings screen (connected storages, Migrate, Add storage), reachable after setup                                                                                                                                          | mock |

## In code but not in the design

Load more button, loading / empty / error states, "Disconnect" on the access form, "Skip for now" in setup, filmstrip keyboard navigation, mobile layouts. Keep them.

## Inconsistencies inside the design (fixed in Figma, see the update above)

1. The Release section headers have no "Analytics" link; Browse, Upload and Analytics do.
2. The "Analytics · All projects" header has no nav, search or user chip.
3. Two identical "Three things need you" frames.
4. The "Assign project" frame repeats "Kapoor Engagement" and its description.

## Replan 2026-12-07 (12 cycles)

Cycle 1 done 2026-12-07: `GET /api/access` is called when the access form is submitted (a wrong key, user or organization shows there) and once after a reload; the header shows the name; the store knows the role (`isTeam`, used from cycle 4); awaiting and held statuses exist in the types, labels and tones; comments no longer send an author; the projects page shows "N projects · M awaiting your review" from the API totals. 68 tests, lint and build pass; checked in the browser against stubbed API data.

Cycle 7 done 2026-12-07 (5.8): a video opens in a player (poster is the still, source is the new `videoUrl`), with a scrub bar under it: play/pause, seek, a dot per timecoded comment, "00:19 / 00:48" and "N timecoded pins". Clicking the picture pauses the video and places a pin; the comment stores the second (`timecodeSec`) with the x/y position, as does a comment on the whole file. A pin shows only within 2 seconds of its second; timeline entries start with "00:07 ·" and clicking one pauses and jumps there. Space plays and pauses. code-drive: `videoUrl` (list and detail, videos only) = `<origin>/media/video/s_1280x720/<slug>`, which the existing `/media` route redirects to the CDN; comment POST takes optional `timecodeSec`. Decisions without a design: 2-second pin window, a play/pause button left of the bar, 720p as the review size. Open: the real CDN must serve video at that path (the transform route in code-drive is still the temporary redirect). Checked in the harness: a real mp4 played (4 s), a pin at 00:02 was saved and came back with its timecode, the dot and the timeline entry appeared, and clicking the entry jumped to it.

Cycle 6 done 2026-12-07 (6.1 to 6.3, 5.2): the "+" tile under the filmstrip opens "Upload new version" (drop or pick one file, optional "Changes" note, "Upload version N"; the file must be the same kind as the media; the dialog shows Uploading % then Processing, then the viewer reloads). A button "Version N · History" in the details panel opens the history popover over the stage: title "Version 3 · Current", time, change note, uploader, status chip, Compare, Details (file name and size), Back / Next with "3 / 3", timeline "v2 · Oct 20". Compare shows the picked version and the current one side by side (the current one against the previous when it is picked); "Exit compare" or Escape returns. Uses `GET /api/media/:id/versions` and `POST /api/media/:id/versions/upload`. Decisions without a design: the trigger is a button in the details panel (the design shows only the open popover); the status chip appears only on the current version because the API gives no status per version; a new version sets the media back to review (server rule). Not done: 5.7 "on v2" on comments (the comments API carries no version). Checked in the harness as the team user: uploaded a second photo as v2 with a note, history shows both versions with note and author, Details, Compare with both real presigned files.

Cycle 5 done 2026-12-07 (7.5, 7.6): "Download N files" with 2 or more files starts a zip on the server (`POST /api/media/downloads/zip`, polled every 2 seconds); card at the bottom right: "Preparing download" (pulsing bar, "Zipping N files. Keep this tab open.") then "Download ready" (size, "The link is valid for 1 hour.", green bar, "Save zip"); a failed or expired zip shows the server reason; one file downloads directly; over 100 files is refused with a message. 7.6: the round check button stays and the purple border shows the selection. Differences from the design, forced by the API: no percentage or bytes-so-far (the bar pulses), the link is valid for 1 hour (design says 24), the zip name is shown as "<project>.zip" but the saved file name comes from the server. Checked in the harness: 3 released files zipped, the link returned a real 1.8 MB archive with the 3 original files.

Cycle 4 done 2026-12-07 (7.2 to 7.4): Submit review now also requests release (POST release-request) for every approved file; banner above the grid (client: "Release requested" waiting text, team: same chip with "Review release"; after the decision "Released" with Undo release for the team, download text for the client; "Held back" when only held files remain); "Review release" dialog (check per awaiting file, held files shown unchecked and locked, View opens the file, "Approve release (n)"); tile chips Awaiting (amber), Held back (red), Released; new Awaiting tab (awaiting + held, code-drive `GET /media` takes `status=awaiting,held`); Submit review hidden for the team. Decided with the owner: Awaiting gets its own tab; one click does review and release request. Choices made without a design: requester shown as "The client"; Undo is a button in the banner, not the design's card; held files cannot be re-released except through Undo. Checked in the harness as client then team (request, hold back one, approve, undo); the client "Released" banner is covered by unit tests only.

Cycle 3 done 2026-12-07 (harness in `e2e/`, see `e2e/README.md`): web, code-drive, code-media, RustFS and a Notion and media stub run in Docker. Checked in the browser against it: access form (wrong organization is rejected with the server message; the header then shows the member name), projects with counts, upload of 3 photos and 1 video through the real presign, storage event, mmedia processing and webhook into Notion, thumbnails from the processed files, viewer facts (uploader name from the server), pinned comment (author from the server), approve, reject with a reason, submit review (blocked while files are still in review, sent when all are decided), and a client being refused a team-only action (403). Found: (1) lists show the previous state until code-drive syncs Notion (cron every 15 minutes), so an upload or a decision is missing after a reload; fixed afterwards: code-drive `server/utils/notion.ts` writes each created or updated page into the cache at once (checked with the periodic sync off); (2) the service worker fails to register in the nginx build (`/sw.js` is not found); (3) video posters need the real CDN.

Cycle 2 done 2026-12-07 (code in code-drive and code-media, not committed): mmedia now signs the browser upload URLs (`POST /upload/presign`) and builds the zips (`POST /zip`, `GET /zip/:jobId`, stored under `zip/`, removed after 8 hours); code-drive no longer needs write access to the drive bucket (it only reads), so its R2 token can be read-only. mmedia end-to-end suite passes on CPU (156 checks) and on the NVIDIA GPU; the code-drive Docker image builds and answers `/api/health`. The full chain (web, code-drive, mmedia, storage) is tested in cycle 3.

Cycles A to D above are done. code-drive gained endpoints the web does not use yet: `GET /api/access` (name, client or team), release flow (request, release, undo, held), versions (list, upload), zip downloads, create and publish project, `awaitingReview` and `totals` on the project list, server-side comment author. Decided with the owner: test end to end against real code-drive and code-media (a test organization), fix the upload pipeline in the other two repos (patch plans, Docker, GPU with CPU fallback), play video through code-drive `/media/video/...`, and build create and publish project in the existing style.

| Cycle         | Name                                                                                                                    | Edits                  | Needs                  |
| ------------- | ----------------------------------------------------------------------------------------------------------------------- | ---------------------- | ---------------------- |
| 1 / 12 (done) | Sync web with the new API: access role and name, statuses awaiting and held, server-side comment author, project totals | web                    | no                     |
| 2 / 12 (done) | Upload pipeline fixes in code-drive and code-media, tested in Docker                                                    | code-drive, code-media | patch plans            |
| 3 / 12 (done) | Real backend harness and first end-to-end pass: setup, projects, upload, thumbnails, review, comments                   | web, fixes where found | cycle 2                |
| 4 / 12 (done) | Release flow: request, Review release dialog, held, undo, banners, tile chips (7.2 to 7.4)                              | web                    | cycle 1                |
| 5 / 12 (done) | Zip download and selection (7.5, 7.6)                                                                                   | web                    | no                     |
| 6 / 12 (done) | Versions: history, compare, upload new version, filmstrip plus, on v2 (6.1 to 6.3, 5.2, 5.7)                            | web                    | cycle 3                |
| 7 / 12 (done) | Video review: restore the media route, player, timecoded pins (5.8)                                                     | web, code-drive        | comment timecode field |
| 8 / 12        | Create and publish project, project subtitle counts (no design yet)                                                     | web                    | no                     |
| 9 / 12        | Setup parity (8.1 to 8.3)                                                                                               | web                    | no                     |
| 10 / 12       | Analytics (1.x), against a mock                                                                                         | web                    | analytics API          |
| 11 / 12       | Migration screens (8.4 to 8.11) and the real migration                                                                  | web                    | migration API          |
| 12 / 12       | Full end-to-end browser pass of every feature, docs, release notes                                                      | web                    | all                    |