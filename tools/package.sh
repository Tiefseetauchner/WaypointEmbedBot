#!/usr/bin/env bash
set -euo pipefail

APP_NAME="waypointembedbot"
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT_DIR="${ROOT_DIR}/out"

GIT_SHA="$(git -C "$ROOT_DIR" rev-parse --short HEAD 2>/dev/null || echo nogit)"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
VERSION="${STAMP}-${GIT_SHA}"

PKG_NAME="${APP_NAME}-${VERSION}"
STAGE_DIR="$(mktemp -d)"

cleanup() { rm -rf "$STAGE_DIR"; }
trap cleanup EXIT

mkdir -p "$OUT_DIR"

echo "[package] Building..."
cd "$ROOT_DIR"

bun install --frozen-lockfile
bun run build

echo "[package] Staging files..."
mkdir -p "${STAGE_DIR}/${PKG_NAME}"

cp -a dist package.json ecosystem.config.cjs "${STAGE_DIR}/${PKG_NAME}/"
lockfiles=(package-lock.json pnpm-lock.yaml yarn.lock bun.lockb bun.lock)
for lockfile in "${lockfiles[@]}"; do
  if [[ -f "$lockfile" ]]; then
    cp -a "$lockfile" "${STAGE_DIR}/${PKG_NAME}/"
  fi
done

cat > "${STAGE_DIR}/${PKG_NAME}/BUILD_INFO.txt" <<EOF
app=${APP_NAME}
version=${VERSION}
git_sha=${GIT_SHA}
built_at_utc=${STAMP}
EOF

echo "[package] Creating tarball..."
TAR_PATH="${OUT_DIR}/${PKG_NAME}.tar.gz"
tar -C "$STAGE_DIR" -czf "$TAR_PATH" "$PKG_NAME"

echo "[package] Done: $TAR_PATH"
