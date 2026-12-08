'use strict';

/**
 * Native USB DSC Token Auto-Detect & Hardware Signing Engine
 * Runs directly inside the DocFlow PDF Reader Electron main process (Windows & Linux).
 *
 * - Private keys NEVER leave the USB token.
 * - Only the ~200-byte DER-encoded CMS signedAttrs structure is passed to the hardware
 *   token for RSA-SHA256 PKCS#1 v1.5 signing.
 * - Windows: Uses native Windows Certificate Store (Cert:\CurrentUser\My / CryptoAPI / CNG)
 *   for ePass2003, ProxKey, Watchdata, SafeNet eToken, YubiKey PIV, Gemalto, TrustKey, etc.
 * - Linux: Uses OpenSC / PKCS#11 (`pkcs11-tool`) + `openssl x509` + `lsusb`.
 */

const { execFile } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

function runExecFile(cmd, args, options = {}) {
  return new Promise((resolve, reject) => {
    execFile(
      cmd,
      args,
      {
        windowsHide: true,
        maxBuffer: 10 * 1024 * 1024,
        timeout: options.timeout || 25000,
        ...options,
      },
      (err, stdout, stderr) => {
        if (err) {
          const message = (stderr || err.message || 'Command failed').toString().trim();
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

// ============================================================================
// WINDOWS (CryptoAPI / CNG Hardware Token Store)
// ============================================================================

const WINDOWS_LIST_PS = `
$ErrorActionPreference = 'SilentlyContinue'
Add-Type -AssemblyName System.Security

$readers = @()
try {
  $pnp = Get-CimInstance Win32_PnPEntity -Filter "Status='OK' AND (PNPClass='SmartCard' OR PNPClass='SmartCardReader')"
  foreach ($d in $pnp) {
    $readers += @{
      name = [string]$d.Name
      vendor = [string]$d.Manufacturer
    }
  }
} catch {}

$certs = @()
$store = New-Object System.Security.Cryptography.X509Certificates.X509Store('My','CurrentUser')
$store.Open([System.Security.Cryptography.X509Certificates.OpenFlags]::ReadOnly)
try {
  foreach ($c in $store.Certificates) {
    if (-not $c.HasPrivateKey) { continue }
    $provName = ''
    $isHw = $false
    try {
      $rsa = [System.Security.Cryptography.X509Certificates.RSACertificateExtensions]::GetRSAPrivateKey($c)
      if ($rsa -ne $null) {
        if ($rsa -is [System.Security.Cryptography.RSACng]) {
          $provName = [string]$rsa.Key.Provider.Provider
          if ($provName -match 'Smart Card|Token|ePass|ProxKey|Watchdata|SafeNet|eToken|YubiKey|Hardware|PKCS|CSP|KSP') { $isHw = $true }
        } elseif ($rsa -is [System.Security.Cryptography.RSACryptoServiceProvider]) {
          $provName = [string]$rsa.CspKeyContainerInfo.ProviderName
          if ($rsa.CspKeyContainerInfo.HardwareDevice -or $rsa.CspKeyContainerInfo.Removable -or $provName -match 'Smart Card|Token|ePass|ProxKey|Watchdata|SafeNet|eToken|YubiKey|Feitian|Aladdin|Gemalto|TrustKey') {
            $isHw = $true
          }
        }
      }
    } catch {}

    $cn = $c.GetNameInfo([System.Security.Cryptography.X509Certificates.X509NameType]::SimpleName, $false)
    $email = $c.GetNameInfo([System.Security.Cryptography.X509Certificates.X509NameType]::EmailName, $false)
    $issuer = $c.GetNameInfo([System.Security.Cryptography.X509Certificates.X509NameType]::SimpleName, $true)
    $org = ''
    if ($c.Subject -match 'O=([^,]+)') { $org = $Matches[1].Trim('"') }
    $country = ''
    if ($c.Subject -match 'C=([^,]+)') { $country = $Matches[1].Trim('"') }
    $raw = $c.RawData
    $sha = [System.Security.Cryptography.SHA256]::Create()
    $fpBytes = $sha.ComputeHash($raw)
    $fp = ([BitConverter]::ToString($fpBytes) -replace '-', ':')

    $certs += @{
      thumbprint = [string]$c.Thumbprint
      commonName = [string]$cn
      email = [string]$email
      organization = [string]$org
      country = [string]$country
      issuerName = [string]$issuer
      serialHex = [string]$c.SerialNumber
      fingerprintSha256 = $fp
      validFromIso = $c.NotBefore.ToUniversalTime().ToString('o')
      validToIso = $c.NotAfter.ToUniversalTime().ToString('o')
      tokenLabel = $(if ($provName) { $provName } else { 'Windows Certificate Store' })
      providerName = [string]$provName
      isHardwareToken = [bool]$isHw
      certDerB64 = [Convert]::ToBase64String($raw)
    }
  }
} finally {
  $store.Close()
}

$certs = @($certs | Sort-Object -Property @{Expression='isHardwareToken';Descending=$true}, @{Expression='commonName';Ascending=$true})
@{ ok = $true; certificates = $certs; usbReaders = $readers } | ConvertTo-Json -Depth 6 -Compress
`;

const WINDOWS_SIGN_PS = `
param(
  [Parameter(Mandatory=$true)][string]$Thumbprint,
  [Parameter(Mandatory=$true)][string]$AttrsB64,
  [Parameter(Mandatory=$false)][string]$Pin = ''
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Security

$store = New-Object System.Security.Cryptography.X509Certificates.X509Store('My','CurrentUser')
$store.Open([System.Security.Cryptography.X509Certificates.OpenFlags]::ReadOnly)
try {
  $found = $store.Certificates.Find([System.Security.Cryptography.X509Certificates.X509FindType]::FindByThumbprint, $Thumbprint, $false)
  if ($found.Count -eq 0) {
    throw 'Selected USB token certificate not found. Please verify the USB token is plugged in.'
  }
  $cert = $found[0]
  $data = [Convert]::FromBase64String($AttrsB64)
  $rsa = [System.Security.Cryptography.X509Certificates.RSACertificateExtensions]::GetRSAPrivateKey($cert)
  if ($rsa -eq $null -and $cert.PrivateKey -ne $null) {
    $rsa = $cert.PrivateKey
  }
  if ($rsa -eq $null) {
    throw 'RSA private key is unavailable on this USB token.'
  }
  if ($Pin -and ($rsa -is [System.Security.Cryptography.RSACng])) {
    try {
      $pinBytes = [System.Text.Encoding]::Unicode.GetBytes($Pin + [char]0)
      $prop = New-Object System.Security.Cryptography.CngProperty('SmartCardPin', $pinBytes, [System.Security.Cryptography.CngPropertyOptions]::None)
      $rsa.Key.SetProperty($prop)
    } catch {}
  }
  $sig = $rsa.SignData($data, [System.Security.Cryptography.HashAlgorithmName]::SHA256, [System.Security.Cryptography.RSASignaturePadding]::Pkcs1)
  @{ ok = $true; signatureB64 = [Convert]::ToBase64String($sig) } | ConvertTo-Json -Compress
} finally {
  $store.Close()
}
`;

async function listWindowsUsbTokens() {
  try {
    const { stdout } = await runExecFile('powershell.exe', [
      '-NoProfile',
      '-NonInteractive',
      '-ExecutionPolicy',
      'Bypass',
      '-Command',
      WINDOWS_LIST_PS,
    ]);
    const trimmed = stdout.trim();
    if (!trimmed) {
      return { ok: true, certificates: [], usbReaders: [] };
    }
    const parsed = JSON.parse(trimmed);
    const certs = Array.isArray(parsed.certificates)
      ? parsed.certificates
      : parsed.certificates
        ? [parsed.certificates]
        : [];
    const readers = Array.isArray(parsed.usbReaders)
      ? parsed.usbReaders
      : parsed.usbReaders
        ? [parsed.usbReaders]
        : [];
    return { ok: true, certificates: certs, usbReaders: readers };
  } catch (err) {
    return {
      ok: false,
      certificates: [],
      usbReaders: [],
      error: err instanceof Error ? err.message : 'Unable to enumerate Windows USB certificates.',
    };
  }
}

async function signWindowsUsbToken(thumbprint, attrsDerB64, pin = '') {
  if (!/^[a-fA-F0-9]{20,128}$/.test(thumbprint)) {
    throw new Error('Invalid certificate thumbprint format.');
  }
  const tmpScript = path.join(os.tmpdir(), `docflow-sign-${crypto.randomBytes(6).toString('hex')}.ps1`);
  try {
    fs.writeFileSync(tmpScript, WINDOWS_SIGN_PS, 'utf8');
    const args = [
      '-NoProfile',
      '-ExecutionPolicy',
      'Bypass',
      '-File',
      tmpScript,
      '-Thumbprint',
      thumbprint,
      '-AttrsB64',
      attrsDerB64,
    ];
    if (pin) {
      args.push('-Pin', pin);
    }
    const { stdout } = await runExecFile('powershell.exe', args, { timeout: 120000 });
    const parsed = JSON.parse(stdout.trim());
    if (!parsed.ok || !parsed.signatureB64) {
      throw new Error(parsed.error || 'USB token signing failed.');
    }
    return parsed.signatureB64;
  } finally {
    try {
      fs.unlinkSync(tmpScript);
    } catch {
      // ignore cleanup errors
    }
  }
}

// ============================================================================
// LINUX (PKCS#11 / OpenSC / eToken / ProxKey / p11-kit)
// ============================================================================

const LINUX_PKCS11_MODULES = [
  '/usr/lib/x86_64-linux-gnu/opensc-pkcs11.so',
  '/usr/lib64/opensc-pkcs11.so',
  '/usr/lib/opensc-pkcs11.so',
  '/usr/lib/x86_64-linux-gnu/pkcs11/opensc-pkcs11.so',
  '/usr/lib/libeToken.so',
  '/usr/lib64/libeToken.so',
  '/usr/lib/WatchData/ProxKey/lib/libwdpkcs.so',
  '/usr/lib/libwdpkcs.so',
  '/usr/lib/libcastle.so.1.0.0',
  '/usr/lib/x86_64-linux-gnu/p11-kit-proxy.so',
  '/usr/lib64/p11-kit-proxy.so',
];

function findInstalledPkcs11Modules() {
  return LINUX_PKCS11_MODULES.filter((mod) => fs.existsSync(mod));
}

async function listLinuxUsbReaders() {
  const readers = [];
  try {
    const { stdout } = await runExecFile('lsusb', [], { timeout: 4000 });
    const pattern =
      /(ePass|Feitian|ProxKey|Watchdata|SafeNet|Aladdin|eToken|Yubico|YubiKey|Gemalto|Smart ?Card|CCID|ACS|Identiv|Omnikey|Nitrokey|TrustKey|Bit4id)/i;
    for (const line of stdout.split('\n')) {
      const trimmed = line.trim();
      if (trimmed && pattern.test(trimmed)) {
        readers.push({ name: trimmed, vendor: 'USB DSC Token' });
      }
    }
  } catch {
    // lsusb may not be installed
  }
  return readers;
}

async function parseCertDerWithOpenssl(derBuffer) {
  const tmpDer = path.join(os.tmpdir(), `docflow-cert-${crypto.randomBytes(6).toString('hex')}.der`);
  try {
    fs.writeFileSync(tmpDer, derBuffer);
    const { stdout } = await runExecFile('openssl', [
      'x509',
      '-inform',
      'DER',
      '-in',
      tmpDer,
      '-noout',
      '-subject',
      '-issuer',
      '-serial',
      '-dates',
      '-email',
      '-fingerprint',
      '-sha256',
    ]);
    const info = {
      commonName: 'USB DSC Certificate',
      email: '',
      organization: '',
      country: '',
      issuerName: 'Hardware DSC CA',
      serialHex: '',
      fingerprintSha256: '',
      validFromIso: '',
      validToIso: '',
    };
    for (const line of stdout.split('\n')) {
      const trimmed = line.trim();
      if (trimmed.startsWith('subject=')) {
        const subj = trimmed.slice(8);
        const cn = subj.match(/CN\s*=\s*([^,/]+)/);
        const org = subj.match(/O\s*=\s*([^,/]+)/);
        const c = subj.match(/C\s*=\s*([^,/]+)/);
        if (cn) info.commonName = cn[1].trim();
        if (org) info.organization = org[1].trim();
        if (c) info.country = c[1].trim();
      } else if (trimmed.startsWith('issuer=')) {
        const iss = trimmed.slice(7);
        const cn = iss.match(/CN\s*=\s*([^,/]+)/);
        if (cn) info.issuerName = cn[1].trim();
      } else if (trimmed.startsWith('serial=')) {
        info.serialHex = trimmed.slice(7).trim();
      } else if (trimmed.startsWith('notBefore=')) {
        const dt = new Date(trimmed.slice(10).trim());
        if (!Number.isNaN(dt.getTime())) info.validFromIso = dt.toISOString();
      } else if (trimmed.startsWith('notAfter=')) {
        const dt = new Date(trimmed.slice(9).trim());
        if (!Number.isNaN(dt.getTime())) info.validToIso = dt.toISOString();
      } else if (trimmed.toLowerCase().includes('fingerprint=')) {
        info.fingerprintSha256 = trimmed.split('=')[1]?.trim() || '';
      } else if (trimmed.includes('@') && !info.email) {
        info.email = trimmed;
      }
    }
    return info;
  } finally {
    try {
      fs.unlinkSync(tmpDer);
    } catch {
      // ignore
    }
  }
}

async function listLinuxUsbTokens() {
  const usbReaders = await listLinuxUsbReaders();
  const modules = findInstalledPkcs11Modules();
  const certs = [];
  const seen = new Set();

  for (const mod of modules) {
    let listOut = '';
    try {
      const res = await runExecFile('pkcs11-tool', ['--module', mod, '--list-objects', '--type', 'cert'], {
        timeout: 8000,
      });
      listOut = res.stdout;
    } catch {
      continue;
    }

    let currentLabel = 'USB Token Certificate';
    let currentId = null;
    const entries = [];
    for (const rawLine of listOut.split('\n')) {
      const line = rawLine.trim();
      if (line.startsWith('Certificate Object')) {
        if (currentId) entries.push({ label: currentLabel, id: currentId });
        currentLabel = 'USB Token Certificate';
        currentId = null;
      } else if (line.startsWith('label:')) {
        currentLabel = line.slice(6).trim();
      } else if (line.startsWith('ID:')) {
        currentId = line.slice(3).trim();
      }
    }
    if (currentId) entries.push({ label: currentLabel, id: currentId });

    for (const entry of entries) {
      if (!/^[a-fA-F0-9]+$/.test(entry.id)) continue;
      const tmpCert = path.join(os.tmpdir(), `docflow-p11cert-${crypto.randomBytes(6).toString('hex')}.der`);
      try {
        await runExecFile(
          'pkcs11-tool',
          ['--module', mod, '--read-object', '--type', 'cert', '--id', entry.id, '--output-file', tmpCert],
          { timeout: 8000 },
        );
        const der = fs.readFileSync(tmpCert);
        if (!der.length) continue;
        const thumbprint = crypto.createHash('sha1').update(der).digest('hex').toUpperCase();
        if (seen.has(thumbprint)) continue;
        seen.add(thumbprint);

        const parsed = await parseCertDerWithOpenssl(der);
        certs.push({
          thumbprint,
          commonName: parsed.commonName || entry.label,
          email: parsed.email,
          organization: parsed.organization,
          country: parsed.country,
          issuerName: parsed.issuerName,
          serialHex: parsed.serialHex,
          fingerprintSha256: parsed.fingerprintSha256 || thumbprint,
          validFromIso: parsed.validFromIso,
          validToIso: parsed.validToIso,
          tokenLabel: entry.label || 'Linux PKCS#11 USB Token',
          providerName: path.basename(mod),
          isHardwareToken: true,
          certDerB64: der.toString('base64'),
          slotId: mod,
          keyId: entry.id,
        });
      } catch {
        // skip unreadable object
      } finally {
        try {
          fs.unlinkSync(tmpCert);
        } catch {
          // ignore
        }
      }
    }
  }

  return { ok: true, certificates: certs, usbReaders };
}

async function signLinuxUsbToken({ attrsDerB64, pin, keyId, slotId }) {
  if (!pin || !pin.trim()) {
    throw new Error('Enter your USB Token PIN to authorize hardware signing on Linux.');
  }
  const modules = slotId && fs.existsSync(slotId) ? [slotId] : findInstalledPkcs11Modules();
  if (modules.length === 0) {
    throw new Error('No PKCS#11 USB token driver found. Install opensc (sudo apt install opensc) or your USB token vendor library.');
  }
  if (keyId && !/^[a-fA-F0-9]+$/.test(keyId)) {
    throw new Error('Invalid PKCS#11 key identifier.');
  }

  const mod = modules[0];
  const rawAttrs = Buffer.from(attrsDerB64, 'base64');
  const tmpIn = path.join(os.tmpdir(), `docflow-in-${crypto.randomBytes(6).toString('hex')}.bin`);
  const tmpOut = path.join(os.tmpdir(), `docflow-sig-${crypto.randomBytes(6).toString('hex')}.bin`);

  try {
    fs.writeFileSync(tmpIn, rawAttrs);
    const args = [
      '--module',
      mod,
      '--sign',
      '--mechanism',
      'SHA256-RSA-PKCS',
      '--pin',
      pin,
      '--input-file',
      tmpIn,
      '--output-file',
      tmpOut,
    ];
    if (keyId) {
      args.push('--id', keyId);
    }
    await runExecFile('pkcs11-tool', args, { timeout: 30000 });
    const sig = fs.readFileSync(tmpOut);
    if (!sig.length) {
      throw new Error('USB token returned an empty signature.');
    }
    return sig.toString('base64');
  } finally {
    try {
      fs.unlinkSync(tmpIn);
    } catch {
      // ignore
    }
    try {
      fs.unlinkSync(tmpOut);
    } catch {
      // ignore
    }
  }
}

// ============================================================================
// PUBLIC API
// ============================================================================

async function listUsbTokenCertificates() {
  if (process.platform === 'win32') {
    return listWindowsUsbTokens();
  }
  if (process.platform === 'linux') {
    return listLinuxUsbTokens();
  }
  return { ok: true, certificates: [], usbReaders: [] };
}

async function signAttrsWithUsbToken(payload) {
  if (!payload || typeof payload.attrsDerB64 !== 'string' || !payload.attrsDerB64.trim()) {
    throw new Error('Missing signedAttrs DER payload.');
  }
  if (process.platform === 'win32') {
    return signWindowsUsbToken(String(payload.thumbprint || ''), payload.attrsDerB64, String(payload.pin || ''));
  }
  if (process.platform === 'linux') {
    return signLinuxUsbToken(payload);
  }
  throw new Error(`Native USB token signing is not supported on platform: ${process.platform}`);
}

module.exports = {
  listUsbTokenCertificates,
  signAttrsWithUsbToken,
};
