/**
 * Local stand-in for the two outside services MDrive needs, so the whole chain can run without cloud data:
 *  - a small Notion API (port 3200): pages and data source queries held in memory, seeded with a test organization;
 *  - the media CDN (port 3201): serves the processed file of a slug where MDrive redirects /media/** to.
 * Run by e2e/docker-compose.yml. Nothing here is used outside tests.
 */
import { S3Client } from 'bun'

const NOTION_PORT = 3200
const CDN_PORT = 3201

const DS = {
  organization: 'ds-organization',
  contact: 'ds-contact',
  project: 'ds-project',
  media: 'ds-media',
  version: 'ds-version',
  member: 'ds-member',
}

// ---------- ids and shapes ----------
const dash = (hex: string) =>
  `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
const plain = (id: string) => id.replaceAll('-', '').toLowerCase()
const newId = () => dash(crypto.randomUUID().replaceAll('-', ''))
const pad = (n: number, w: number) => String(n).padStart(w, '0')

type Page = {
  object: 'page'
  id: string
  created_time: string
  last_edited_time: string
  archived: false
  parent: { type: 'data_source_id'; data_source_id: string }
  properties: Record<string, any>
  url: string
}
const pages = new Map<string, Page>()

// Pages survive a restart of the stub (a restart must not orphan what MDrive cached).
const STATE_FILE = process.env.STATE_FILE ?? '/data/pages.json'
const save = () => Bun.write(STATE_FILE, JSON.stringify([...pages.values()])).catch(() => {})

/** Notion returns plain_text and a `type` on every property; the API accepts them without. */
function normalize(properties: Record<string, any>) {
  const out: Record<string, any> = {}
  for (const [name, value] of Object.entries(properties)) {
    const prop = { ...value }
    for (const key of ['title', 'rich_text'] as const) {
      if (Array.isArray(prop[key]))
        prop[key] = prop[key].map((t: any) => ({
          type: 'text',
          ...t,
          plain_text: t.plain_text ?? t.text?.content ?? '',
        }))
    }
    const type = Object.keys(prop).find((k) => k !== 'id' && k !== 'type')
    if (type) prop.type = type
    out[name] = prop
  }
  return out
}

// Seeded pages get fixed ids so a restart of the stub does not orphan what MDrive cached.
let seeded = 0
const seedId = () => dash(String(++seeded).padStart(32, '0'))

function addPage(dataSource: string, properties: Record<string, any>, id = newId()): Page {
  const now = new Date().toISOString()
  const page: Page = {
    object: 'page',
    id,
    created_time: now,
    last_edited_time: now,
    archived: false,
    parent: { type: 'data_source_id', data_source_id: dataSource },
    properties: normalize(properties),
    url: `https://notion.so/${plain(id)}`,
  }
  pages.set(plain(id), page)
  void save()
  return page
}
const add = (dataSource: string, properties: Record<string, any>) => addPage(dataSource, properties)

const text = (props: Record<string, any>, key: string) =>
  (props[key]?.title ?? props[key]?.rich_text ?? [])
    .map((t: any) => t.plain_text ?? t.text?.content ?? '')
    .join('')
const relationIds = (props: Record<string, any>, key: string) =>
  ((props[key]?.relation ?? []) as { id: string }[]).map((r) => plain(r.id))

/** Slug formulas and the project rollup are computed by Notion; here they are derived on every read. */
function withComputed(page: Page): Page {
  const properties = { ...page.properties }

  if (page.parent.data_source_id === DS.project) {
    properties.Slug = {
      type: 'formula',
      formula: {
        type: 'string',
        string: `project-${pad(properties.Index?.number ?? 0, 4)}-${plain(page.id).slice(0, 6)}`,
      },
    }
  }

  if (page.parent.data_source_id === DS.media) {
    const name = text(properties, 'Name')
    properties.Slug = {
      type: 'formula',
      formula: { type: 'string', string: name.replace(/\.[^.]+$/, '') },
    }
    const project = pages.get(relationIds(properties, 'Project')[0] ?? '')
    if (project)
      properties['Project Slug'] = {
        type: 'rollup',
        rollup: {
          type: 'array',
          array: [
            {
              type: 'formula',
              formula: {
                type: 'string',
                string: withComputed(project).properties.Slug.formula.string,
              },
            },
          ],
        },
      }
  }

  return { ...page, properties }
}

// ---------- seed: one test organization with a client, a team member and two projects ----------
export const SEED = {
  /** The organization's slug (its "Id" text), not what the form asks for. */
  org: 'e2e-studio',
  /** Notion users the member pages point at (their "User" relation), not what the form asks for. */
  clientUser: dash('c1c1c1c1c1c1c1c1c1c1c1c1c1c1c1c1'),
  teamUser: dash('a7a7a7a7a7a7a7a7a7a7a7a7a7a7a7a7'),
  otherOrg: 'other-studio',
}

/** What the connect form asks for: Notion page ids. seed() adds these three pages first, in this order. */
export const FORM_IDS = {
  clientMember: seedId(),
  teamMember: seedId(),
  organization: seedId(),
}

function seed() {
  seeded = 0 // FORM_IDS took the first three ids; the pages below get them again, in the same order
  const add = (ds: string, props: Record<string, any>) => addPage(ds, props, seedId())
  const clientMember = add(DS.member, {
    Name: { title: [{ text: { content: 'Asha Kapoor' } }] },
    Status: { status: { name: 'Active' } },
    User: { relation: [{ id: SEED.clientUser }] },
  })
  const teamMember = add(DS.member, {
    Name: { title: [{ text: { content: 'Ravi Menon' } }] },
    Status: { status: { name: 'Verified' } },
    Role: { select: { name: 'CEO' } },
    User: { relation: [{ id: SEED.teamUser }] },
  })

  const org = add(DS.organization, {
    Name: { title: [{ text: { content: 'E2E Studio' } }] },
    Id: { rich_text: [{ text: { content: SEED.org } }] },
    Index: { number: 1 },
    'Organization Members': { relation: [{ id: clientMember.id }, { id: teamMember.id }] },
  })
  if (
    clientMember.id !== FORM_IDS.clientMember ||
    teamMember.id !== FORM_IDS.teamMember ||
    org.id !== FORM_IDS.organization
  )
    throw new Error('[stub] seed order changed: update FORM_IDS and e2e/README.md')
  const other = add(DS.organization, {
    Name: { title: [{ text: { content: 'Other Studio' } }] },
    Id: { rich_text: [{ text: { content: SEED.otherOrg } }] },
    Index: { number: 2 },
    'Organization Members': { relation: [] },
  })

  add(DS.project, {
    Name: { title: [{ text: { content: 'Kapoor Engagement' } }] },
    Date: { date: { start: '2026-11-20' } },
    Status: { status: { name: 'Plan' } },
    Organization: { relation: [{ id: org.id }] },
    Index: { number: 1 },
  })
  add(DS.project, {
    Name: { title: [{ text: { content: 'Autumn Lookbook' } }] },
    Date: { date: { start: '2026-10-05' } },
    Status: { status: { name: 'Plan' } },
    Organization: { relation: [{ id: org.id }] },
    Index: { number: 2 },
  })
  add(DS.project, {
    Name: { title: [{ text: { content: 'Other Studio Project' } }] },
    Date: { date: { start: '2026-09-01' } },
    Status: { status: { name: 'Plan' } },
    Organization: { relation: [{ id: other.id }] },
    Index: { number: 1 },
  })
}
const saved = await Bun.file(STATE_FILE)
  .json()
  .catch(() => null)
if (Array.isArray(saved) && saved.length > 0)
  for (const page of saved as Page[]) pages.set(plain(page.id), page)
else seed()

// ---------- query filters ----------
function matches(page: Page, filter: any): boolean {
  if (!filter) return true
  if (filter.and) return filter.and.every((f: any) => matches(page, f))
  if (filter.or) return filter.or.some((f: any) => matches(page, f))
  const prop = page.properties[filter.property]
  if (filter.relation?.contains)
    return relationIds(page.properties, filter.property).includes(plain(filter.relation.contains))
  if (filter.number && 'equals' in filter.number) return prop?.number === filter.number.equals
  throw new Error(`stub: unsupported filter ${JSON.stringify(filter)}`)
}

// ---------- Notion API ----------
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } })
const failure = (status: number, code: string, message: string) =>
  json({ object: 'error', status, code, message }, status)

Bun.serve({
  port: NOTION_PORT,
  async fetch(req) {
    const { pathname } = new URL(req.url)
    const log = (extra = '') => console.log(`[notion] ${req.method} ${pathname}${extra}`)

    const query = pathname.match(/^\/v1\/data_sources\/([^/]+)\/query$/)
    if (query && req.method === 'POST') {
      const body = (await req.json().catch(() => ({}))) as any
      const all = [...pages.values()]
        .filter(
          (p) => !p.archived && p.parent.data_source_id === query[1] && matches(p, body.filter),
        )
        .map(withComputed)
      const start = Number(body.start_cursor ?? 0)
      const size = Math.min(Number(body.page_size ?? 100), 100)
      const slice = all.slice(start, start + size)
      log(` -> ${slice.length}/${all.length}`)
      return json({
        object: 'list',
        results: slice,
        has_more: start + size < all.length,
        next_cursor: start + size < all.length ? String(start + size) : null,
      })
    }

    if (pathname === '/v1/pages' && req.method === 'POST') {
      const body = (await req.json()) as any
      const page = add(
        body.parent?.data_source_id ?? body.parent?.database_id,
        body.properties ?? {},
      )
      log(` -> ${page.id}`)
      return json(withComputed(page))
    }

    const one = pathname.match(/^\/v1\/pages\/([^/]+)$/)
    if (one) {
      const page = pages.get(plain(one[1]))
      if (!page) return failure(404, 'object_not_found', `Could not find page with ID: ${one[1]}`)

      if (req.method === 'PATCH') {
        const body = (await req.json()) as any
        Object.assign(page.properties, normalize(body.properties ?? {}))
        if (typeof body.archived === 'boolean') page.archived = body.archived
        page.last_edited_time = new Date().toISOString()
        void save()
      }
      log()
      return json(withComputed(page))
    }

    if (pathname === '/health') return json({ ok: true, pages: pages.size })
    log(' -> 404')
    return failure(404, 'invalid_request_url', `stub does not know ${req.method} ${pathname}`)
  },
})

// ---------- media CDN ----------
const s3 = new S3Client({
  endpoint: process.env.S3_ENDPOINT ?? 'http://s3:9000',
  bucket: process.env.S3_BUCKET ?? 'e2e-drive',
  accessKeyId: process.env.S3_ACCESS_KEY_ID ?? 'e2e-access-key',
  secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? 'e2e-secret-key',
  region: 'us-east-1',
})

const isVideoKey = (key: string) => /.(mp4|mov|webm|mkv)$/i.test(key)
const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-expose-headers': '*',
}

Bun.serve({
  port: CDN_PORT,
  async fetch(req) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })

    // /media/<kind>/<args>/<slug>[.ext]
    const match = new URL(req.url).pathname.match(
      /^\/media\/(image|video|audio)\/(?:[^/]+\/)?([^/]+)$/,
    )
    if (!match) return new Response('not found', { status: 404, headers: cors })

    const stem = decodeURIComponent(match[2]).replace(/\.[^.]+$/, '')
    const listed = await s3.list({ prefix: 'processed/', maxKeys: 1000 }).catch(() => null)
    const key = listed?.contents
      ?.map((c) => c.key)
      .find(
        (k) =>
          k
            .split('/')
            .at(-1)
            ?.replace(/\.[^.]+$/, '') === stem,
      )
    if (!key) return new Response(`no processed file for ${stem}`, { status: 404, headers: cors })

    const file = s3.file(key)
    const bytes = new Uint8Array(await file.arrayBuffer())
    const size = bytes.length
    const range = req.headers.get('range')?.match(/^bytes=(\d*)-(\d*)$/)
    const type = isVideoKey(key) ? 'video/mp4' : file.type || 'application/octet-stream'
    // The real CDN cuts a poster out of a video; this stand-in cannot, so a flat placeholder is returned.
    const isVideo = isVideoKey(key)
    if (match[1] === 'image' && isVideo)
      return new Response(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 9"><rect width="16" height="9" fill="#334"/><path d="M7 3l3 1.5L7 6z" fill="#fff"/></svg>',
        { headers: { ...cors, 'content-type': 'image/svg+xml' } },
      )
    const headers = {
      ...cors,
      'content-type': type,
      'accept-ranges': 'bytes',
      'cache-control': 'no-store',
    }

    if (range) {
      const start = range[1] ? Number(range[1]) : 0
      const end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1
      return new Response(bytes.slice(start, end + 1), {
        status: 206,
        headers: {
          ...headers,
          'content-range': `bytes ${start}-${end}/${size}`,
          'content-length': String(end - start + 1),
        },
      })
    }
    return new Response(bytes, { headers: { ...headers, 'content-length': String(size) } })
  },
})

console.log(`[stub] Notion on ${NOTION_PORT}, media on ${CDN_PORT}, ${pages.size} pages seeded`)
console.log(
  `[stub] connect with organization ID ${FORM_IDS.organization}, member ID ${FORM_IDS.clientMember} (client) or ${FORM_IDS.teamMember} (team)`,
)

// ---------- storage events ----------
// Cloudflare R2 tells code-media about every new object under upload/ (event notification -> queue -> webhook).
// RustFS has no such wiring here, so this loop plays that part: new key under upload/ -> POST /webhook/media/uploads.
const MMEDIA_URL = process.env.MMEDIA_URL ?? 'http://mmedia:3111'
const MMEDIA_API_KEY = process.env.MMEDIA_API_KEY ?? 'e2e-mmedia-key'
const announced = new Set<string>()

setInterval(async () => {
  try {
    const listed = await s3.list({ prefix: 'upload/', maxKeys: 1000 })
    for (const { key, size } of listed.contents ?? []) {
      if (announced.has(key)) continue
      announced.add(key)
      const res = await fetch(`${MMEDIA_URL}/webhook/media/uploads`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': MMEDIA_API_KEY },
        body: JSON.stringify({
          Records: [
            {
              s3: {
                bucket: { name: process.env.S3_BUCKET ?? 'e2e-drive' },
                object: { key, size: size ?? 1 },
              },
            },
          ],
        }),
      })
      console.log(`[events] ${key} -> mmedia ${res.status}`)
    }
  } catch (error) {
    console.warn('[events] poll failed', String(error))
  }
}, 1000)