#!/bin/sh
set -eu

export DOCFLOW_DISABLE_UPDATES=1
if [ -n "${XDG_RUNTIME_DIR:-}" ] && [ -n "${FLATPAK_ID:-}" ]; then
  export TMPDIR="$XDG_RUNTIME_DIR/app/$FLATPAK_ID"
  mkdir -p "$TMPDIR"
fi

APP_DIR="/app/lib/123pdfworld-reader"
BIN=""
for candidate in docflow-pdf-reader-desktop docflow-pdf-reader 123pdfworld-reader; do
  if [ -x "$APP_DIR/$candidate" ]; then
    BIN="$APP_DIR/$candidate"
    break
  fi
done

if [ -z "$BIN" ]; then
  echo "123PDFWORLD Reader executable not found in $APP_DIR" >&2
  exit 1
fi

exec zypak-wrapper "$BIN" "$@"
