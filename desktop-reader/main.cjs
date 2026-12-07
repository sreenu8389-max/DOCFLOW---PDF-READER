'use strict';

const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require('electron');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { listUsbTokenCertificates, signAttrsWithUsbToken } = require('./usbTokenNative.cjs');

const RENDERER_DIST_DIR = path.resolve(__dirname, 'renderer-dist');
const ONLINE_STUDIO_URL = 'https://docflowpdf.online/';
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
  '.txt': 'text/plain; charset=utf-8',
};

let mainWindow = null;
let localServer = null;
let localServerOrigin = '';
let rendererReady = false;
const pendingPdfPaths = [];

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
          label: 'Open Online DocFlowpdf.online Studio',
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
          label: 'Visit DocFlowpdf.online',
          click: () => void shell.openExternal(ONLINE_STUDIO_URL),
        },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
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
    title: 'DocFlow PDF Reader',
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

  ipcMain.handle('docflow:usbList', async () => {
    return listUsbTokenCertificates();
  });

  ipcMain.handle('docflow:usbSign', async (_event, payload) => {
    const signatureB64 = await signAttrsWithUsbToken(payload);
    return { ok: true, signatureB64 };
  });
}

app.setName('DocFlow PDF Reader');

app.whenReady().then(async () => {
  await startLocalReaderServer();
  registerIpcHandlers();
  buildNativeMenu();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('will-quit', () => {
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
