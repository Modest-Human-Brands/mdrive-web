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

| #   | Change needed                                                                                                                                                                  | API                                               |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- |
| 0.1 | **Done.** Access form: say that User ID is the Notion user page id and validate its format (today any text, placeholder "Your user id")                                        | no                                                |
| 0.2 | **Done.** Errors: every 403 becomes "The API key was rejected" and sends the user to `/access`. Keep the server message so "Unknown organization" and "not a member" are shown | no                                                |
| 0.3 | Header shows the raw user id; the design shows the person's name ("Sarah Connor")                                                                                              | yes (no endpoint returns the current user's name) |
| 0.4 | Comments are saved with the raw user id as author name and a fixed role "Client", so pin initials come from the id                                                             | yes (same as 0.3)                                 |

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
| 5.2 | Filmstrip vertically centred, with a "+" (new version) tile                                                                             | "+": yes                        |
| 5.3 | **Done.** Approve button is always filled purple and Reject is a white X (code colours them only by state and red)                      | no                              |
| 5.4 | **Done.** Pin hover bubble (name, time, text)                                                                                           | no                              |
| 5.5 | **Done.** Inline "Add a comment" composer at the pin; the always-visible composer at the panel bottom is gone                           | no                              |
| 5.6 | Comment popover on a pin: thread, reply, close **done**; resolve and menu open                                                          | resolve and menu: yes           |
| 5.7 | Timeline without per-item "Reply", "Reply to <name>" field below: **done**; entries show "on v2": open                                  | version: yes                    |
| 5.8 | **Held.** Video: player, scrub bar with timecoded pins, "00:19 / 00:48", timecodes in the timeline (code shows a still image)           | playable URL and timecodes: yes |
| 5.9 | **Done.** Reject dialog: compact "Reason · visible to team" row over the stage (code: red-bordered textarea)                            | no                              |

## 6. Versions

| #   | Change                                                                                 | API |
| --- | -------------------------------------------------------------------------------------- | --- |
| 6.1 | Version history popover (note, author, status, Compare, Details, timeline of versions) | yes |
| 6.2 | Compare view, two versions side by side                                                | yes |
| 6.3 | "Upload new version" dialog with a change note                                         | yes |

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

## Suggested order (80/20)

| Cycle    | Content                                                             | Needs backend |
| -------- | ------------------------------------------------------------------- | ------------- |
| A (done) | 0.1, 0.2 (access errors with the new membership rule)               | no            |
| B (done) | 2.1, 2.4, 3.1, 3.2, 3.3, 3.5, 5.3, 5.9, 7.1 colours (visual parity) | no            |
| C (done) | 4.1, 4.2, 4.3 (upload)                                              | no            |
| D (done) | 5.4 to 5.7 (pins and comments); 5.8 player held                     | partly        |
| E        | 8.1 to 8.3 (setup parity)                                           | no            |
| F        | 1.x Analytics, against a mock                                       | yes           |
| G        | 7.x release flow, 6.x versions, 8.4 to 8.11                         | yes           |