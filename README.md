# MDrive Web

Vue 3 + TypeScript + Tailwind v4 web app for MDrive, the media asset management service (`code-drive`): browse projects, upload media, review in a viewer with pinned comments, approve or reject, and download released files.

Design source: Figma file "Modest Human Brands", page "Desktop - MDrive".

## Screens

| Route                                        | Screen                                                                                                                                                          |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/` (first run)                              | Redirects to `/setup` until setup is finished (flag `mdrive:setup` in localStorage), then to `/projects`.                                                       |
| `/setup`                                     | Setup step 1 of 3: organization ID, member ID and API key. Stored only in this browser (localStorage).                                                          |
| `/setup/storage`                             | Step 2: move your media. Pick a source and a different destination (R2, S3, Google Drive, this computer), or skip.                                              |
| `/setup/storage/scope`, `/review`, `/moving` | What to move, review and start, progress. **Mocked**: no migration API exists yet, the run is simulated in the browser.                                         |
| `/setup/done`                                | Step 3: done, marks setup finished and opens the projects.                                                                                                      |
| `/access`                                    | Same form as setup step 1, used to reconnect (for example after a 401).                                                                                         |
| `/projects`                                  | Projects grid with search and status filter (Shoot, Edit, Delivered).                                                                                           |
| `/projects/:projectId`                       | Media grid (uploader, duration, version in the tile footer), review tabs, sort, search and type filter, uploads that continue in the background, Submit review. |
| `/projects/:projectId?media=ID`              | Full-screen viewer: filmstrip, zoom, comments (pinned or on the whole file) with threads, file details and EXIF, approve/reject, download.                      |

The organization ID is the Notion page ID of the organization and the member ID the Notion page ID of your row in its Organization Members (not your User page); both are 32 characters, dashes optional, and you must be a Verified or Active member. The details are checked with `GET /api/access`. If the API rejects who is calling (401, or `x-org-id` / `x-user-id` answered with `required`, `invalid_format`, `organization_not_found` or `not_a_member`) the app returns to `/access`, shows the server reason and asks for the details again; a 403 for an action (such as `team_only`) does not sign out. Setup steps after the first need saved access details; the review and moving steps need a valid source and destination, otherwise they go back to `/setup/storage`. To see setup again, clear the `mdrive:setup` key in localStorage.

## Getting started

```bash
bun install
cp .env.example .env.local
bun run dev   # http://localhost:5173, proxies /api and /media to VITE_MDRIVE_WEB_API_URL
```

Run the MDrive API first (default `http://localhost:3004`).

## Scripts

`dev`, `build`, `preview`, `lint`, `format`, `test:unit`, `docker:build`, `docker:start`.

## Deploy (Docker)

The container serves the built app with nginx on port 8080 and reverse-proxies `/api` and `/media` to the API, so the browser never needs CORS on the API (it sends none on `/api`).

| Setting (container env, read at every start) | Purpose                                                                                                                                                                                 |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MDRIVE_WEB_API_ORIGIN`                      | MDrive API origin nginx proxies `/api` and `/media` to, no trailing slash (e.g. `http://drive:3000` on the compose network). `VITE_MDRIVE_WEB_API_URL` is accepted as the same address. |
| `VITE_MDRIVE_WEB_SITE_URL`                   | Public URL of this app, written to `/config.js` (`window.__MDRIVE_CONFIG__`).                                                                                                           |

Nothing is baked into the image: `docker/runtime-config.sh` writes `/config.js` and `docker/api-origin.envsh` picks the proxy target when the container starts, so one image serves every environment. Restart the container after changing either value.

```bash
bun run docker:build
docker run -p 2000:8080 -e MDRIVE_WEB_API_ORIGIN=http://host.docker.internal:3004 mdrive-web:dev
```

Unknown paths fall back to `index.html`, so deep links work.

## Required setup elsewhere

- **R2 CORS:** uploads PUT straight from the browser to presigned R2 URLs. The drive bucket needs a CORS rule that allows `PUT` with the `Content-Type` header from this app's origin.
- **Downloads:** released media opens via presigned R2 URLs. To force "save as", have R2 answer with a `Content-Disposition: attachment` header.

## Not connected yet (mocked or omitted)

- Submit review needs the "Review Note" (text) and "Reviewed At" (date) columns on the Notion Projects database, and has not been run against real Notion yet.
- Camera, lens and other EXIF rows stay empty until the media processor sends `metadata.exif` to the upload webhook.
- Not built: bulk move/delete (endpoints exist, no design), creating projects, server-side media search (the app filters only the files already loaded).
- Comments take their author name and role from the verified member (the API sets them). Resolving, editing and deleting comments have no endpoint.

## End-to-end harness

`e2e/docker-compose.yml` runs this app with code-drive, code-media and storage stand-ins in Docker so that every feature can be tried without cloud data. See `e2e/README.md`.