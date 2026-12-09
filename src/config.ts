export interface RuntimeConfig {
  siteUrl?: string
  apiBaseUrl?: string
}

declare global {
  interface Window {
    __MDRIVE_CONFIG__?: RuntimeConfig
  }
}

/** The first non-empty value. */
export function pickConfig(...values: (string | undefined)[]): string {
  for (const value of values) {
    const trimmed = value?.trim()
    if (trimmed) return trimmed
  }
  return ''
}

/** Values from the build-time `VITE_MDRIVE_WEB_*` env. In development the API base stays empty: the Vite proxy serves it. */
function buildConfig(): RuntimeConfig {
  return {
    siteUrl: import.meta.env.VITE_MDRIVE_WEB_SITE_URL,
    apiBaseUrl: import.meta.env.DEV ? undefined : import.meta.env.VITE_MDRIVE_WEB_API_URL,
  }
}

/**
 * Settings of this deployment. In the container `/config.js` (written at start-up from the container env) fills
 * `window.__MDRIVE_CONFIG__`, so one image serves every environment; otherwise the build-time values apply.
 *
 * The browser calls the MDrive API at `apiBaseUrl` directly (the API answers CORS on `/api` and `/media`), as
 * the other web apps call theirs. Empty means the page's own origin: the Vite dev proxy in development.
 */
export function readConfig(
  runtime: RuntimeConfig | undefined = typeof window === 'undefined'
    ? undefined
    : window.__MDRIVE_CONFIG__,
  build: RuntimeConfig = buildConfig(),
): Required<RuntimeConfig> {
  return {
    siteUrl: pickConfig(runtime?.siteUrl, build.siteUrl),
    // No trailing slash: requests are built as `${apiBaseUrl}/api/...`.
    apiBaseUrl: pickConfig(runtime?.apiBaseUrl, build.apiBaseUrl).replace(/\/+$/, ''),
  }
}

export const config = readConfig()