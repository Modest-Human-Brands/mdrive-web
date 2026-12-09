#!/bin/sh
set -eu

TARGET="${MDRIVE_CONFIG_PATH:-/usr/share/nginx/html/config.js}"

js_string() {
  printf '%s' "$1" | tr -d '\r\n' | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g' -e 's/</\\u003c/g'
}

# Written when the container starts, so one image serves every environment.
# The browser calls the MDrive API at VITE_MDRIVE_WEB_API_URL directly (the API answers CORS on /api and /media).
cat > "$TARGET" <<CONFIG
window.__MDRIVE_CONFIG__ = {
  siteUrl: "$(js_string "${VITE_MDRIVE_WEB_SITE_URL:-}")",
  apiBaseUrl: "$(js_string "${VITE_MDRIVE_WEB_API_URL:-}")",
}
CONFIG

echo "runtime-config: wrote $TARGET"
