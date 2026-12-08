'use strict';

const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require('electron');
const { spawn } = require('child_process');
const fs = require('fs');
const http = require('http');
const https = require('https');
const os = require('os');
const path = require('path');
const { listUsbTokenCertificates, signAttrsWithUsbToken } = require('./usbTokenNative.cjs');

let autoUpdater = null;
try {
  ({ autoUpdater } = require('electron-updater'));
} catch {
  autoUpdater = null;
}

const RENDERER_DIST_DIR = path.resolve(__dirname, 'renderer-dist');
const ONLINE_STUDIO_URL = 'https://123pdfworld.com/';
const PREFERRED_PORTS = [47221, 47222, 47223, 47224, 47225, 47226, 47227, 47228, 47229, 47230, 0];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.gz': 'application/gzip',
  '.txt': 'text/plain; charset=utf-8',
};

let mainWindow = null;
let localServer = null;
let usbBridgeServer = null;
let activeTtsProc = null;
let localServerOrigin = '';
let rendererReady = false;
const pendingPdfPaths = [];
const pendingPrintJobs = new Map();

const USB_BRIDGE_PORT = 47219;
const USB_BRIDGE_ORIGIN_RE =
  /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$|^https:\/\/(www\.)?(123pdfworld\.com|docflowpdf\.online)$|^https:\/\/[a-z0-9-]+\.(run\.app|web\.app|firebaseapp\.com)$/i;

/**
 * Exposes 123PDFWORLD's native USB DSC Token engine on loopback 127.0.0.1:47219 so
 * https://123pdfworld.com/?mode=reader in Chrome/Edge automatically detects
 * connected USB DSC tokens while the Desktop Reader is open.
 */
function startUsbBridgeLoopbackServer() {
  if (usbBridgeServer) return;
  const server = http.createServer(async (req, res) => {
    const origin = String(req.headers.origin || '');
    const allowOrigin =
      origin && USB_BRIDGE_ORIGIN_RE.test(origin) ? origin : 'https://123pdfworld.com';
    const corsHeaders = {
      'Access-Control-Allow-Origin': allowOrigin,
      Vary: 'Origin',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Access-Control-Request-Private-Network',
      'Access-Control-Allow-Private-Network': 'true',
      'Cache-Control': 'no-store',
    };

    const writeJson = (status, obj) => {
      const body = Buffer.from(JSON.stringify(obj), 'utf8');
      res.writeHead(status, {
        ...corsHeaders,
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': body.byteLength,
      });
      res.end(body);
    };

    try {
      if (req.method === 'OPTIONS') {
        res.writeHead(204, corsHeaders);
        res.end();
        return;
      }

      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      if (req.method === 'GET' && reqUrl.pathname === '/status') {
        writeJson(200, {
          ok: true,
          service: 'docflow-usb-bridge',
          version: app.getVersion(),
          platform: process.platform === 'win32' ? 'windows' : process.platform,
        });
        return;
      }

      if (req.method === 'GET' && reqUrl.pathname === '/certificates') {
        const snap = await listUsbTokenCertificates();
        writeJson(200, snap);
        return;
      }

      if (req.method === 'POST' && reqUrl.pathname === '/sign-raw') {
        const chunks = [];
        let total = 0;
        for await (const chunk of req) {
          total += chunk.length;
          if (total > 1024 * 1024) {
            writeJson(413, { ok: false, error: 'Payload too large.' });
            return;
          }
          chunks.push(chunk);
        }
        const payload = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
        const signatureB64 = await signAttrsWithUsbToken({
          thumbprint: String(payload.thumbprint || ''),
          attrsDerB64: String(payload.dataB64 || payload.attrsDerB64 || ''),
          pin: String(payload.pin || ''),
          slotId: String(payload.slotId || ''),
          keyId: String(payload.keyId || ''),
        });
        writeJson(200, { ok: true, signatureB64 });
        return;
      }

      writeJson(404, { ok: false, error: 'Not found' });
    } catch (err) {
      writeJson(500, {
        ok: false,
        error: err instanceof Error ? err.message : 'USB token bridge error',
      });
    }
  });

  server.on('error', () => {
    // Port 47219 already bound by standalone USB Token Service — no-op
    usbBridgeServer = null;
  });

  server.listen(USB_BRIDGE_PORT, '127.0.0.1', () => {
    usbBridgeServer = server;
  });
}

function stopNativeSpeech() {
  if (activeTtsProc) {
    try {
      activeTtsProc.kill();
    } catch {
      // ignore kill errors
    }
    activeTtsProc = null;
  }
}

function speakNativeText({ text, lang, rate = 1.0 }) {
  stopNativeSpeech();
  const cleanText = String(text || '').trim();
  if (!cleanText) return Promise.resolve({ ok: true });
  const clampedRate = Math.max(0.5, Math.min(2.0, Number(rate) || 1.0));
  const shortLang = String(lang || 'en').toLowerCase().split(/[-_]/)[0];

  if (process.platform === 'linux') {
    const voiceMap = { te: 'te', hi: 'hi', ta: 'ta', kn: 'kn', ml: 'ml', bn: 'bn', gu: 'gu', mr: 'mr', en: 'en' };
    const espeakVoice = voiceMap[shortLang] || 'en';
    const wpm = Math.round(155 * clampedRate);
    return new Promise((resolve) => {
      const proc = spawn('espeak-ng', ['-v', espeakVoice, '-s', String(wpm), '--stdin'], {
        stdio: ['pipe', 'ignore', 'pipe'],
      });
      activeTtsProc = proc;
      let errOut = '';
      proc.stderr?.on('data', (d) => {
        errOut += d.toString();
      });
      proc.on('error', () => {
        if (activeTtsProc === proc) activeTtsProc = null;
        resolve({
          ok: false,
          error: 'Install espeak-ng (sudo apt install espeak-ng) for offline Telugu, Hindi, and Tamil speech on Linux.',
        });
      });
      proc.on('close', (code) => {
        if (activeTtsProc === proc) activeTtsProc = null;
        if (code === 0 || code === null) {
          resolve({ ok: true });
        } else {
          resolve({ ok: false, error: errOut.trim() || 'Offline speech synthesis failed.' });
        }
      });
      try {
        proc.stdin.write(cleanText, 'utf8');
        proc.stdin.end();
      } catch {
        resolve({ ok: false, error: 'Failed to send text to espeak-ng.' });
      }
    });
  }

  if (process.platform === 'win32') {
    const sapiRate = Math.max(-5, Math.min(6, Math.round((clampedRate - 1.0) * 6)));
    const b64Text = Buffer.from(cleanText, 'utf8').toString('base64');
    const safeLang = shortLang.replace(/[^a-z]/g, '');
    const psScript = `
$ErrorActionPreference = 'Stop'
$targetLang = '${safeLang}'
$text = [System.Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('${b64Text}'))
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$synth.Rate = ${sapiRate}
$matched = $null
foreach ($v in $synth.GetInstalledVoices()) {
  if (-not $v.Enabled) { continue }
  $c = $v.VoiceInfo.Culture.Name.ToLower()
  if ($c -eq $targetLang -or $c.StartsWith($targetLang + '-')) {
    $matched = $v.VoiceInfo.Name
    break
  }
}
if (-not $matched) {
  [Console]::Error.WriteLine('NO_OS_VOICE')
  exit 2
}
$synth.SelectVoice($matched)
$synth.Speak($text)
`;
    return new Promise((resolve) => {
      const proc = spawn(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', psScript],
        { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] },
      );
      activeTtsProc = proc;
      let errOut = '';
      proc.stderr?.on('data', (d) => {
        errOut += d.toString();
      });
      proc.on('error', () => {
        if (activeTtsProc === proc) activeTtsProc = null;
        resolve({ ok: false, error: 'NO_OS_VOICE' });
      });
      proc.on('close', (code) => {
        if (activeTtsProc === proc) activeTtsProc = null;
        if (code === 0) {
          resolve({ ok: true });
        } else {
          resolve({ ok: false, error: errOut.trim() || 'NO_OS_VOICE' });
        }
      });
    });
  }

  return Promise.resolve({ ok: false, error: 'NO_OS_VOICE' });
}

function extractPdfPathsFromArgv(argv) {
  if (!Array.isArray(argv)) return [];
  const results = [];
  for (const arg of argv.slice(1)) {
    if (!arg || arg.startsWith('-')) continue;
    let cleaned = arg.replace(/^"(.*)"$/, '$1');
    if (/^file:\/\//i.test(cleaned)) {
      try {
        cleaned = decodeURIComponent(new URL(cleaned).pathname);
        if (process.platform === 'win32' && /^\/[a-zA-Z]:/.test(cleaned)) {
          cleaned = cleaned.slice(1);
        }
      } catch {
        // ignore malformed file URI
      }
    }
    if (cleaned.toLowerCase().endsWith('.pdf') && fs.existsSync(cleaned)) {
      results.push(path.resolve(cleaned));
    }
  }
  return results;
}

async function readPdfPayload(filePath) {
  const resolved = path.resolve(filePath);
  const stat = await fs.promises.stat(resolved);
  if (!stat.isFile()) return null;
  const buf = await fs.promises.readFile(resolved);
  return {
    fileName: path.basename(resolved),
    filePath: resolved,
    bytes: new Uint8Array(buf),
  };
}

async function dispatchPdfPathToRenderer(filePath) {
  if (!mainWindow || mainWindow.isDestroyed() || !rendererReady) {
    pendingPdfPaths.push(filePath);
    return;
  }
  try {
    const payload = await readPdfPayload(filePath);
    if (payload) {
      mainWindow.webContents.send('docflow:open-pdf', payload);
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  } catch (err) {
    console.error('[DocFlow Reader] Failed to read PDF:', err);
  }
}

// Single-instance lock so double-clicking another .pdf opens in the running Reader window
const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', (_event, commandLine) => {
    const pdfs = extractPdfPathsFromArgv(commandLine);
    if (pdfs.length > 0) {
      for (const pdfPath of pdfs) {
        void dispatchPdfPathToRenderer(pdfPath);
      }
    } else if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

// Collect startup PDF paths passed via Windows/Linux OS "Open with DocFlow PDF Reader"
for (const startupPdf of extractPdfPathsFromArgv(process.argv)) {
  pendingPdfPaths.push(startupPdf);
}

app.on('open-file', (event, filePath) => {
  event.preventDefault();
  if (filePath && filePath.toLowerCase().endsWith('.pdf')) {
    void dispatchPdfPathToRenderer(filePath);
  }
});

/**
 * Serves bundled renderer-dist/ strictly over loopback 127.0.0.1 so Chromium ES Module
 * Workers (pdf.worker.min.mjs), WebCrypto (crypto.subtle), IndexedDB, and localStorage
 * work 100% natively offline with zero custom-scheme restrictions.
 */
function startLocalReaderServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      try {
        const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
        let relPath = decodeURIComponent(reqUrl.pathname || '/');
        if (relPath === '/__docflow_print__') {
          const jobId = reqUrl.searchParams.get('id') || '';
          const job = pendingPrintJobs.get(jobId);
          if (!job || !job.html) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('Print job expired');
            return;
          }
          const buf = Buffer.from(job.html, 'utf8');
          res.writeHead(200, {
            'Content-Type': 'text/html; charset=utf-8',
            'Content-Length': buf.byteLength,
            'Cache-Control': 'no-store',
          });
          res.end(buf);
          return;
        }
        if (relPath === '/__docflow_print_open__') {
          const jobId = reqUrl.searchParams.get('id') || '';
          const job = pendingPrintJobs.get(jobId);
          if (job && job.tempPdfPath && fs.existsSync(job.tempPdfPath)) {
            void shell.openPath(job.tempPdfPath);
            res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('OK');
            return;
          }
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Not found');
          return;
        }
        if (relPath === '/' || relPath === '' || relPath === '/reader') {
          relPath = '/index.html';
        }

        const candidate = path.resolve(RENDERER_DIST_DIR, '.' + relPath);
        let fileToServe = candidate;
        if (
          !candidate.startsWith(RENDERER_DIST_DIR + path.sep) &&
          candidate !== RENDERER_DIST_DIR
        ) {
          res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Forbidden');
          return;
        }

        if (!fs.existsSync(fileToServe) || fs.statSync(fileToServe).isDirectory()) {
          const requestedExt = path.extname(relPath).toLowerCase();
          if (requestedExt && requestedExt !== '.html') {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('Not Found');
            return;
          }
          fileToServe = path.join(RENDERER_DIST_DIR, 'index.html');
        }

        const ext = path.extname(fileToServe).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';
        const data = await fs.promises.readFile(fileToServe);
        res.writeHead(200, {
          'Content-Type': contentType,
          'Content-Length': data.byteLength,
          'Cache-Control': 'no-cache',
        });
        res.end(data);
      } catch {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Internal Error');
      }
    });

    let idx = 0;
    const tryListen = () => {
      const port = PREFERRED_PORTS[idx++];
      server.once('error', (err) => {
        if ((err.code === 'EADDRINUSE' || err.code === 'EACCES') && idx < PREFERRED_PORTS.length) {
          tryListen();
        } else {
          reject(err);
        }
      });
      server.listen(port, '127.0.0.1', () => {
        const addr = server.address();
        const boundPort = typeof addr === 'object' && addr ? addr.port : port;
        localServer = server;
        localServerOrigin = `http://127.0.0.1:${boundPort}`;
        resolve(localServerOrigin);
      });
    };

    tryListen();
  });
}

function isAllowedAuthPopupUrl(urlStr) {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'accounts.google.com' ||
      host.endsWith('.firebaseapp.com') ||
      host.endsWith('.google.com') ||
      host.endsWith('.googleapis.com')
    );
  } catch {
    return false;
  }
}

function sendMenuAction(action) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.webContents.send('docflow:menu-action', action);
}

function buildNativeMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Open PDF...',
          accelerator: 'CmdOrCtrl+O',
          click: async () => {
            if (!mainWindow || mainWindow.isDestroyed()) return;
            const res = await dialog.showOpenDialog(mainWindow, {
              title: 'Open PDF Document',
              properties: ['openFile', 'multiSelections'],
              filters: [{ name: 'PDF Documents', extensions: ['pdf'] }],
            });
            if (!res.canceled) {
              for (const fp of res.filePaths) {
                await dispatchPdfPathToRenderer(fp);
              }
            }
          },
        },
        { type: 'separator' },
        {
          label: 'Save',
          accelerator: 'CmdOrCtrl+S',
          click: () => sendMenuAction('save'),
        },
        {
          label: 'Save As...',
          accelerator: 'CmdOrCtrl+Shift+S',
          click: () => sendMenuAction('save-as'),
        },
        {
          label: 'Export Current Page as PNG...',
          click: () => sendMenuAction('export-png'),
        },
        { type: 'separator' },
        {
          label: 'Print...',
          accelerator: 'CmdOrCtrl+P',
          click: () => sendMenuAction('print'),
        },
        { type: 'separator' },
        {
          label: 'Find in Document...',
          accelerator: 'CmdOrCtrl+F',
          click: () => sendMenuAction('find'),
        },
        {
          label: 'Document Properties...',
          accelerator: 'CmdOrCtrl+D',
          click: () => sendMenuAction('properties'),
        },
        {
          label: 'Close Document',
          accelerator: 'CmdOrCtrl+W',
          click: () => sendMenuAction('close-doc'),
        },
        { type: 'separator' },
        {
          label: 'Open Online 123pdfworld.com Studio',
          click: () => void shell.openExternal(ONLINE_STUDIO_URL),
        },
        { type: 'separator' },
        { role: 'quit', label: 'Exit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'Check for Updates...',
          click: () => void checkForDesktopUpdates(true),
        },
        { type: 'separator' },
        {
          label: 'Visit 123pdfworld.com',
          click: () => void shell.openExternal(ONLINE_STUDIO_URL),
        },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function readUpdateConfig() {
  try {
    const raw = fs.readFileSync(path.join(__dirname, 'update-config.json'), 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.owner === 'string' && typeof parsed.repo === 'string') {
      return { owner: parsed.owner.trim(), repo: parsed.repo.trim() };
    }
  } catch {
    // ignore missing/invalid config
  }
  return { owner: '', repo: '' };
}

function compareSemver(a, b) {
  const pa = String(a || '0.0.0').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '0.0.0').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  }
  return 0;
}

function fetchLatestGithubRelease(owner, repo) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      {
        hostname: 'api.github.com',
        path: `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/releases/latest`,
        headers: {
          'User-Agent': `123PDFWORLD-Reader/${app.getVersion()}`,
          Accept: 'application/vnd.github+json',
        },
        timeout: 8000,
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            try {
              resolve(JSON.parse(body));
            } catch (err) {
              reject(err);
            }
          } else {
            reject(new Error(`HTTP ${res.statusCode || 0}`));
          }
        });
      },
    );
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy(new Error('Update check timed out'));
    });
  });
}

let updaterInitialized = false;
let manualUpdateCheck = false;

function initAutoUpdater() {
  if (updaterInitialized || !autoUpdater) return;
  updaterInitialized = true;
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('update-available', async (info) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const version = info?.version || 'latest';
    const res = await dialog.showMessageBox(mainWindow, {
      type: 'info',
      buttons: ['Download Update', 'Later'],
      defaultId: 0,
      cancelId: 1,
      title: 'Update Available',
      message: `123PDFWORLD Reader v${version} is available.`,
      detail: `You are currently using v${app.getVersion()}. Download and install the update in the background?`,
    });
    if (res.response === 0) {
      void autoUpdater.downloadUpdate();
    }
    manualUpdateCheck = false;
  });

  autoUpdater.on('update-not-available', () => {
    if (manualUpdateCheck && mainWindow && !mainWindow.isDestroyed()) {
      void dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'Up to Date',
        message: `123PDFWORLD Reader v${app.getVersion()} is already the latest version.`,
      });
    }
    manualUpdateCheck = false;
  });

  autoUpdater.on('update-downloaded', async (info) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const version = info?.version || 'latest';
    const res = await dialog.showMessageBox(mainWindow, {
      type: 'info',
      buttons: ['Restart & Install Now', 'Install on Exit'],
      defaultId: 0,
      cancelId: 1,
      title: 'Update Ready to Install',
      message: `123PDFWORLD Reader v${version} has been downloaded.`,
      detail: 'Restart the app now to apply the update.',
    });
    if (res.response === 0) {
      autoUpdater.quitAndInstall(false, true);
    }
  });

  autoUpdater.on('error', () => {
    if (manualUpdateCheck && mainWindow && !mainWindow.isDestroyed()) {
      void dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'Update Check',
        message: 'Could not reach the update server.',
        detail: 'You may be offline, or no published GitHub Release is available yet.',
      });
    }
    manualUpdateCheck = false;
  });
}

async function checkForDesktopUpdates(isManual = false) {
  if (!app.isPackaged) {
    if (isManual && mainWindow && !mainWindow.isDestroyed()) {
      void dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'Check for Updates',
        message: `Running development build v${app.getVersion()}.`,
      });
    }
    return;
  }

  // Windows NSIS (.exe) & Linux AppImage support native silent/1-click electron-updater
  const supportsNativeAutoUpdate =
    Boolean(autoUpdater) &&
    (process.platform === 'win32' || (process.platform === 'linux' && Boolean(process.env.APPIMAGE)));

  if (supportsNativeAutoUpdate) {
    initAutoUpdater();
    manualUpdateCheck = isManual;
    try {
      await autoUpdater.checkForUpdates();
    } catch {
      manualUpdateCheck = false;
    }
    return;
  }

  // Linux .deb fallback: check GitHub Releases and offer direct .deb download link
  const { owner, repo } = readUpdateConfig();
  if (!owner || !repo) {
    if (isManual && mainWindow && !mainWindow.isDestroyed()) {
      void dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'Check for Updates',
        message: `123PDFWORLD Reader v${app.getVersion()}`,
        detail: 'Visit 123pdfworld.com or your GitHub Releases page to check for newer .deb packages.',
      });
    }
    return;
  }

  try {
    const release = await fetchLatestGithubRelease(owner, repo);
    const latestVer = String(release.tag_name || '').replace(/^v/i, '');
    if (latestVer && compareSemver(latestVer, app.getVersion()) > 0) {
      const assets = Array.isArray(release.assets) ? release.assets : [];
      const debAsset = assets.find((a) => typeof a?.name === 'string' && a.name.toLowerCase().endsWith('.deb'));
      const downloadUrl = debAsset?.browser_download_url || release.html_url;
      if (mainWindow && !mainWindow.isDestroyed()) {
        const res = await dialog.showMessageBox(mainWindow, {
          type: 'info',
          buttons: ['Download Latest .deb', 'Later'],
          defaultId: 0,
          cancelId: 1,
          title: 'Update Available',
          message: `123PDFWORLD Reader v${latestVer} is available.`,
          detail: `You are running v${app.getVersion()}. Download the updated .deb package to upgrade.`,
        });
        if (res.response === 0 && downloadUrl) {
          void shell.openExternal(downloadUrl);
        }
      }
    } else if (isManual && mainWindow && !mainWindow.isDestroyed()) {
      void dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'Up to Date',
        message: `123PDFWORLD Reader v${app.getVersion()} is already the latest version.`,
      });
    }
  } catch {
    if (isManual && mainWindow && !mainWindow.isDestroyed()) {
      void dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'Update Check',
        message: 'Unable to check for updates while offline.',
      });
    }
  }
}

function createMainWindow() {
  const iconFile = process.platform === 'win32' ? 'icon.ico' : 'icon.png';
  const packagedIconPath = path.join(process.resourcesPath || '', 'icons', iconFile);
  const devIconPath = path.resolve(__dirname, 'build', iconFile);
  const iconPath = fs.existsSync(packagedIconPath)
    ? packagedIconPath
    : fs.existsSync(devIconPath)
      ? devIconPath
      : undefined;

  rendererReady = false;

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 860,
    minHeight: 600,
    title: '123PDFWORLD Reader',
    backgroundColor: '#0F172A',
    icon: iconPath,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  });

  // Route external links to the system default browser; allow Google/Firebase OAuth popups for Drive handoff
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedAuthPopupUrl(url)) {
      return { action: 'allow' };
    }
    if (/^https?:\/\//i.test(url)) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (localServerOrigin && url.startsWith(localServerOrigin)) return;
    if (isAllowedAuthPopupUrl(url)) return;
    event.preventDefault();
    if (/^https?:\/\//i.test(url)) {
      void shell.openExternal(url);
    }
  });

  void mainWindow.loadURL(`${localServerOrigin}/?mode=reader`);

  mainWindow.on('closed', () => {
    rendererReady = false;
    mainWindow = null;
  });
}

function registerIpcHandlers() {
  ipcMain.handle('docflow:getPendingPdfs', async () => {
    rendererReady = true;
    const out = [];
    while (pendingPdfPaths.length > 0) {
      const fp = pendingPdfPaths.shift();
      if (!fp) continue;
      try {
        const payload = await readPdfPayload(fp);
        if (payload) out.push(payload);
      } catch {
        // skip unreadable path
      }
    }
    return out;
  });

  ipcMain.handle('docflow:pickPdfFiles', async () => {
    if (!mainWindow || mainWindow.isDestroyed()) return [];
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Open PDF Document',
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'PDF Documents', extensions: ['pdf'] }],
    });
    if (res.canceled || !res.filePaths.length) return [];
    const payloads = [];
    for (const fp of res.filePaths) {
      try {
        const payload = await readPdfPayload(fp);
        if (payload) payloads.push(payload);
      } catch {
        // skip unreadable file
      }
    }
    return payloads;
  });

  ipcMain.handle('docflow:savePdfDirect', async (_event, args) => {
    const targetPath = typeof args?.filePath === 'string' ? args.filePath.trim() : '';
    if (!targetPath) return { saved: false, error: 'No target file path' };
    try {
      const bytes = args?.bytes instanceof Uint8Array ? args.bytes : new Uint8Array(args?.bytes || []);
      await fs.promises.writeFile(targetPath, Buffer.from(bytes));
      return { saved: true, filePath: targetPath };
    } catch (err) {
      return { saved: false, error: err instanceof Error ? err.message : 'Write failed' };
    }
  });

  ipcMain.handle('docflow:savePdfAs', async (_event, args) => {
    if (!mainWindow || mainWindow.isDestroyed()) return { saved: false };
    const safeName =
      typeof args?.suggestedFileName === 'string' && args.suggestedFileName.trim()
        ? path.basename(args.suggestedFileName.trim())
        : 'document.pdf';
    const res = await dialog.showSaveDialog(mainWindow, {
      title: 'Save PDF As',
      defaultPath: safeName.toLowerCase().endsWith('.pdf') ? safeName : `${safeName}.pdf`,
      filters: [{ name: 'PDF Document', extensions: ['pdf'] }],
    });
    if (res.canceled || !res.filePath) return { saved: false };
    const bytes = args?.bytes instanceof Uint8Array ? args.bytes : new Uint8Array(args?.bytes || []);
    await fs.promises.writeFile(res.filePath, Buffer.from(bytes));
    return { saved: true, filePath: res.filePath };
  });

  ipcMain.handle('docflow:openExternal', async (_event, url) => {
    if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
      await shell.openExternal(url);
      return true;
    }
    return false;
  });

  ipcMain.handle('docflow:printHtml', async (_event, payload) => {
    const rawHtml = typeof payload === 'string' ? payload : payload?.html;
    const rawTitle =
      typeof payload === 'object' && payload && typeof payload.title === 'string'
        ? payload.title
        : 'Document';
    const rawPdfBytes =
      typeof payload === 'object' && payload && payload.pdfBytes ? payload.pdfBytes : null;

    if (typeof rawHtml !== 'string' || !rawHtml.trim() || !localServerOrigin) {
      return false;
    }

    const jobId = `print_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    let tempPdfPath = '';
    if (rawPdfBytes) {
      try {
        const bytes = rawPdfBytes instanceof Uint8Array ? rawPdfBytes : new Uint8Array(rawPdfBytes);
        if (bytes.byteLength > 0) {
          const cleanName = rawTitle.replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/\.pdf$/i, '') || 'Document';
          tempPdfPath = path.join(os.tmpdir(), `docflow-print-${jobId}-${cleanName}.pdf`);
          await fs.promises.writeFile(tempPdfPath, Buffer.from(bytes));
        }
      } catch {
        tempPdfPath = '';
      }
    }

    const toolbarCss = `<style>
      .df-print-bar {
        position: sticky; top: 0; z-index: 9999;
        display: flex; align-items: center; justify-content: space-between; gap: 12px;
        padding: 10px 16px; background: #0f172a; color: #f8fafc;
        font-family: system-ui, -apple-system, Segoe UI, sans-serif; font-size: 13px;
        box-shadow: 0 2px 8px rgba(0,0,0,0.2);
      }
      .df-print-actions { display: flex; align-items: center; gap: 8px; }
      .df-btn {
        border: 0; border-radius: 6px; padding: 7px 14px; font-size: 12px; font-weight: 600;
        cursor: pointer; background: #2563eb; color: #fff;
      }
      .df-btn:hover { background: #1d4ed8; }
      .df-btn-sec { background: #334155; color: #e2e8f0; }
      .df-btn-sec:hover { background: #475569; }
      @media screen {
        body { background: #e2e8f0 !important; }
        img { max-width: 820px; margin: 16px auto !important; box-shadow: 0 4px 18px rgba(15,23,42,0.18); background: #fff; }
      }
      @media print {
        .df-print-bar { display: none !important; }
        body { background: #fff !important; margin: 0 !important; padding: 0 !important; }
        img { max-width: none !important; width: 100% !important; margin: 0 !important; box-shadow: none !important; }
      }
    </style>`;

    const openSysBtn = tempPdfPath
      ? `<button class="df-btn df-btn-sec" type="button" onclick="fetch('/__docflow_print_open__?id=${encodeURIComponent(jobId)}')">Open in System PDF Viewer</button>`
      : '';

    const toolbarHtml = `<div class="df-print-bar">
      <strong>Print Preview — ${rawTitle.replace(/[<>&"]/g, '')}</strong>
      <div class="df-print-actions">
        <button class="df-btn" type="button" onclick="window.print()">Print...</button>
        ${openSysBtn}
        <button class="df-btn df-btn-sec" type="button" onclick="window.close()">Close</button>
      </div>
    </div>`;

    const enhancedHtml = rawHtml
      .replace('</head>', `${toolbarCss}</head>`)
      .replace('<body>', `<body>${toolbarHtml}`);

    pendingPrintJobs.set(jobId, { html: enhancedHtml, tempPdfPath });

    return new Promise((resolve) => {
      let settled = false;
      const done = (ok) => {
        if (settled) return;
        settled = true;
        resolve(ok);
      };

      const printWin = new BrowserWindow({
        parent: mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined,
        show: true,
        width: 920,
        height: 780,
        title: `Print — ${rawTitle}`,
        autoHideMenuBar: true,
        backgroundColor: '#E2E8F0',
        webPreferences: {
          contextIsolation: true,
          nodeIntegration: false,
        },
      });
      printWin.setMenuBarVisibility(false);

      printWin.on('closed', () => {
        const job = pendingPrintJobs.get(jobId);
        pendingPrintJobs.delete(jobId);
        if (job && job.tempPdfPath) {
          fs.promises.unlink(job.tempPdfPath).catch(() => {});
        }
        done(true);
      });

      const loadTimeout = setTimeout(() => done(true), 12000);

      printWin.webContents.once('did-finish-load', async () => {
        clearTimeout(loadTimeout);
        try {
          await printWin.webContents.executeJavaScript(`
            Promise.all(Array.from(document.images).map((img) => {
              if (img.complete) return img.decode ? img.decode().catch(() => {}) : Promise.resolve();
              return new Promise((r) => {
                img.onload = () => (img.decode ? img.decode().catch(() => {}).finally(r) : r());
                img.onerror = r;
              });
            }))
          `);
        } catch {
          // continue even if image decode check fails
        }

        if (!printWin.isDestroyed()) {
          printWin.show();
          printWin.focus();
        }
        // Resolve main window IPC immediately so main UI never hangs on "Opening system print dialog..."
        done(true);

        setTimeout(() => {
          if (printWin.isDestroyed()) return;
          try {
            printWin.webContents.print(
              {
                silent: false,
                printBackground: true,
              },
              () => {
                // Keep print preview open until user closes it (or clicks Print again)
              },
            );
          } catch {
            // User can still click Print... or Open in System PDF Viewer inside the preview window
          }
        }, 250);
      });

      printWin.webContents.once('did-fail-load', () => {
        clearTimeout(loadTimeout);
        done(false);
      });

      void printWin.loadURL(`${localServerOrigin}/__docflow_print__?id=${encodeURIComponent(jobId)}`);
    });
  });

  ipcMain.handle('docflow:checkForUpdates', async () => {
    await checkForDesktopUpdates(true);
  });

  ipcMain.handle('docflow:usbList', async () => {
    return listUsbTokenCertificates();
  });

  ipcMain.handle('docflow:usbSign', async (_event, payload) => {
    const signatureB64 = await signAttrsWithUsbToken(payload);
    return { ok: true, signatureB64 };
  });

  ipcMain.handle('docflow:speakText', async (_event, payload) => {
    return speakNativeText(payload || {});
  });

  ipcMain.handle('docflow:stopSpeak', async () => {
    stopNativeSpeech();
  });
}

app.setName('123PDFWORLD Reader');

app.whenReady().then(async () => {
  await startLocalReaderServer();
  startUsbBridgeLoopbackServer();
  registerIpcHandlers();
  buildNativeMenu();
  createMainWindow();

  // Silently check for pushed Windows/Linux updates 6 seconds after launch (no-op when offline)
  setTimeout(() => {
    void checkForDesktopUpdates(false);
  }, 6000);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('will-quit', () => {
  stopNativeSpeech();
  if (usbBridgeServer) {
    try {
      usbBridgeServer.close();
    } catch {
      // ignore close errors
    }
    usbBridgeServer = null;
  }
  if (localServer) {
    try {
      localServer.close();
    } catch {
      // ignore close errors
    }
    localServer = null;
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
