# code-drive API contract proposals

Status: **PROPOSAL, nothing implemented.** Each item needs approval before any backend code is written. Ordered by 80/20: the first cycles unblock the most UI per endpoint.

Conventions (same as the existing API): every request carries `x-api-key` and `x-org-id` (org slug); project and media ids are Notion page UUIDs; media status is one of `plan | pending | approved | rejected | release | archive`; errors use the standard `{ statusCode, message }` body (400 invalid input, 404 unknown id).

## Cycle 1: Submit review (unblocks the Submit review dialog)

`POST /api/projects/:projectId/review`

```json
// request
{ "note": "Great set, two to redo", "decisions": { "<mediaId>": "approved" } }
// response 200
{ "projectId": "<uuid>", "summary": { "pending": 4, "rejected": 2 }, "submittedAt": "2026-11-14T10:00:00Z" }
```

- `decisions` optional: when absent the server uses the current statuses (the UI already applies approve/reject per file).
- Side effect: stores `note` and `submittedAt` on the project so the team can see it.
- Open question: should submitting be blocked while `pending > 0`? (Proposed: allowed, the dialog already warns.)

## Cycle 2: Tile footer and viewer metadata (read-only, additive fields)

Extend items returned by `GET /api/projects/:projectId/media` and add one detail endpoint.

```json
// added to each media item
{
  "uploadedBy": "Ana",
  "durationSec": 42,
  "version": 2,
  "createdAt": "2026-11-10T08:00:00Z",
  "sizeBytes": 5242880
}
```

`GET /api/media/:mediaId` returns the item plus the EXIF block:

```json
{
  "...item": "",
  "exif": {
    "camera": "Canon R5",
    "lens": "RF 24-70",
    "shutter": "1/250",
    "iso": 400,
    "colorProfile": "sRGB",
    "location": "Mumbai"
  }
}
```

- `exif` is `null` for video or when unreadable. Source: parsed once at upload completion and cached in Notion/unstorage (not on every request).
- Open question: which Notion columns hold these, or do we store EXIF as a JSON text property?

## Cycle 3: Search and filter

`GET /api/projects/:projectId/media?q=beach&type=photo|video|audio&status=pending&sort=newest|oldest`

- All params optional, combinable; `status` accepts a comma list. Unknown values give 400.
- Also `GET /api/projects?q=` for the header search.
- Note: the frontend can filter loaded items client-side now, so this only matters once lists are paginated.

## Cycle 4: Project list awaiting count and create project

- `GET /api/projects`: add `awaitingReview` (count of media with status `pending`) per project, and top-level `totals: { projects, awaitingReview }` for the subtitle.
- **Built 2026-12-07:** `POST /api/projects` (team only; `name`, optional `date`) and `PATCH /api/projects/:projectId` (team only; `status` one of Plan, Shoot, Edit, Delivered). Fields beyond name and date (location, client) are not built.
- `POST /api/projects` body `{ "name": "Spring shoot", "date": "2026-11-20", "location": "Pune" }` returns 201 with the project summary. Open question: which fields does the New project dialog need?

## Cycle 5: Release flow (needs a role concept first)

Access details (`GET /api/access` or the existing check) gains `"role": "client" | "team"`.

| Route                                           | Who    | Purpose                                                                                  |
| ----------------------------------------------- | ------ | ---------------------------------------------------------------------------------------- |
| `POST /api/projects/:projectId/release-request` | client | body `{ "mediaIds": [...] }`; approved files become `awaiting`                           |
| `GET /api/projects/:projectId/release-request`  | both   | current request, per-file state                                                          |
| `POST /api/projects/:projectId/release`         | team   | body `{ "holdBack": ["<mediaId>"] }`; the rest become `release`, held ones become `held` |
| `DELETE /api/projects/:projectId/release`       | team   | undo release (back to `approved`)                                                        |

- New media states: `awaiting`, `held`. This changes the status vocabulary and the Notion select options, so it needs your explicit sign-off.
- Open question: how is `team` vs `client` decided (a second API key, or a field on the org)?

## Cycle 6: Video timecodes

- Comments gain optional `timecodeSec` (number). Pin coordinates (`x`, `y`) stay for images; video comments use `timecodeSec`.
- **Built 2026-12-07** (in code-drive): comment POST takes optional `timecodeSec` and stores it with `coordinates` (root comments only; the query returns it). Media list and detail items of type video also carry `videoUrl` (`<origin>/media/video/s_1280x720/<slug>`), which the existing `/media` route redirects to the CDN.
- No new routes.

## Cycle 7: Versions

- `GET /api/media/:mediaId/versions` returns `[{ "version": 2, "uploadedAt": "...", "uploadedBy": "Ana", "note": "Fixed crop", "url": "<presigned>" }]`.
- `POST /api/media/:mediaId/versions/upload` (presigned upload, body `{ filename, size, note }`) creates a new version; the media keeps its id.
- Compare view needs no extra route (it uses two version URLs).
- Open question: how are versions modeled in Notion (sub-items or a separate database)?

## Cycle 8: Bulk and zip

- Bulk move and delete already exist. Frontend only needs UI (no contract change).
- `POST /api/media/downloads/zip` body `{ "mediaIds": [...] }` returns 202 `{ "jobId": "<id>" }`; `GET /api/media/downloads/zip/:jobId` returns `{ "state": "preparing|ready", "url": "<presigned>" }`. Open question: where is the zip built (a worker or an R2 multipart stream)? This is the biggest backend item and likely not worth it until clients ask.

## Not proposed yet

Duplicates review, assign project and file-name preview (Figma "Setup 2e to 2g"): need their own contract once the migration endpoints below exist.

## Cycle 9: Storage migration (proposal; the web UI is mocked against `src/api/migration.ts` until this exists)

The first-run setup wizard collects a plan `{ source, destination, kinds }`. Providers: `r2 | s3 | gdrive | local` (`local` is a browser-side upload, so it may not need the server). Kinds: `photos | videos | audio | documents`.

- `POST /api/storage/migrations` body `{ "source": "s3", "destination": "r2", "kinds": ["photos"] }` returns 202 `{ "id": "<id>", "estimate": { "files": 480, "bytes": 123 } }`. Preview of the same plan can be a `dryRun: true` flag returning only the estimate.
- `GET /api/storage/migrations/:id` returns `{ "state": "running|paused|done|failed", "moved": 4032, "verified": 3980, "failed": 0, "total": 9840 }`; the UI polls it like the upload batch.
- `DELETE /api/storage/migrations/:id` cancels. Files are copied, never removed from the source.
- Open questions: credentials for S3 and Google Drive (OAuth or keys, stored where?), where the copy runs (a worker), and whether `local` should reuse the upload endpoints.

## Decisions needed from you

1. Cycle order and which to start first (recommended: 1, then 2, then 4).
2. Role model for release (cycle 5).
3. Where EXIF and version data live in Notion (cycles 2 and 7).
4. Zip: build now, or keep per-file downloads (cycle 8).

## Analytics (needed by the web `/analytics` page, currently a mock)

- Proposal: `GET /api/analytics?range=7|30|90` (team only) returns `{ views, downloads, comments: { value, previous }, viewsPerDay: number[], topProjects, sources, devices, countries }` where each list is `[{ label, value }]`. Shape matches `src/api/analytics.ts`. Needs event tracking (view, download, comment, source, device, country) that code-drive does not collect yet.

## Delete and move media (in use)

`POST /api/media/action` with `{ action: 'delete', mediaIds }` or `{ action: 'move', mediaIds, params: { targetProjectId } }`; team only (403 for clients). The server updates its cache straight away, so the next list is current.

## Release request info (in use)

The release overview (`GET`/`POST release-request`, `POST release`, `DELETE release`) carries `request: { by, at } | null`: the client's name and the ISO time of the last request, kept in code-drive (`data:release-request`) and returned only while files are awaiting. Zip status already returns `availableUntil` (ISO time mmedia drops the zip); the zip card counts down to it.