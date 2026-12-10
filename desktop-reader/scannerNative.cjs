'use strict';

/**
 * Native Physical Scanner & Multi-Function Printer (MFP) Engine
 * Supports USB, Network (LAN), and Wi-Fi scanners across Windows & Linux:
 *
 * 1. Windows: WIA (Windows Image Acquisition COM API via PowerShell) — supports
 *    all installed USB, Wi-Fi, WSD, and Ethernet scanners/MFPs (Flatbed & ADF).
 * 2. Linux: SANE (`scanimage`) + Avahi mDNS (`_uscan._tcp` / `_uscans._tcp`) —
 *    supports USB SANE backends and network/Wi-Fi AirScan/Mopria/HPLIP/Brother/Canon/Epson MFPs.
 * 3. Direct eSCL (AirScan / Mopria Scan over HTTP/HTTPS): Zero-driver scanning
 *    for modern Wi-Fi & Ethernet MFPs by IP or `.local` hostname (single & multi-page ADF).
 */

const { execFile } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const https = require('https');
const net = require('net');
const os = require('os');
const path = require('path');

const MAX_SCAN_IMAGE_BYTES = 35 * 1024 * 1024; // 35 MB per page cap
const MAX_ADF_PAGES = 50;

function runExecFile(cmd, args, options = {}) {
  return new Promise((resolve, reject) => {
    execFile(
      cmd,
      args,
      {
        windowsHide: true,
        maxBuffer: 25 * 1024 * 1024,
        timeout: options.timeout || 90000,
        ...options,
      },
      (err, stdout, stderr) => {
        if (err) {
          const message = (stderr || err.message || 'Scanner command failed').toString().trim();
          reject(new Error(message));
          return;
        }
        resolve({
          stdout: (stdout || '').toString(),
          stderr: (stderr || '').toString(),
        });
      },
    );
  });
}

function classifyConnectionType(text) {
  const lower = String(text || '').toLowerCase();
  if (/wifi|wi-fi|wireless|airscan|escl|mopria|bonjour|mdns/.test(lower)) return 'wifi';
  if (/wsd|network|net:|lan|tcp|http|https|192\.168\.|10\.|172\.|dnssd|ipp/.test(lower)) return 'network';
  return 'usb';
}

function isAllowedLocalScannerHost(hostname) {
  const host = String(hostname || '').trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return false;
  if (host === 'localhost' || host === '127.0.0.1' || host === '::1') return true;
  if (host.endsWith('.local') || host.endsWith('.lan') || host.endsWith('.home') || host.endsWith('.localdomain')) {
    return /^[a-z0-9.-]+$/.test(host);
  }
  // Allow single-label local LAN hostnames (e.g. "HP-LaserJet-MFP" or "EPSON-ECOTANK")
  if (/^[a-z0-9][a-z0-9-]{0,62}$/.test(host)) {
    return true;
  }
  if (net.isIPv4(host)) {
    const parts = host.split('.').map(Number);
    if (parts.length !== 4) return false;
    const [a, b] = parts;
    // Block cloud metadata 169.254.169.254 specifically
    if (a === 169 && b === 254) return false;
    // Standard RFC1918 private LAN subnets
    if (a === 10) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    return false;
  }
  return false;
}

function normalizeEsclBaseUrl(rawInput) {
  let raw = String(rawInput || '').trim();
  if (!raw) throw new Error('Enter a scanner IP address or hostname (e.g. 192.168.1.50).');
  if (raw.startsWith('escl::')) raw = raw.slice(6);
  if (!/^https?:\/\//i.test(raw)) {
    raw = `http://${raw}`;
  }
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error('Invalid scanner address. Use an IP like 192.168.1.50 or hostname like printer.local.');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Scanner URL must use HTTP or HTTPS.');
  }
  if (!isAllowedLocalScannerHost(parsed.hostname)) {
    throw new Error('For security, network scanning only connects to local LAN/Wi-Fi addresses (192.168.x.x, 10.x.x.x, 172.16-31.x.x, or .local hostnames).');
  }
  const basePath = parsed.pathname.replace(/\/+$/, '');
  const hasEscl = /\/eSCL$/i.test(basePath);
  const cleanPath = hasEscl ? basePath : `${basePath}/eSCL`;
  return `${parsed.protocol}//${parsed.host}${cleanPath}`;
}

function httpRequestBuffer(urlStr, opts = {}) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(urlStr);
    const isHttps = parsed.protocol === 'https:';
    const lib = isHttps ? https : http;
    const reqOpts = {
      method: opts.method || 'GET',
      hostname: parsed.hostname,
      port: parsed.port || (isHttps ? 443 : 80),
      path: `${parsed.pathname}${parsed.search}`,
      headers: opts.headers || {},
      timeout: opts.timeout || 25000,
      // Many Wi-Fi printers use self-signed local LAN TLS certificates for port 443 eSCL
      rejectUnauthorized: false,
    };

    const req = lib.request(reqOpts, (res) => {
      const chunks = [];
      let total = 0;
      res.on('data', (chunk) => {
        total += chunk.length;
        if (total > MAX_SCAN_IMAGE_BYTES) {
          req.destroy(new Error('Scanned page exceeded maximum allowed size.'));
          return;
        }
        chunks.push(chunk);
      });
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode || 0,
          headers: res.headers || {},
          body: Buffer.concat(chunks),
        });
      });
    });

    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy(new Error('Scanner connection timed out. Verify the printer is powered on and on the same Wi-Fi/LAN.'));
    });

    if (opts.body) {
      req.write(opts.body);
    }
    req.end();
  });
}

function parseXmlTag(xml, tagName) {
  const re = new RegExp(`<(?:[a-z0-9_-]+:)?${tagName}[^>]*>([^<]+)</(?:[a-z0-9_-]+:)?${tagName}>`, 'i');
  const m = String(xml || '').match(re);
  return m ? m[1].trim() : '';
}

function parseEsclCapabilities(xml, baseUrl) {
  const makeAndModel = parseXmlTag(xml, 'MakeAndModel') || 'Network / Wi-Fi Scanner';
  const serialNumber = parseXmlTag(xml, 'SerialNumber') || '';
  const hasPlaten = /<(?:[a-z0-9_-]+:)?Platen\b/i.test(xml);
  const hasAdf = /<(?:[a-z0-9_-]+:)?Adf\b/i.test(xml);
  const hasDuplex = /<(?:[a-z0-9_-]+:)?AdfDuplexInputCaps\b/i.test(xml);
  const dpiMatches = Array.from(
    String(xml || '').matchAll(/<(?:[a-z0-9_-]+:)?XResolution[^>]*>(\d+)</gi),
  )
    .map((m) => Number(m[1]))
    .filter((n) => Number.isFinite(n) && n >= 75 && n <= 1200);
  const resolutions = Array.from(new Set(dpiMatches)).sort((a, b) => a - b);

  return {
    id: `escl::${baseUrl}`,
    name: makeAndModel,
    manufacturer: makeAndModel.split(/\s+/)[0] || 'Network MFP',
    connection: 'wifi',
    backend: 'escl',
    endpointUrl: baseUrl,
    serialNumber,
    supportsFlatbed: hasPlaten || !hasAdf,
    supportsAdf: hasAdf,
    supportsDuplex: hasDuplex,
    resolutions: resolutions.length > 0 ? resolutions : [150, 200, 300],
  };
}

function testTcpPortOpen(host, port, timeoutMs = 1500) {
  return new Promise((resolve) => {
    const sock = new net.Socket();
    let settled = false;
    const finish = (open) => {
      if (settled) return;
      settled = true;
      try {
        sock.destroy();
      } catch {
        // ignore
      }
      resolve(open);
    };
    sock.setTimeout(timeoutMs);
    sock.once('connect', () => finish(true));
    sock.once('timeout', () => finish(false));
    sock.once('error', () => finish(false));
    try {
      sock.connect(port, host);
    } catch {
      finish(false);
    }
  });
}

/**
 * Probes a Wi-Fi / LAN MFP over eSCL (AirScan / Mopria Scan).
 * Performs a fast parallel TCP port scan across 80, 443, 8080, 9095, 4433 and follows HTTP->HTTPS redirects.
 */
async function probeEsclScanner(rawAddress) {
  const trimmed = String(rawAddress || '').trim();
  const candidates = [];
  let probeHost = '';
  let anyPortOpen = false;

  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('escl::')) {
    const u0 = normalizeEsclBaseUrl(trimmed);
    candidates.push(u0);
    probeHost = new URL(u0).hostname;
  } else if (trimmed.includes(':')) {
    const u1 = normalizeEsclBaseUrl(`http://${trimmed}`);
    candidates.push(u1);
    candidates.push(normalizeEsclBaseUrl(`https://${trimmed}`));
    probeHost = new URL(u1).hostname;
  } else {
    const uCheck = new URL(normalizeEsclBaseUrl(`http://${trimmed}`));
    probeHost = uCheck.hostname;
    const portsToCheck = [80, 443, 8080, 9095, 4433];
    const results = await Promise.all(
      portsToCheck.map(async (p) => ({ port: p, open: await testTcpPortOpen(probeHost, p, 1800) })),
    );
    const openPorts = results.filter((r) => r.open).map((r) => r.port);
    if (openPorts.length === 0) {
      return {
        ok: false,
        error: `No response from ${probeHost} (ports 80, 443, 8080, 9095 timed out). Check that the printer IP is correct, the printer is awake, your PC and printer are on the same Wi-Fi/LAN, and VPN is off.`,
      };
    }
    anyPortOpen = true;
    if (openPorts.includes(80)) candidates.push(normalizeEsclBaseUrl(`http://${trimmed}`));
    if (openPorts.includes(443)) candidates.push(normalizeEsclBaseUrl(`https://${trimmed}`));
    if (openPorts.includes(8080)) {
      candidates.push(normalizeEsclBaseUrl(`http://${trimmed}:8080`));
      candidates.push(normalizeEsclBaseUrl(`https://${trimmed}:8080`));
    }
    if (openPorts.includes(9095)) candidates.push(normalizeEsclBaseUrl(`http://${trimmed}:9095`));
    if (openPorts.includes(4433)) candidates.push(normalizeEsclBaseUrl(`https://${trimmed}:4433`));
  }

  let lastError = 'Could not reach scanner eSCL endpoint.';
  for (const baseUrl of candidates) {
    try {
      let targetUrl = `${baseUrl}/ScannerCapabilities`;
      let effectiveBase = baseUrl;
      let resp = await httpRequestBuffer(targetUrl, {
        method: 'GET',
        timeout: 5500,
        headers: { Accept: 'text/xml, application/xml, */*', Connection: 'close' },
      });
      if (resp.statusCode >= 300 && resp.statusCode < 400 && resp.headers.location) {
        targetUrl = new URL(String(resp.headers.location), targetUrl).toString();
        effectiveBase = targetUrl.replace(/\/ScannerCapabilities.*$/i, '').replace(/\/+$/, '');
        resp = await httpRequestBuffer(targetUrl, {
          method: 'GET',
          timeout: 5500,
          headers: { Accept: 'text/xml, application/xml, */*', Connection: 'close' },
        });
      }
      if (resp.statusCode >= 200 && resp.statusCode < 300) {
        const xml = resp.body.toString('utf8');
        if (/ScannerCapabilities/i.test(xml)) {
          return { ok: true, scanner: parseEsclCapabilities(xml, effectiveBase) };
        }
      }
      lastError = `Scanner responded with HTTP ${resp.statusCode} at ${effectiveBase}`;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }
  if (anyPortOpen) {
    return {
      ok: false,
      error: `Printer at ${probeHost} is online, but AirScan/eSCL scanning did not respond (${lastError}). Enable WebScan / eSCL / AirScan in your printer web settings (http://${probeHost}) or install its OS scanner driver.`,
    };
  }
  return { ok: false, error: lastError };
}

function getPaperDimensions300ths(paperSize) {
  switch (String(paperSize || 'A4').toUpperCase()) {
    case 'LETTER':
      return { width: 2550, height: 3300 }; // 8.5 x 11 in @ 300/in
    case 'LEGAL':
      return { width: 2550, height: 4200 }; // 8.5 x 14 in @ 300/in
    case 'A4':
    default:
      return { width: 2480, height: 3508 }; // 210 x 297 mm @ 300/in
  }
}

async function scanViaEscl(deviceId, options = {}) {
  let baseUrl = normalizeEsclBaseUrl(deviceId);
  const dpi = [150, 200, 300, 600].includes(Number(options.dpi)) ? Number(options.dpi) : 200;
  const sourceRaw = String(options.source || 'flatbed').toLowerCase();
  const isFeeder = sourceRaw === 'adf' || sourceRaw === 'duplex';
  const isDuplex = sourceRaw === 'duplex';
  const inputSource = isFeeder ? 'Feeder' : 'Platen';

  const colorRaw = String(options.colorMode || 'color').toLowerCase();
  const colorMode =
    colorRaw === 'bw' ? 'BlackAndWhite1' : colorRaw === 'grayscale' ? 'Grayscale8' : 'RGB24';
  const dims = getPaperDimensions300ths(options.paperSize);

  const scanSettingsXml = `<?xml version="1.0" encoding="UTF-8"?>
<scan:ScanSettings xmlns:scan="http://schemas.hp.com/imaging/escl/2011/05/03" xmlns:pwg="http://www.pwg.org/schemas/2010/12/sm">
  <pwg:Version>2.6</pwg:Version>
  <pwg:ScanRegions>
    <pwg:ScanRegion>
      <pwg:Height>${dims.height}</pwg:Height>
      <pwg:ContentRegionUnits>escl:ThreeHundredthsOfInches</pwg:ContentRegionUnits>
      <pwg:Width>${dims.width}</pwg:Width>
      <pwg:XOffset>0</pwg:XOffset>
      <pwg:YOffset>0</pwg:YOffset>
    </pwg:ScanRegion>
  </pwg:ScanRegions>
  <pwg:InputSource>${inputSource}</pwg:InputSource>
  ${isFeeder ? `<scan:Duplex>${isDuplex ? 'true' : 'false'}</scan:Duplex>` : ''}
  <scan:ColorMode>${colorMode}</scan:ColorMode>
  <pwg:DocumentFormat>image/jpeg</pwg:DocumentFormat>
  <scan:XResolution>${dpi}</scan:XResolution>
  <scan:YResolution>${dpi}</scan:YResolution>
</scan:ScanSettings>`;

  const fallbackXml = `<?xml version="1.0" encoding="UTF-8"?>
<scan:ScanSettings xmlns:scan="http://schemas.hp.com/imaging/escl/2011/05/03" xmlns:pwg="http://www.pwg.org/schemas/2010/12/sm">
  <pwg:Version>2.0</pwg:Version>
  <pwg:InputSource>${inputSource}</pwg:InputSource>
  <scan:ColorMode>${colorMode}</scan:ColorMode>
  <pwg:DocumentFormat>image/jpeg</pwg:DocumentFormat>
  <scan:XResolution>${dpi}</scan:XResolution>
  <scan:YResolution>${dpi}</scan:YResolution>
</scan:ScanSettings>`;

  const postJob = (url, xml) =>
    httpRequestBuffer(`${url}/ScanJobs`, {
      method: 'POST',
      timeout: 45000,
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        'Content-Length': Buffer.byteLength(xml, 'utf8'),
        Connection: 'close',
      },
      body: xml,
    });

  let createResp = await postJob(baseUrl, scanSettingsXml);
  if (createResp.statusCode >= 300 && createResp.statusCode < 400 && createResp.headers.location) {
    baseUrl = new URL(String(createResp.headers.location), `${baseUrl}/`)
      .toString()
      .replace(/\/ScanJobs\/?$/i, '')
      .replace(/\/+$/, '');
    createResp = await postJob(baseUrl, scanSettingsXml);
  }
  if (createResp.statusCode >= 400 && createResp.statusCode < 600) {
    createResp = await postJob(baseUrl, fallbackXml);
  }

  if (createResp.statusCode < 200 || createResp.statusCode >= 300) {
    throw new Error(
      `Scanner rejected scan job (HTTP ${createResp.statusCode}). Check that paper is loaded and the scanner is idle.`,
    );
  }

  const locationHeader = String(createResp.headers.location || '').trim();
  if (!locationHeader) {
    throw new Error('Scanner created a job but did not return a Job Location header.');
  }

  const jobBaseUrl = /^https?:\/\//i.test(locationHeader)
    ? locationHeader.replace(/\/+$/, '')
    : new URL(locationHeader, `${baseUrl}/`).toString().replace(/\/+$/, '');

  const pages = [];
  const maxPages = isFeeder ? MAX_ADF_PAGES : 1;

  for (let i = 0; i < maxPages; i++) {
    let pageResp = null;
    // Some MFPs return 503 briefly while warming up the optical lamp
    for (let attempt = 0; attempt < 10; attempt++) {
      pageResp = await httpRequestBuffer(`${jobBaseUrl}/NextDocument`, {
        method: 'GET',
        timeout: 120000,
        headers: { Accept: 'image/jpeg, image/png, */*', Connection: 'close' },
      });
      if (pageResp.statusCode === 503 && attempt < 9) {
        await new Promise((r) => setTimeout(r, 1200));
        continue;
      }
      break;
    }

    if (!pageResp || pageResp.statusCode === 404) {
      break; // No more pages in feeder
    }
    if (pageResp.statusCode < 200 || pageResp.statusCode >= 300 || !pageResp.body.length) {
      if (pages.length > 0) break;
      throw new Error(`Failed to fetch scanned image (HTTP ${pageResp.statusCode}).`);
    }

    const ct = String(pageResp.headers['content-type'] || 'image/jpeg').split(';')[0].trim().toLowerCase();
    const mime = ct.startsWith('image/') ? ct : 'image/jpeg';
    pages.push({
      pageNumber: pages.length + 1,
      mimeType: mime,
      imageDataUrl: `data:${mime};base64,${pageResp.body.toString('base64')}`,
    });
  }

  // Best-effort cleanup of completed eSCL job
  void httpRequestBuffer(jobBaseUrl, { method: 'DELETE', timeout: 4000 }).catch(() => {});

  if (pages.length === 0) {
    throw new Error('No pages were returned by the scanner. Place a page on the glass or feeder and try again.');
  }

  return { ok: true, pages };
}

// ============================================================================
// WINDOWS (WIA - Windows Image Acquisition for USB, Wi-Fi, WSD & Network MFPs)
// ============================================================================

const WINDOWS_LIST_SCANNERS_PS = `
$ErrorActionPreference = 'SilentlyContinue'
$devices = @()
try {
  $mgr = New-Object -ComObject WIA.DeviceManager
  foreach ($info in $mgr.DeviceInfos) {
    # Type 1 = Scanner, Type 3 = Video/MFP
    if ($info.Type -ne 1) { continue }
    $props = @{}
    foreach ($p in $info.Properties) {
      try { $props[[string]$p.Name] = [string]$p.Value } catch {}
    }
    $name = if ($props['Name']) { $props['Name'] } else { 'WIA Scanner' }
    $mfg = if ($props['Manufacturer']) { $props['Manufacturer'] } else { '' }
    $port = if ($props['Port']) { $props['Port'] } else { '' }
    $desc = if ($props['Description']) { $props['Description'] } else { '' }
    $devices += @{
      id = [string]$info.DeviceID
      name = $name
      manufacturer = $mfg
      port = $port
      description = $desc
      backend = 'wia'
    }
  }
} catch {}
@{ ok = $true; scanners = $devices } | ConvertTo-Json -Depth 5 -Compress
`;

const WINDOWS_SCAN_WIA_PS = `
param(
  [Parameter(Mandatory=$true)][string]$DeviceId,
  [Parameter(Mandatory=$true)][string]$OutDir,
  [int]$Dpi = 200,
  [string]$ColorMode = 'color',
  [string]$Source = 'flatbed'
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

function Set-WiaProp($props, [int]$propId, $val) {
  try {
    foreach ($p in $props) {
      if ($p.PropertyID -eq $propId) {
        $p.Value = $val
        return $true
      }
    }
  } catch {}
  return $false
}

$mgr = New-Object -ComObject WIA.DeviceManager
$targetInfo = $null
foreach ($info in $mgr.DeviceInfos) {
  if ([string]$info.DeviceID -eq $DeviceId) {
    $targetInfo = $info
    break
  }
}
if ($targetInfo -eq $null) {
  throw 'Selected scanner is not connected. Refresh scanners and verify it is powered on.'
}

$dev = $targetInfo.Connect()
# WIA_DPS_DOCUMENT_HANDLING_SELECT = 3088 (1 = Feeder, 2 = Flatbed, 4 = Duplex)
if ($Source -eq 'adf') {
  [void](Set-WiaProp $dev.Properties 3088 1)
} elseif ($Source -eq 'duplex') {
  [void](Set-WiaProp $dev.Properties 3088 5)
} else {
  [void](Set-WiaProp $dev.Properties 3088 2)
}

$item = $dev.Items.Item(1)
# WIA_IPS_CUR_INTENT = 6146 (1 = Color, 2 = Grayscale, 4 = Text/BW)
$intentVal = 1
if ($ColorMode -eq 'grayscale') { $intentVal = 2 }
elseif ($ColorMode -eq 'bw') { $intentVal = 4 }
[void](Set-WiaProp $item.Properties 6146 $intentVal)

# WIA_IPS_XRES = 6147, WIA_IPS_YRES = 6148
[void](Set-WiaProp $item.Properties 6147 $Dpi)
[void](Set-WiaProp $item.Properties 6148 $Dpi)

$wiaFormatBMP = '{B96B3CAB-0728-11D3-9D7B-0000F81EF32E}'
$wiaFormatJPEG = '{B96B3CAE-0728-11D3-9D7B-0000F81EF32E}'
$maxPages = if ($Source -eq 'adf' -or $Source -eq 'duplex') { 50 } else { 1 }
$files = @()

for ($i = 1; $i -le $maxPages; $i++) {
  $imgFile = $null
  try {
    try {
      $imgFile = $item.Transfer($wiaFormatJPEG)
    } catch {
      $imgFile = $item.Transfer($wiaFormatBMP)
    }
  } catch {
    if ($files.Count -gt 0) { break }
    throw $_.Exception.Message
  }
  if ($imgFile -eq $null) { break }

  $rawPath = Join-Path $OutDir ("scan_raw_" + $i + "." + $imgFile.FileExtension)
  $jpgPath = Join-Path $OutDir ("scan_" + $i + ".jpg")
  if (Test-Path $rawPath) { Remove-Item $rawPath -Force -ErrorAction SilentlyContinue }
  $imgFile.SaveFile($rawPath)

  if ($imgFile.FileExtension -match '^jpe?g$') {
    Move-Item -Path $rawPath -Destination $jpgPath -Force
  } else {
    $bmp = [System.Drawing.Image]::FromFile($rawPath)
    try {
      $bmp.Save($jpgPath, [System.Drawing.Imaging.ImageFormat]::Jpeg)
    } finally {
      $bmp.Dispose()
    }
    Remove-Item $rawPath -Force -ErrorAction SilentlyContinue
  }
  $files += $jpgPath

  if ($Source -eq 'flatbed') { break }
  # Check WIA_DPS_DOCUMENT_HANDLING_STATUS (3087): bit 1 = FEED_READY
  $hasMore = $false
  try {
    foreach ($p in $dev.Properties) {
      if ($p.PropertyID -eq 3087) {
        if (([int]$p.Value -band 1) -ne 0) { $hasMore = $true }
      }
    }
  } catch {}
  if (-not $hasMore) { break }
}

@{ ok = $true; files = $files } | ConvertTo-Json -Depth 4 -Compress
`;

async function listWindowsScanners() {
  try {
    const { stdout } = await runExecFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', WINDOWS_LIST_SCANNERS_PS],
      { timeout: 12000 },
    );
    const trimmed = stdout.trim();
    if (!trimmed) return [];
    const parsed = JSON.parse(trimmed);
    const rawList = Array.isArray(parsed.scanners)
      ? parsed.scanners
      : parsed.scanners
        ? [parsed.scanners]
        : [];
    return rawList.map((d) => ({
      id: String(d.id || ''),
      name: String(d.name || 'Windows Scanner'),
      manufacturer: String(d.manufacturer || 'WIA Scanner'),
      connection: classifyConnectionType(`${d.name} ${d.port} ${d.description} ${d.id}`),
      backend: 'wia',
      supportsFlatbed: true,
      supportsAdf: true,
      supportsDuplex: true,
      resolutions: [150, 200, 300, 600],
    }));
  } catch {
    return [];
  }
}

async function scanWindowsWia(deviceId, options = {}) {
  const outDir = path.join(os.tmpdir(), `docflow-scan-${crypto.randomBytes(6).toString('hex')}`);
  const psPath = path.join(outDir, 'scan.ps1');
  fs.mkdirSync(outDir, { recursive: true });
  try {
    fs.writeFileSync(psPath, WINDOWS_SCAN_WIA_PS, 'utf8');
    const dpi = [150, 200, 300, 600].includes(Number(options.dpi)) ? Number(options.dpi) : 200;
    const colorMode = ['color', 'grayscale', 'bw'].includes(String(options.colorMode))
      ? String(options.colorMode)
      : 'color';
    const source = ['flatbed', 'adf', 'duplex'].includes(String(options.source))
      ? String(options.source)
      : 'flatbed';

    const { stdout } = await runExecFile(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-ExecutionPolicy',
        'Bypass',
        '-File',
        psPath,
        '-DeviceId',
        String(deviceId),
        '-OutDir',
        outDir,
        '-Dpi',
        String(dpi),
        '-ColorMode',
        colorMode,
        '-Source',
        source,
      ],
      { timeout: 180000 },
    );

    const parsed = JSON.parse(stdout.trim());
    const fileList = Array.isArray(parsed.files) ? parsed.files : parsed.files ? [parsed.files] : [];
    const pages = [];
    for (const fp of fileList) {
      if (typeof fp !== 'string' || !fs.existsSync(fp)) continue;
      const buf = fs.readFileSync(fp);
      if (!buf.length) continue;
      pages.push({
        pageNumber: pages.length + 1,
        mimeType: 'image/jpeg',
        imageDataUrl: `data:image/jpeg;base64,${buf.toString('base64')}`,
      });
    }
    if (pages.length === 0) {
      throw new Error('WIA scanner finished without returning an image.');
    }
    return { ok: true, pages };
  } finally {
    try {
      fs.rmSync(outDir, { recursive: true, force: true });
    } catch {
      // ignore cleanup errors
    }
  }
}

// ============================================================================
// LINUX (SANE `scanimage` + Avahi mDNS AirScan/eSCL discovery)
// ============================================================================

async function discoverLinuxAvahiEsclScanners() {
  const discovered = [];
  for (const svc of ['_uscan._tcp', '_uscans._tcp']) {
    try {
      const { stdout } = await runExecFile('avahi-browse', ['-t', '-r', '-p', svc], { timeout: 4000 });
      const proto = svc === '_uscans._tcp' ? 'https' : 'http';
      for (const line of stdout.split('\n')) {
        if (!line.startsWith('=')) continue;
        const cols = line.split(';');
        if (cols.length < 9) continue;
        const displayName = (cols[3] || '').replace(/\\032/g, ' ').trim();
        const ip = (cols[7] || '').trim();
        const port = (cols[8] || '').trim();
        const txt = cols.slice(9).join(';');
        if (!ip || !net.isIPv4(ip) || !isAllowedLocalScannerHost(ip)) continue;
        const rsMatch = txt.match(/rs=([^"\s;]+)/i);
        const rsPath = rsMatch ? rsMatch[1].replace(/^\/+/, '') : 'eSCL';
        const baseUrl = `${proto}://${ip}:${port || (proto === 'https' ? 443 : 80)}/${rsPath}`;
        if (discovered.some((d) => d.endpointUrl === baseUrl)) continue;
        discovered.push({
          id: `escl::${baseUrl}`,
          name: displayName || `Wi-Fi Scanner (${ip})`,
          manufacturer: displayName.split(/\s+/)[0] || 'AirScan MFP',
          connection: 'wifi',
          backend: 'escl',
          endpointUrl: baseUrl,
          supportsFlatbed: true,
          supportsAdf: /adf/i.test(txt),
          supportsDuplex: /duplex=T/i.test(txt),
          resolutions: [150, 200, 300],
        });
      }
    } catch {
      // avahi-browse optional
    }
  }
  return discovered;
}

async function listLinuxScanners() {
  const scanners = [];
  try {
    const { stdout } = await runExecFile(
      'scanimage',
      ['-f', '%d|||%v|||%m|||%t%n'],
      { timeout: 10000 },
    );
    for (const line of stdout.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.includes('|||')) continue;
      const [id, vendor, model] = trimmed.split('|||');
      if (!id) continue;
      const fullName = `${vendor || ''} ${model || ''}`.trim() || id;
      scanners.push({
        id: id.trim(),
        name: fullName,
        manufacturer: (vendor || 'SANE').trim(),
        connection: classifyConnectionType(`${id} ${fullName}`),
        backend: 'sane',
        supportsFlatbed: true,
        supportsAdf: true,
        supportsDuplex: true,
        resolutions: [150, 200, 300, 600],
      });
    }
  } catch {
    // scanimage may not be installed
  }

  const avahiScanners = await discoverLinuxAvahiEsclScanners();
  for (const av of avahiScanners) {
    if (!scanners.some((s) => s.name.toLowerCase() === av.name.toLowerCase())) {
      scanners.push(av);
    }
  }
  return scanners;
}

async function scanLinuxSane(deviceId, options = {}) {
  const outDir = path.join(os.tmpdir(), `docflow-sane-${crypto.randomBytes(6).toString('hex')}`);
  fs.mkdirSync(outDir, { recursive: true });
  try {
    const dpi = [150, 200, 300, 600].includes(Number(options.dpi)) ? Number(options.dpi) : 200;
    const modeMap = { color: 'Color', grayscale: 'Gray', bw: 'Lineart' };
    const mode = modeMap[String(options.colorMode || 'color')] || 'Color';
    const sourceRaw = String(options.source || 'flatbed').toLowerCase();
    const isFeeder = sourceRaw === 'adf' || sourceRaw === 'duplex';

    const baseArgs = ['-d', String(deviceId), '--resolution', String(dpi), '--mode', mode, '--format=jpeg'];
    if (sourceRaw === 'adf') {
      baseArgs.push('--source', 'ADF');
    } else if (sourceRaw === 'duplex') {
      baseArgs.push('--source', 'ADF Duplex');
    }

    const pages = [];
    if (isFeeder) {
      const batchPattern = path.join(outDir, 'page_%03d.jpg');
      try {
        await runExecFile('scanimage', [...baseArgs, `--batch=${batchPattern}`, `--batch-count=${MAX_ADF_PAGES}`], {
          timeout: 180000,
        });
      } catch (err) {
        // scanimage often exits non-zero when ADF runs out of paper after scanning pages
        const produced = fs.readdirSync(outDir).filter((f) => f.endsWith('.jpg'));
        if (produced.length === 0) throw err;
      }
      const producedFiles = fs
        .readdirSync(outDir)
        .filter((f) => f.endsWith('.jpg'))
        .sort();
      for (const f of producedFiles) {
        const buf = fs.readFileSync(path.join(outDir, f));
        if (!buf.length) continue;
        pages.push({
          pageNumber: pages.length + 1,
          mimeType: 'image/jpeg',
          imageDataUrl: `data:image/jpeg;base64,${buf.toString('base64')}`,
        });
      }
    } else {
      const outPath = path.join(outDir, 'page_001.jpg');
      try {
        await runExecFile('scanimage', [...baseArgs, '-o', outPath], { timeout: 90000 });
      } catch {
        // Retry with minimal flags for scanners that reject --mode/--source names
        await runExecFile(
          'scanimage',
          ['-d', String(deviceId), '--resolution', String(dpi), '--format=jpeg', '-o', outPath],
          { timeout: 90000 },
        );
      }
      if (fs.existsSync(outPath)) {
        const buf = fs.readFileSync(outPath);
        if (buf.length) {
          pages.push({
            pageNumber: 1,
            mimeType: 'image/jpeg',
            imageDataUrl: `data:image/jpeg;base64,${buf.toString('base64')}`,
          });
        }
      }
    }

    if (pages.length === 0) {
      throw new Error('Scanner did not return any page image. Install sane-utils / sane-airscan and check paper feed.');
    }
    return { ok: true, pages };
  } finally {
    try {
      fs.rmSync(outDir, { recursive: true, force: true });
    } catch {
      // ignore cleanup errors
    }
  }
}

// ============================================================================
// PUBLIC API
// ============================================================================

async function listPhysicalScanners() {
  if (process.platform === 'win32') {
    const scanners = await listWindowsScanners();
    return { ok: true, platform: 'windows', scanners };
  }
  if (process.platform === 'linux') {
    const scanners = await listLinuxScanners();
    return { ok: true, platform: 'linux', scanners };
  }
  return { ok: true, platform: process.platform, scanners: [] };
}

async function scanFromPhysicalDevice(payload) {
  const deviceId = String(payload?.deviceId || '').trim();
  if (!deviceId) {
    throw new Error('Select a scanner before starting a scan.');
  }
  if (deviceId.startsWith('escl::') || /^https?:\/\//i.test(deviceId)) {
    return scanViaEscl(deviceId, payload);
  }
  if (process.platform === 'win32') {
    return scanWindowsWia(deviceId, payload);
  }
  if (process.platform === 'linux') {
    return scanLinuxSane(deviceId, payload);
  }
  throw new Error(`Direct hardware scanning is not supported on platform: ${process.platform}`);
}

module.exports = {
  listPhysicalScanners,
  probeEsclScanner,
  scanFromPhysicalDevice,
};
