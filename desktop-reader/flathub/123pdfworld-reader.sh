#!/bin/sh
set -eu

export DOCFLOW_DISABLE_UPDATES=1
if [ -n "${XDG_RUNTIME_DIR:-}" ] && [ -n "${FLATPAK_ID:-}" ]; then
  export TMPDIR="$XDG_RUNTIME_DIR/app/$FLATPAK_ID"
  mkdir -p "$TMPDIR"
fi

APP_DIR="/app/lib/123pdfworld-reader"
BIN="$APP_DIR/docflow-pdf-reader-desktop"
if [ ! -x "$BIN" ] && [ -x "$APP_DIR/docflow-pdf-reader" ]; then
  BIN="$APP_DIR/docflow-pdf-reader"
fi

exec zypak-wrapper "$BIN" "$@"
