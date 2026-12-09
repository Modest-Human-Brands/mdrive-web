# MDrive Web, release notes (2026-12-07)

Result of the 12-cycle plan in `docs/design-change-list.md`. Nothing is committed yet.

## What works (checked in a browser against the local harness `e2e/`)

- **Access and roles**: connect with organization, user id and API key; wrong details show the server's message. The server tells the app if the user is `team` or `client`.
- **Projects**: list with counts and filters; team creates a project (name, date); team changes the stage (Plan, Shoot, Edit, Delivered). Clients get 403 on both.
- **Upload**: photos and video, thumbnails, processing states.
- **Review (client)**: approve, reject with a reason, pin comments on photos, replies, "Submit review" (also requests release of the approved files).
- **Release (team)**: "Review release" with hold back per file, approve, Undo release (files return to the client's approved list); client sees the Released banner.
- **Zip download**: several released files are zipped by code-media; one file downloads as it is.
- **Versions**: upload a new version with a note, history popover, compare two versions.
- **Video**: player, scrub bar, timecoded comments (00:03 saved and shown in the timeline).
- **Analytics**: team only, mock figures, 7-day and other ranges.

## Not done

- Migration screens 8.4 to 8.11 and the real migration (Cycle 11, skipped on the owner's say); the wizard runs on a mock.
- Analytics API (page uses a mock) and migration preview API (sample figures).
- Project drawer (1.2), card menu (1.3), "on v2" comments (5.7), "Plan" filter tab.
- Service worker registration fails in the nginx build (`/sw.js`).
- The real CDN must serve `/media/video/s_1280x720/<slug>` for video.
- The R2 token (read-only) is for the owner to set.

## Seen in the final pass

- The client still sees "Submit review" when nothing is left to submit (all files already approved or sent); harmless, not changed.

## Changed outside this repo (code-drive, uncommitted)

`videoUrl` on video media, `timecodeSec` on comments, `PATCH /api/projects/:id`, team-only checks on project create, stage change and publish.

## Checks

`bun run lint` clean, `bun run test:unit --run` 129 tests pass, `bun run build` passes.

## Phase 2

- P1 (2026-12-07): the team can delete and move files, from the viewer menu or from a selection. Needs the changed code-drive (`server/api/media/action.post.ts`).
- P2 (2026-12-07): the zip card shows how long the zip stays available, warns in the last 10 minutes and offers "Prepare again" once it expired; the release banner names who submitted the review and when. Needs the changed code-drive (`release-request` stores and returns `request`). 158 tests pass.
- P3 (2026-12-07): the upload progress card lists each file with its stage and the failure reason, and lets you Retry, Cancel or Remove from the card. Web only. 165 tests pass.
- P4 (2026-12-07): the viewer's details panel has a "More" row with codec, bit depth, frame rate and GPS (map link). Needs the changed code-drive (`media-facts.ts`); files uploaded earlier don't have these facts. 168 tests pass.
- P5 (2026-12-07): videos play in the Video.js 10 player (default skin, app colours) and the viewer toolbar has a Quality gear (1080p, 720p, 480p; only sizes up to the source). Switching keeps the position. The video host must serve `/media/video/s_1920x1080/<slug>` and `s_854x480`. Pin a comment on a video with shift-click on the picture (a plain click plays or pauses); the old custom scrub bar and its pin marks are gone, the timeline still lists timecoded comments and seeks on click.
- P6 (2026-12-08): on a released photo, Download opens "Export as": Original, Web size (JPG, 2048 px wide), WebP, AVIF. The converted files come from the image route (`/media/image/f_webp/<slug>`), so the real mmedia must honour `f_` and `w_`. Videos and other files still download directly.
- Env alignment (2026-12-08): every repo scopes variables the same way (`NITRO_<APP>_(PUBLIC|PRIVATE)_*`, `VITE_<APP>_WEB_*`, `III_<APP>_*`). code-drive used generic `NITRO_PRIVATE_*` and now reads `NITRO_MDRIVE_*` (new `server/plugins/00-env-aliases.ts`, as in code-doc); this web app's `VITE_MDRIVE_API_URL` is `VITE_MDRIVE_WEB_API_URL` and the container's `API_ORIGIN` is `MDRIVE_WEB_API_ORIGIN`. The root `code/.env.example` now lists code-media's `*_S3_*` names. Local `.env`/`.env.prod` keys of code-drive were renamed in place (values untouched, not committed). Existing deployments must rename their variables.
- `/media` gating (2026-12-08): released media (status Release) is public; anything else needs the signed, expiring `?exp&sig` query the API adds to `url`/`videoUrl` (HMAC of the slug, 6 hours), otherwise 403; unknown slug 404. Needs the changed code-drive (`media-signature.ts`, `media-release.ts`). The CDN origin itself must not be publicly listable, or the redirect target can still be guessed.
- Packages (2026-12-08): all dependencies updated, including the toolchain jump `vite-plus` 1.5.0 → 1.9.0 (core `@voidzero-dev/vite-plus-core` 8.4.0, vitest 5), vue 3.5.47, vue-router 5.6.1, jsdom 31. Lint clean, 182 unit tests, build OK, and a fresh docker harness pass (upload photo and video, review, release, viewer, 480p switch). The pass caught a real bug: project card previews were unsigned, so unreleased media got 403 on `/media`; the API now sends `slug?exp&sig` in `previewImages` and `previewUrl` keeps the query.
- Runtime config (2026-12-08): the container now writes `/config.js` at start (`window.__MDRIVE_CONFIG__`, like mdoc-web) and takes the API proxy target from `MDRIVE_WEB_API_ORIGIN` or, if unset, `VITE_MDRIVE_WEB_API_URL`. The `SITE_URL` build arg is gone; use `VITE_MDRIVE_WEB_SITE_URL` at runtime. `config.js` is not cached (nginx `no-store`, excluded from the service worker). Needs a new image build; the published 0.0.9 still has no `config.js`.- Direct API calls (2026-12-09): the browser calls the MDrive API at `VITE_MDRIVE_WEB_API_URL` (written to `/config.js` at container start) instead of going through an nginx proxy, like the other web apps. `MDRIVE_WEB_API_ORIGIN` and `docker/api-origin.envsh` are gone. Needs the changed code-drive (`'/api/**': { cors: true }` in `nitro.config.ts`). The `url`/`videoUrl` paths the API sends for files get the API address in front (`fromApi` in `src/api/projects.ts`); without it thumbnails asked the web origin and got `index.html`.