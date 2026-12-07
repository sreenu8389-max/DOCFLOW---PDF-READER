'use strict';

const { app, BrowserWindow, Menu, dialog, ipcMain, protocol, shell } = require('electron');
const fs = require('fs');
const path = require('path');
const { listUsbTokenCertificates, signAttrsWithUsbToken } = require('./usbTokenNative.cjs');

const READER_SCHEME = 'docflow';
const READER_HOST = 'reader';
const RENDERER_DIST_DIR = path.resolve(__dirname, 'renderer-dist');
const ONLINE_STUDIO_URL = 'https://docflowpdf.online/';

// Register docflow:// as a secure standard origin so WebCrypto (crypto.subtle),
// IndexedDB, localStorage, ES modules, and pdf.worker.min.mjs work 100% offline.
protocol.registerSchemesAsPrivileged([
  {
    scheme: READER_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
};

let mainWindow = null;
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
    bytes: new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength),
  };
}

async function dispatchPdfPathToRenderer(filePath) {
  if (!mainWindow || mainWindow.isDestroyed()) {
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

function registerReaderProtocol() {
  protocol.handle(READER_SCHEME, async (request) => {
    try {
      const reqUrl = new URL(request.url);
      let relPath = decodeURIComponent(reqUrl.pathname || '/');
      if (relPath === '/' || relPath === '' || relPath === '/reader') {
        relPath = '/index.html';
      }
      // Strict path containment check against renderer-dist
      const candidate = path.resolve(RENDERER_DIST_DIR, '.' + relPath);
      let fileToServe = candidate;
      if (
        !candidate.startsWith(RENDERER_DIST_DIR + path.sep) &&
        candidate !== RENDERER_DIST_DIR
      ) {
        return new Response('Forbidden', { status: 403 });
      }
      if (!fs.existsSync(fileToServe) || fs.statSync(fileToServe).isDirectory()) {
        // Never serve index.html for missing JS/CSS/media assets; only fallback for SPA routes
        const requestedExt = path.extname(relPath).toLowerCase();
        if (requestedExt && requestedExt !== '.html') {
          return new Response('Not Found', { status: 404 });
        }
        fileToServe = path.join(RENDERER_DIST_DIR, 'index.html');
      }

      const ext = path.extname(fileToServe).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      const data = await fs.promises.readFile(fileToServe);
      return new Response(data, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'no-cache',
        },
      });
    } catch {
      return new Response('Not Found', { status: 404 });
    }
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

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 860,
    minHeight: 600,
    title: 'DocFlow PDF Reader',
    backgroundColor: '#0F172A',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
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
    if (url.startsWith(`${READER_SCHEME}://${READER_HOST}`)) return;
    if (isAllowedAuthPopupUrl(url)) return;
    event.preventDefault();
    if (/^https?:\/\//i.test(url)) {
      void shell.openExternal(url);
    }
  });

  void mainWindow.loadURL(`${READER_SCHEME}://${READER_HOST}/?mode=reader`);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function registerIpcHandlers() {
  ipcMain.handle('docflow:getPendingPdfs', async () => {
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

app.whenReady().then(() => {
  registerReaderProtocol();
  registerIpcHandlers();
  buildNativeMenu();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
