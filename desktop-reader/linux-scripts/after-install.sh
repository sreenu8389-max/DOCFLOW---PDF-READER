#!/bin/sh
set -e

# BOSS Linux / Debian post-install script for 123PDFWORLD Reader
# 1. Ensure chrome-sandbox has root SUID bit on Debian/BOSS kernels without unprivileged user namespaces
APP_DIR="/opt/123PDFWORLD Reader"
if [ -f "$APP_DIR/chrome-sandbox" ]; then
  chown root:root "$APP_DIR/chrome-sandbox" || true
  chmod 4755 "$APP_DIR/chrome-sandbox" || true
fi

# 2. Provision example enterprise IT policy without overwriting any existing admin policy
mkdir -p /etc/123pdfworld
if [ ! -f /etc/123pdfworld/policy.json.example ] && [ -f "$APP_DIR/resources/policy.json.example" ]; then
  cp "$APP_DIR/resources/policy.json.example" /etc/123pdfworld/policy.json.example || true
  chmod 0644 /etc/123pdfworld/policy.json.example || true
fi

# 3. Refresh Freedesktop MIME associations (.pdf) and desktop icons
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
