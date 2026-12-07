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

/**
 * Settings of this deployment. In the container `/config.js` (written at start-up from the container env) fills
 * `window.__MDRIVE_CONFIG__`; the dev server falls back to the build-time `VITE_MDRIVE_WEB_*` values.
 *
 * The app always calls its own origin (`/api`, `/media`): the Vite dev proxy in development, the nginx reverse
 * proxy (MDRIVE_WEB_API_ORIGIN) in the container. The base stays empty so the browser never needs CORS on the API.
 */
export function readConfig(
  runtime: RuntimeConfig | undefined = typeof window === 'undefined'
    ? undefined
    : window.__MDRIVE_CONFIG__,
): Required<RuntimeConfig> {
  return {
    siteUrl: pickConfig(runtime?.siteUrl, import.meta.env.VITE_MDRIVE_WEB_SITE_URL),
    apiBaseUrl: pickConfig(runtime?.apiBaseUrl),
  }
}

export const config = readConfig()