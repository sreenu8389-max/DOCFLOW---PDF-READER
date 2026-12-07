# DocFlow PDF Reader — Native Desktop Installers (.exe, .AppImage, .deb)

This folder packages **DocFlow PDF Reader** as a full-fledged, 100% offline native desktop application (zero browser dependency, just like Adobe Reader) using Electron:

- **Windows**: `DocFlow-PDF-Reader-Setup-1.0.0-x64.exe` (NSIS installer with `.pdf` file association & DocFlow PDF icons) and `DocFlow-PDF-Reader-Portable-1.0.0-x64.exe`
- **Linux**: `DocFlow-PDF-Reader-1.0.0-x86_64.AppImage` and `docflow-pdf-reader_1.0.0_amd64.deb`

## Built-In Offline Features

- **100% Offline Reader Only**: View, Continuous Zoom, Thumbnails, Print, 5-Color Highlights, 128-bit Password Lock, Handwritten eSign, X.509 Certificate Sign (`.p12`/`.pfx`/`.pem`).
- **Native USB DSC Token Auto-Detect & Signing**: Built directly into the desktop app (Windows CryptoAPI/CNG + Linux PKCS#11/OpenSC) for ePass2003, ProxKey, Watchdata, SafeNet eToken, YubiKey, Gemalto, and CCID smart-card tokens — no separate localhost bridge required.
- **Native OS Integration**: Double-click any `.pdf` file in Windows Explorer or Linux Files to open directly in DocFlow PDF Reader, with native Open/Save As dialogs and 1-click **Upload to Drive · Open with DocFlowpdf.online** handoff for online Studio services (OCR, Photo Scanner, Organizer, Office Conversion).

## Build Locally

From the project root:

```bash
# 1. Install root dependencies and build the lightweight Reader renderer
npm install
npm run build:reader

# 2. Install desktop packager dependencies
cd desktop-reader
npm install

# 3. Build installers for your OS
npm run dist:win     # On Windows -> release/*.exe (NSIS Setup + Portable)
npm run dist:linux   # On Linux   -> release/*.AppImage and release/*.deb
```

## Automated Cloud Builds (Windows `.exe` + Linux `.AppImage` & `.deb`)

Push this repository to GitHub and either:
- Run **Actions → Build Native DocFlow PDF Reader (.exe, .AppImage, .deb) → Run workflow** to download the compiled installers directly from Artifacts, or
- Push a version tag (`git tag v1.0.0 && git push --tags`) to publish a GitHub Release with all `.exe`, `.AppImage`, and `.deb` files attached automatically.
