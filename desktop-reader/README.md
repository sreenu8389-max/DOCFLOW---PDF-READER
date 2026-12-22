# 123PDFWORLD Reader — Native Offline Desktop Installers (.exe, .AppImage, .deb & BOSS Linux Air-Gap)

This folder packages **123PDFWORLD Reader** as a 100% offline native desktop application (MIT open-source standalone reader, zero browser dependency) using Electron:

- **Windows**: `123PDFWORLD-Reader-Setup-<version>-x64.exe` (NSIS installer) & Microsoft Store `.appx`
- **Linux (Standard)**: `123PDFWORLD-Reader-<version>-x86_64.AppImage` and `123pdfworld-reader_<version>_amd64.deb`
- **BOSS Linux / NICNET (Air-Gap)**: `123pdfworld-reader-boss-airgap_<version>_amd64.deb` (pre-configured with zero outbound network pings, disabled auto-updater/external links, and automatic 2–4 GB RAM optimization)

## Built-In Offline Features

- **100% Offline Reader**: Crisp HiDPI zoom (up to 500%), thumbnails, print preview, 5-color highlights, 128-bit password lock, handwritten eSign, and X.509 certificate signing (`.p12`/`.pfx`/`.pem`).
- **All 22 Scheduled Indian Languages + English Offline**: Built-in Tesseract WASM OCR (`16 .traineddata.gz` packs bundled locally) and offline Read Aloud (`espeak-ng` + bundled speech fallback).
- **Native USB DSC Token Auto-Detect & Signing**: Built directly into the desktop app (Windows CryptoAPI/CNG + Linux PKCS#11/OpenSC) for ePass2003, ProxKey, Watchdata, SafeNet eToken, YubiKey, Gemalto, and CCID smart-card tokens.
- **Physical Hardware Scanner Support**: Direct Linux SANE (`sane-utils`, `sane-airscan`) and Windows WIA + Wi-Fi eSCL scanner integration.

## BOSS Linux & Air-Gapped Intranet (NICNET) Deployment

### 1. Install via `apt` / `dpkg` on BOSS Linux (Debian 12/13 x86-64)

```bash
# Install the Air-Gap BOSS Linux package (resolves OpenSC / SANE / Indic fonts automatically when APT is available)
sudo apt install ./123pdfworld-reader-boss-airgap_1.2.5_amd64.deb

# Or offline without internet (dpkg):
sudo dpkg -i 123pdfworld-reader-boss-airgap_1.2.5_amd64.deb
```

### 2. Enterprise IT Policy (`/etc/123pdfworld/policy.json`)

An example policy file is installed to `/etc/123pdfworld/policy.json.example`. To enforce Air-Gap or Low-RAM policy on any standard `.deb` installation, copy it to `/etc/123pdfworld/policy.json`:

```json
{
  "airGapMode": true,
  "disableUpdates": true,
  "disableExternalLinks": true,
  "disableWebHandoff": true,
  "disableUsbBridgeCors": true,
  "lowRamMode": "auto",
  "disableGpu": false
}
```

When `airGapMode` is enabled (either via the BOSS Air-Gap `.deb`, `/etc/123pdfworld/policy.json`, `DOCFLOW_AIRGAP=1`, or `--airgap`):
- Electron installs a strict `webRequest` network firewall cancelling every non-loopback request.
- Chromium background networking, component updates, domain reliability, and pings are disabled at startup.
- Auto-updater checks, Google Drive/AdSense hooks, and external `123pdfworld.com` menu/toolbar actions are completely disabled and hidden.
- On desktops with ≤ 4.5 GB RAM (such as 2–4 GB BOSS Linux terminals), V8 heap limits (`384 MB` on ≤ 2.5 GB RAM, `512 MB` on ≤ 4.5 GB RAM), `/dev/shm` safety, and renderer process limits activate automatically.

### 3. GPG Package & APT Repository Signing

To publish GPG-signed `.deb` packages and a signed offline APT repository (`InRelease`, `Release.gpg`, `SHA256SUMS.asc`, and `123pdfworld-archive-keyring.gpg`), configure these GitHub Actions secrets:
- `LINUX_GPG_PRIVATE_KEY`: ASCII-armored GPG private signing key (`gpg --armor --export-secret-keys <KEY_ID>`)
- `LINUX_GPG_PASSPHRASE` *(optional)*: Passphrase for the private key, if set

## Build Locally

```bash
# 1. Build lightweight offline Reader renderer
npm install
npm run build:reader

# 2. Package desktop installers
cd desktop-reader
npm install
npm run dist:linux       # Standard .AppImage + .deb
npm run dist:linux:boss  # Hardened BOSS Linux Air-Gap .deb
npm run dist:win         # Windows NSIS .exe
```

## Licensing Note (MeitY OSS Policy)

This standalone offline desktop reader (`desktop-reader/`) is licensed under the **MIT License**, making it compatible with C-DAC BOSS Linux FOSS packaging and government intranet distribution.
