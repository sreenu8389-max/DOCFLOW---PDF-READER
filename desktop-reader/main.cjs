'use strict';

const { app, BrowserWindow, Menu, dialog, ipcMain, session, shell } = require('electron');
const { spawn } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const https = require('https');
const os = require('os');
const path = require('path');
const {
  listUsbTokenCertificates,
  signAttrsWithUsbToken,
  signCmsDetachedWithUsbToken,
} = require('./usbTokenNative.cjs');
const { listPhysicalScanners, probeEsclScanner, scanFromPhysicalDevice } = require('./scannerNative.cjs');
const {
  sharePdfNative,
  shareTextNative,
  stagePdfForSharing,
  launchWindowsBluetoothWizard,
} = require('./shareNative.cjs');
const {
  resolveDesktopPolicy,
  isAllowedAirGapUrl,
  applyElectronRuntimeSwitches,
} = require('./policyEngine.cjs');

// Resolve BOSS Linux / NICNET Air-Gap & Low-RAM policy BEFORE app.whenReady()
const RUNTIME_POLICY = resolveDesktopPolicy();
applyElectronRuntimeSwitches(app, RUNTIME_POLICY);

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
let localServerPort = 0;
let rendererReady = false;
const pendingPdfPaths = [];
const pendingPrintJobs = new Map();
const pendingWebHandoffs = new Map();

const USB_BRIDGE_PORT = 47219;
const USB_BRIDGE_ORIGIN_RE =
  /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$|^https:\/\/(www\.)?(123pdfworld\.com|123world\.com|docflowpdf\.online)$|^https:\/\/[a-z0-9.-]+\.(run\.app|web\.app|firebaseapp\.com)$/i;

function pruneExpiredWebHandoffs() {
  const now = Date.now();
  for (const [k, v] of pendingWebHandoffs.entries()) {
    if (!v || v.expiresAt <= now) {
      pendingWebHandoffs.delete(k);
    }
  }
  while (pendingWebHandoffs.size > 10) {
    const oldestKey = pendingWebHandoffs.keys().next().value;
    if (!oldestKey) break;
    pendingWebHandoffs.delete(oldestKey);
  }
}

function handleWebHandoffHttpRequest(req, res, reqUrl) {
  if (!reqUrl.pathname.startsWith('/handoff/')) return false;
  pruneExpiredWebHandoffs();

  const origin = String(req.headers.origin || '');
  const allowOrigin =
    origin && USB_BRIDGE_ORIGIN_RE.test(origin) ? origin : 'https://123pdfworld.com';
  const reqHdrs = String(req.headers['access-control-request-headers'] || '');
  const corsHeaders = {
    'Access-Control-Allow-Origin': allowOrigin,
    Vary: 'Origin',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers':
      reqHdrs || 'Content-Type, Access-Control-Request-Private-Network',
    'Access-Control-Allow-Private-Network': 'true',
    'Access-Control-Expose-Headers': 'X-DocFlow-Title',
    'Cache-Control': 'no-store',
  };

  if (req.method === 'OPTIONS') {
    res.writeHead(204, corsHeaders);
    res.end();
    return true;
  }

  if (req.method !== 'GET') {
    res.writeHead(405, { ...corsHeaders, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return true;
  }

  const token = reqUrl.pathname.slice('/handoff/'.length).trim();
  if (!/^[a-f0-9]{48}$/.test(token)) {
    res.writeHead(404, { ...corsHeaders, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return true;
  }

  const entry = pendingWebHandoffs.get(token);
  if (!entry || entry.expiresAt <= Date.now()) {
    pendingWebHandoffs.delete(token);
    res.writeHead(404, { ...corsHeaders, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Handoff expired or not found');
    return true;
  }

  // Keep briefly (30s) to tolerate React StrictMode / browser retry, then auto-expire
  entry.expiresAt = Math.min(entry.expiresAt, Date.now() + 30_000);
  res.writeHead(200, {
    ...corsHeaders,
    'Content-Type': 'application/pdf',
    'Content-Length': entry.bytes.byteLength,
    'X-DocFlow-Title': encodeURIComponent(entry.title || 'Document'),
  });
  res.end(entry.bytes);
  return true;
}

/**
 * Exposes 123PDFWORLD's native USB DSC Token engine on loopback 127.0.0.1:47219 so
 * https://123pdfworld.com/?mode=reader in Chrome/Edge automatically detects
 * connected USB DSC tokens while the Desktop Reader is open.
 */
function startUsbBridgeLoopbackServer() {
  if (usbBridgeServer) return;
  // In strict Air-Gap mode (e.g. BOSS Linux on NICNET), skip exposing browser-facing loopback CORS bridge;
  // Electron's native in-process IPC (usbTokens / scanners) already handles USB DSC & SANE scanners directly.
  if (RUNTIME_POLICY.disableUsbBridgeCors) return;
  const server = http.createServer(async (req, res) => {
    const origin = String(req.headers.origin || '');
    const allowOrigin =
      origin && USB_BRIDGE_ORIGIN_RE.test(origin) ? origin : 'https://123pdfworld.com';
    const reqHdrs = String(req.headers['access-control-request-headers'] || '');
    const corsHeaders = {
      'Access-Control-Allow-Origin': allowOrigin,
      Vary: 'Origin',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers':
        reqHdrs || 'Content-Type, Access-Control-Request-Private-Network',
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
      if (handleWebHandoffHttpRequest(req, res, reqUrl)) {
        return;
      }
      if (req.method === 'GET' && (reqUrl.pathname === '/' || reqUrl.pathname === '/scanner')) {
        const html = Buffer.from(
          `<!doctype html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>123PDFWORLD Local Hardware Scanner Bridge</title><style>*{box-sizing:border-box}body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:#f8fafc;color:#0f172a}.wrap{max-width:760px;margin:28px auto;padding:0 16px}.card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:20px;margin-bottom:16px}h1{margin:0 0 4px;font-size:20px}p{margin:0;font-size:13px;color:#475569}.row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin-top:14px}label{display:block;font-size:12px;font-weight:600;color:#334155;margin-bottom:4px}input,select{width:100%;padding:9px 11px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px}button{cursor:pointer;border:1px solid transparent;border-radius:10px;padding:9px 14px;font-size:13px;font-weight:600}.bp{background:#2563eb;color:#fff}.bd{background:#0f172a;color:#fff}.bg{background:#fff;color:#334155;border-color:#cbd5e1}.dl{border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;margin-top:12px}.dv{padding:11px 14px;border-top:1px solid #f1f5f9;cursor:pointer}.dv:first-child{border-top:none}.dv.a{background:#eff6ff}.msg{padding:11px 14px;border-radius:10px;font-size:13px;margin-bottom:14px;display:none}.msg.ok{display:block;background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46}.msg.err{display:block;background:#fff1f2;border:1px solid #fecdd3;color:#9f1239}.th{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin-top:14px}.ti{border:1px solid #e2e8f0;border-radius:10px;padding:8px;text-align:center}.ti img{max-width:100%;max-height:190px;display:block;margin:0 auto 8px}</style></head><body><div class="wrap"><div class="card"><div class="row" style="justify-content:space-between"><div><h1>123PDFWORLD Local Hardware Scanner</h1><p>Direct local bridge via 123PDFWORLD Desktop Reader.</p></div><button class="bg" id="rf" type="button">Refresh Devices</button></div></div><div id="mb" class="msg"></div><div class="card"><label>Connected Scanners</label><div id="dl" class="dl"></div><form id="wf" class="row" style="margin-top:14px"><input id="ip" placeholder="Wi-Fi / LAN Printer IP (e.g. 192.168.1.50)" style="flex:1;min-width:220px"/><button class="bd" type="submit">Connect Wi-Fi Printer</button></form></div><div class="card"><div class="grid"><div><label>Source</label><select id="src"><option value="flatbed">Flatbed</option><option value="adf">Feeder (ADF)</option><option value="duplex">Duplex</option></select></div><div><label>DPI</label><select id="dpi"><option value="150">150</option><option value="200" selected>200</option><option value="300">300</option><option value="600">600</option></select></div><div><label>Color</label><select id="cm"><option value="color">Color</option><option value="grayscale">Grayscale</option><option value="bw">B&amp;W</option></select></div><div><label>Paper</label><select id="ps"><option value="A4">A4</option><option value="Letter">Letter</option><option value="Legal">Legal</option></select></div></div><div class="row" style="margin-top:16px"><button class="bp" id="sc" type="button" style="flex:1">Scan Page Now</button></div><div id="th" class="th"></div></div></div><script>(function(){var RE=/^https?:\\/\\/(127\\.0\\.0\\.1|localhost)(:\\d+)?$|^https:\\/\\/(www\\.)?(123pdfworld\\.com|docflowpdf\\.online)$|^https:\\/\\/[a-z0-9.-]+\\.(run\\.app|web\\.app|firebaseapp\\.com)$/i;var q=new URLSearchParams(location.search);var ro=RE.test(q.get("returnOrigin")||"")?(q.get("returnOrigin")||""):"";var devs=[],sel="";var mb=document.getElementById("mb"),dl=document.getElementById("dl"),sc=document.getElementById("sc"),th=document.getElementById("th");if(q.get("address"))document.getElementById("ip").value=q.get("address");function msg(t,e){mb.textContent=t;mb.className="msg "+(e?"err":"ok")}function draw(){if(!devs.length){dl.innerHTML='<div class="dv">No USB scanners found. Enter your Wi-Fi IP below.</div>';sc.disabled=true;return}if(!sel||!devs.some(function(d){return d.id===sel}))sel=devs[0].id;sc.disabled=false;dl.innerHTML="";devs.forEach(function(d){var e=document.createElement("div");e.className="dv"+(d.id===sel?" a":"");e.textContent=(d.name||d.id)+" ("+(d.connection||"usb").toUpperCase()+")";e.onclick=function(){sel=d.id;draw()};dl.appendChild(e)})}async function rf(){var r=await fetch("/scanners");var j=await r.json();devs=Array.isArray(j.scanners)?j.scanners:[];var pid=q.get("deviceId")||"";if(pid&&pid.indexOf("escl::")===0&&!devs.some(function(x){return x.id===pid}))devs.unshift({id:pid,name:q.get("scannerName")||pid.slice(6),connection:"wifi",backend:"escl"});if(pid&&devs.some(function(x){return x.id===pid}))sel=pid;draw()}document.getElementById("rf").onclick=rf;document.getElementById("wf").onsubmit=async function(ev){ev.preventDefault();var a=document.getElementById("ip").value.trim();if(!a)return;msg("Connecting...",false);var r=await fetch("/scanners/probe",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({address:a})});var j=await r.json();if(j.ok&&j.scanner){devs.unshift(j.scanner);sel=j.scanner.id;draw();msg("Connected to "+j.scanner.name,false)}else msg(j.error||"Probe failed",true)};sc.onclick=async function(){var d=devs.find(function(x){return x.id===sel});if(!d)return;sc.disabled=true;msg("Scanning...",false);try{var r=await fetch("/scanners/scan",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({deviceId:d.id,dpi:Number(document.getElementById("dpi").value),colorMode:document.getElementById("cm").value,source:document.getElementById("src").value,paperSize:document.getElementById("ps").value})});var j=await r.json();if(!j.ok||!j.pages||!j.pages.length){msg(j.error||"No pages returned",true);return}th.innerHTML="";j.pages.forEach(function(p,i){var b=document.createElement("div");b.className="ti";var im=document.createElement("img");im.src=p.imageDataUrl;var a=document.createElement("a");a.href=p.imageDataUrl;a.download="scan-"+(i+1)+".jpg";a.textContent="Download JPG";b.appendChild(im);b.appendChild(a);th.appendChild(b)});if(window.opener&&ro){window.opener.postMessage({type:"DOCFLOW_BRIDGE_SCANNED_PAGES",pages:j.pages,scannerName:d.name},ro);msg("Sent "+j.pages.length+" page(s) to 123PDFWORLD!",false)}else msg("Scanned "+j.pages.length+" page(s)!",false)}catch(e){msg("Scan failed: "+e.message,true)}finally{sc.disabled=false}};rf()})();</script></body></html>`,
          'utf8',
        );
        res.writeHead(200, {
          ...corsHeaders,
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Length': html.byteLength,
        });
        res.end(html);
        return;
      }

      if (req.method === 'GET' && reqUrl.pathname === '/status') {
        writeJson(200, {
          ok: true,
          service: 'docflow-usb-bridge',
          version: app.getVersion(),
          platform: process.platform === 'win32' ? 'windows' : process.platform,
          capabilities: ['usb-tokens', 'scanners', 'escl', 'local-ui'],
        });
        return;
      }

      if (req.method === 'GET' && reqUrl.pathname === '/scanners') {
        const snap = await listPhysicalScanners();
        writeJson(200, snap);
        return;
      }

      if (req.method === 'POST' && reqUrl.pathname === '/scanners/probe') {
        const chunks = [];
        let total = 0;
        for await (const chunk of req) {
          total += chunk.length;
          if (total > 64 * 1024) {
            writeJson(413, { ok: false, error: 'Payload too large.' });
            return;
          }
          chunks.push(chunk);
        }
        const payload = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
        const result = await probeEsclScanner(String(payload.address || ''));
        writeJson(result.ok ? 200 : 400, result);
        return;
      }

      if (req.method === 'POST' && reqUrl.pathname === '/scanners/scan') {
        const chunks = [];
        let total = 0;
        for await (const chunk of req) {
          total += chunk.length;
          if (total > 128 * 1024) {
            writeJson(413, { ok: false, error: 'Payload too large.' });
            return;
          }
          chunks.push(chunk);
        }
        const payload = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
        const result = await scanFromPhysicalDevice(payload);
        writeJson(200, result);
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

      if (req.method === 'POST' && reqUrl.pathname === '/sign-cms') {
        const chunks = [];
        let total = 0;
        for await (const chunk of req) {
          total += chunk.length;
          if (total > 128 * 1024 * 1024) {
            writeJson(413, { ok: false, error: 'PDF payload too large.' });
            return;
          }
          chunks.push(chunk);
        }
        const payload = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
        const rawBytes = Buffer.from(String(payload.dataB64 || ''), 'base64');
        const cmsDerB64 = await signCmsDetachedWithUsbToken({
          thumbprint: String(payload.thumbprint || ''),
          dataBytes: rawBytes,
          pin: String(payload.pin || ''),
        });
        writeJson(200, { ok: true, cmsDerB64 });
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
    const voiceMap = {
      en: 'en', hi: 'hi', te: 'te', ta: 'ta', kn: 'kn', ml: 'ml', bn: 'bn',
      mr: 'mr', gu: 'gu', pa: 'pa', or: 'or', as: 'as', ur: 'ur', ne: 'ne',
      sd: 'sd', kok: 'kok', bpy: 'bpy', sa: 'hi', mai: 'hi', doi: 'hi',
      brx: 'hi', ks: 'ur', mni: 'bpy', sat: 'hi', si: 'si',
      ar: 'ar', zh: 'cmn', ja: 'ja', ko: 'ko', es: 'es', fr: 'fr-fr',
      de: 'de', pt: 'pt-br', ru: 'ru', it: 'it', nl: 'nl', tr: 'tr',
      pl: 'pl', vi: 'vi', th: 'th', id: 'id', ms: 'ms', fa: 'fa',
      he: 'he', el: 'el', uk: 'uk', cs: 'cs', ro: 'ro', hu: 'hu',
      sv: 'sv', nb: 'nb', da: 'da', fi: 'fi', bg: 'bg', hr: 'hr',
      sr: 'sr', sk: 'sk', sl: 'sl', lt: 'lt', lv: 'lv', et: 'et',
      sw: 'sw', am: 'am', my: 'my', ca: 'ca', af: 'af',
    };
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
          error: 'Install espeak-ng (sudo apt install espeak-ng) for native Linux speech; bundled offline voice will be used automatically.',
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
        if (handleWebHandoffHttpRequest(req, res, reqUrl)) {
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
        localServerPort = boundPort;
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
        ...(RUNTIME_POLICY.disableWebHandoff
          ? []
          : [
              { type: 'separator' },
              {
                label: 'Open/Edit in 123pdfworld.com',
                click: () => sendMenuAction('open-web-editor'),
              },
            ]),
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
        ...(!RUNTIME_POLICY.disableUpdates
          ? [
              {
                label: 'Check for Updates...',
                click: () => void checkForDesktopUpdates(true),
              },
              { type: 'separator' },
            ]
          : []),
        ...(!RUNTIME_POLICY.disableExternalLinks
          ? [
              {
                label: 'Visit 123pdfworld.com',
                click: () => void shell.openExternal(ONLINE_STUDIO_URL),
              },
            ]
          : []),
        {
          label: RUNTIME_POLICY.airGapMode
            ? 'About 123PDFWORLD Reader (Air-Gap Offline)'
            : 'About 123PDFWORLD Reader',
          click: () => {
            if (!mainWindow || mainWindow.isDestroyed()) return;
            const modeLine = RUNTIME_POLICY.airGapMode
              ? 'Security Mode: Strict Air-Gap (Zero outbound network traffic)'
              : 'Security Mode: Standard Local Offline Reader';
            const ramLine = RUNTIME_POLICY.lowRamMode
              ? `Memory Profile: Low-RAM Optimized (${RUNTIME_POLICY.totalRamMb} MB system RAM)`
              : `Memory Profile: Standard (${RUNTIME_POLICY.totalRamMb} MB system RAM)`;
            void dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'About 123PDFWORLD Reader',
              message: `123PDFWORLD Offline PDF Reader v${app.getVersion()}`,
              detail: `${modeLine}\n${ramLine}\nLicense: MIT (Open-Source Standalone Reader)\nPolicy Source: ${RUNTIME_POLICY.policySource}`,
            });
          },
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
  if (RUNTIME_POLICY.airGapMode || RUNTIME_POLICY.disableUpdates) {
    if (isManual && mainWindow && !mainWindow.isDestroyed()) {
      void dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'Offline / Air-Gap Policy Active',
        message: `123PDFWORLD Reader v${app.getVersion()}`,
        detail:
          'Online update checks are disabled by local Air-Gap / IT policy. Install upgrades via your local APT / dpkg repository.',
      });
    }
    return;
  }

  if (process.windowsStore) {
    if (isManual && mainWindow && !mainWindow.isDestroyed()) {
      void dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'Microsoft Store Managed Updates',
        message: `123PDFWORLD Reader v${app.getVersion()}`,
        detail: 'Updates are managed and delivered automatically through the Microsoft Store.',
      });
    }
    return;
  }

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

  // Route external links to the system default browser unless blocked by Air-Gap policy
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (RUNTIME_POLICY.airGapMode || RUNTIME_POLICY.disableExternalLinks) {
      return { action: 'deny' };
    }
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
    if (RUNTIME_POLICY.airGapMode || RUNTIME_POLICY.disableExternalLinks) {
      event.preventDefault();
      return;
    }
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

  ipcMain.handle('docflow:getPolicy', async () => RUNTIME_POLICY);

  ipcMain.handle('docflow:openExternal', async (_event, url) => {
    if (RUNTIME_POLICY.airGapMode || RUNTIME_POLICY.disableExternalLinks) {
      return false;
    }
    if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
      await shell.openExternal(url);
      return true;
    }
    return false;
  });

  ipcMain.handle('docflow:handoffPdfToWeb', async (_event, args) => {
    if (RUNTIME_POLICY.airGapMode || RUNTIME_POLICY.disableWebHandoff) {
      return {
        ok: false,
        error: 'External web handoff is disabled under Air-Gap / Offline IT policy.',
      };
    }
    try {
      const rawBytes = args?.bytes instanceof Uint8Array ? args.bytes : new Uint8Array(args?.bytes || []);
      if (!rawBytes.byteLength) {
        return { ok: false, error: 'No PDF data available to upload.' };
      }
      if (rawBytes.byteLength > 100 * 1024 * 1024) {
        return { ok: false, error: 'PDF exceeds the 100 MB direct web handoff limit.' };
      }
      const cleanTitle =
        typeof args?.title === 'string' && args.title.trim()
          ? args.title.trim().replace(/\.pdf$/i, '').slice(0, 180)
          : 'Document';

      pruneExpiredWebHandoffs();
      const token = crypto.randomBytes(24).toString('hex');
      pendingWebHandoffs.set(token, {
        bytes: Buffer.from(rawBytes),
        title: cleanTitle,
        expiresAt: Date.now() + 10 * 60 * 1000,
      });

      const port = localServerPort || USB_BRIDGE_PORT;
      const targetUrl = `${ONLINE_STUDIO_URL}?localHandoff=${encodeURIComponent(token)}&handoffPort=${encodeURIComponent(String(port))}&name=${encodeURIComponent(cleanTitle)}`;
      await shell.openExternal(targetUrl);
      return { ok: true, url: targetUrl };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to hand off PDF to 123pdfworld.com.',
      };
    }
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
    try {
      const signatureB64 = await signAttrsWithUsbToken(payload);
      return { ok: true, signatureB64 };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'USB token signing failed.',
      };
    }
  });

  ipcMain.handle('docflow:usbSignCms', async (_event, payload) => {
    try {
      const rawBytes = payload?.dataBytes ? Buffer.from(payload.dataBytes) : Buffer.alloc(0);
      const cmsDerB64 = await signCmsDetachedWithUsbToken({
        thumbprint: String(payload?.thumbprint || ''),
        dataBytes: rawBytes,
        pin: String(payload?.pin || ''),
      });
      return { ok: true, cmsDerB64 };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'USB token PKCS#7 signing failed.',
      };
    }
  });

  ipcMain.handle('docflow:sharePdf', async (_event, payload) => {
    try {
      const fileName = String(payload?.fileName || 'Document.pdf');
      const rawBytes = payload?.bytes ? Buffer.from(payload.bytes) : Buffer.alloc(0);
      if (!rawBytes.length) {
        return { shared: false, fallback: true, error: 'Empty PDF document.' };
      }
      return await sharePdfNative(fileName, rawBytes);
    } catch (err) {
      return {
        shared: false,
        fallback: true,
        error: err instanceof Error ? err.message : 'Unable to share PDF.',
      };
    }
  });

  ipcMain.handle('docflow:shareText', async (_event, payload) => {
    try {
      const title = String(payload?.title || '123PDFWORLD PDF Reader');
      const text = String(payload?.text || '');
      const url = String(payload?.url || 'https://123pdfworld.com');
      return await shareTextNative(title, text, url);
    } catch (err) {
      return {
        shared: false,
        fallback: true,
        error: err instanceof Error ? err.message : 'Unable to share app.',
      };
    }
  });

  ipcMain.handle('docflow:revealInFolder', async (_event, payload) => {
    try {
      let targetPath = typeof payload?.filePath === 'string' ? payload.filePath : '';
      if (!targetPath && payload?.bytes) {
        targetPath = stagePdfForSharing(String(payload?.fileName || 'Document.pdf'), payload.bytes);
      }
      if (targetPath && fs.existsSync(targetPath)) {
        shell.showItemInFolder(targetPath);
        return { ok: true, filePath: targetPath };
      }
      return { ok: false, error: 'File not found on disk.' };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Unable to open folder.' };
    }
  });

  ipcMain.handle('docflow:sendBluetooth', async (_event, payload) => {
    try {
      let targetPath = typeof payload?.filePath === 'string' ? payload.filePath : '';
      if (!targetPath && payload?.bytes) {
        targetPath = stagePdfForSharing(String(payload?.fileName || 'Document.pdf'), payload.bytes);
      }
      const launched = launchWindowsBluetoothWizard(targetPath);
      return { ok: launched, filePath: targetPath };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Unable to launch Bluetooth transfer.' };
    }
  });

  ipcMain.handle('docflow:speakText', async (_event, payload) => {
    return speakNativeText(payload || {});
  });

  ipcMain.handle('docflow:stopSpeak', async () => {
    stopNativeSpeech();
  });

  ipcMain.handle('docflow:scannerList', async () => {
    return listPhysicalScanners();
  });

  ipcMain.handle('docflow:scannerProbe', async (_event, payload) => {
    return probeEsclScanner(String(payload?.address || ''));
  });

  ipcMain.handle('docflow:scannerScan', async (_event, payload) => {
    return scanFromPhysicalDevice(payload || {});
  });
}

function installAirGapNetworkFirewall() {
  if (!RUNTIME_POLICY.airGapMode) return;
  const defaultSess = session.defaultSession;
  if (!defaultSess || !defaultSess.webRequest) return;
  defaultSess.webRequest.onBeforeRequest((details, callback) => {
    const allowed = isAllowedAirGapUrl(details.url, localServerOrigin);
    callback({ cancel: !allowed });
  });
}

app.setName('123PDFWORLD Reader');

app.whenReady().then(async () => {
  await startLocalReaderServer();
  installAirGapNetworkFirewall();
  startUsbBridgeLoopbackServer();
  registerIpcHandlers();
  buildNativeMenu();
  createMainWindow();

  // Silently check for pushed Windows/Linux updates 6 seconds after launch
  // Completely skipped under Air-Gap / IT offline policies (zero outbound network calls)
  if (!RUNTIME_POLICY.airGapMode && !RUNTIME_POLICY.disableUpdates) {
    setTimeout(() => {
      void checkForDesktopUpdates(false);
    }, 6000);
  }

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
