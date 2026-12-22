#!/bin/sh
set -e

# BOSS Linux / Debian post-remove script for 123PDFWORLD Reader
# Refresh Freedesktop MIME and desktop entry caches cleanly
if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database -q /usr/share/applications || true
fi
if command -v update-mime-database >/dev/null 2>&1; then
  update-mime-database /usr/share/mime >/dev/null 2>&1 || true
fi
if command -v gtk-update-icon-cache >/dev/null 2>&1 && [ -d /usr/share/icons/hicolor ]; then
  gtk-update-icon-cache -f -q /usr/share/icons/hicolor || true
fi

exit 0
