# End-to-end harness

The whole MDrive chain on one machine, with no cloud data: this web app (nginx), code-drive, code-media (mmedia), RustFS standing in for Cloudflare R2, and `stub.ts`, which stands in for Notion and for the media CDN.

```powershell
docker compose -f e2e/docker-compose.yml up -d --build
```

Open http://localhost:18080 and enter (test values only):

IDs are Notion page ids (32 hex characters, dashes optional):

| Field                           | Value                                  |
| ------------------------------- | -------------------------------------- |
| Organization ID                 | `00000000-0000-0000-0000-000000000003` |
| API key                         | `e2e-drive-key`                        |
| Member ID (client, Asha Kapoor) | `00000000-0000-0000-0000-000000000001` |
| Member ID (team, Ravi Menon)    | `00000000-0000-0000-0000-000000000002` |

Stop with `docker compose -f e2e/docker-compose.yml down` (add `-v` to forget the uploaded files and Notion pages).

## What is real and what is stood in

| Part                                                                                          | Real            | Stood in                                                                                                                                                                                                      |
| --------------------------------------------------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| web, code-drive, code-media (built from the sibling folders `../code-drive`, `../code-media`) | yes             |                                                                                                                                                                                                               |
| Object storage                                                                                | RustFS (S3 API) | R2                                                                                                                                                                                                            |
| Notion                                                                                        |                 | `stub.ts`: pages and data source queries in memory (saved to a volume), seeded with one organization (a client and a team member) and two projects; Slug formulas and the project rollup are computed on read |
| Upload events                                                                                 |                 | `stub.ts` watches `upload/` in the bucket and calls code-media's `/webhook/media/uploads`, as R2 event notifications do                                                                                       |
| Media CDN (`/media/**` redirect target)                                                       |                 | `stub.ts` serves the processed file; a video's poster is a flat placeholder                                                                                                                                   |

## Things to know

- code-drive reads Notion into a cache (cron every 15 minutes in production). The harness syncs every 20 seconds (`NITRO_MDRIVE_PRIVATE_SYNC_INTERVAL_SECONDS`) and once at start. Pages that code-drive itself writes reach its cache at once; only changes made in Notion directly wait for the next sync.
- Browser uploads go straight to `http://localhost:19090` (the presigned URL), so the bucket has a CORS rule (created by the `init` service).
- Presigned downloads use `host.docker.internal:19090` so that both the code-drive container and the browser reach them (Docker Desktop adds that name to the host's hosts file).
- GPU: `E2E_HW_ACCEL=auto docker compose ... up -d` (needs the NVIDIA runtime, see code-media's `docker-compose.gpu.yml`).