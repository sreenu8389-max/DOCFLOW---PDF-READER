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
        const outStr = (stdout || '').toString();
        const errStr = (stderr || '').toString();
        if (err) {
          if (options.allowNonZero) {
            resolve({
              code: typeof err.code === 'number' ? err.code : 1,
              stdout: outStr,
              stderr: errStr,
              err,
            });
            return;
          }
          const message = (errStr || outStr || err.message || 'Command failed').toString().trim();
          reject(new Error(message));
          return;
        }
        resolve({
          code: 0,
          stdout: outStr,
          stderr: errStr,
          err: null,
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
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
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
$seen = @{}
foreach ($locName in @('CurrentUser', 'LocalMachine')) {
  $store = New-Object System.Security.Cryptography.X509Certificates.X509Store('My', $locName)
  try {
    $store.Open([System.Security.Cryptography.X509Certificates.OpenFlags]::ReadOnly)
    foreach ($c in $store.Certificates) {
      if (-not $c.HasPrivateKey) { continue }
      $tp = [string]$c.Thumbprint
      if (-not $tp -or $seen.ContainsKey($tp)) { continue }
      $seen[$tp] = $true

      $provName = ''
      $isHw = $false
      try {
        $rsa = [System.Security.Cryptography.X509Certificates.RSACertificateExtensions]::GetRSAPrivateKey($c)
        if ($rsa -ne $null) {
          if ($rsa -is [System.Security.Cryptography.RSACng]) {
            $provName = [string]$rsa.Key.Provider.Provider
            if ($provName -match 'Smart Card|Token|ePass|ProxKey|Watchdata|SafeNet|eToken|YubiKey|Hardware|PKCS|CSP|KSP|Feitian|mToken|TrustKey|HyperPKI') { $isHw = $true }
          } elseif ($rsa -is [System.Security.Cryptography.RSACryptoServiceProvider]) {
            $provName = [string]$rsa.CspKeyContainerInfo.ProviderName
            if ($rsa.CspKeyContainerInfo.HardwareDevice -or $rsa.CspKeyContainerInfo.Removable -or $provName -match 'Smart Card|Token|ePass|ProxKey|Watchdata|SafeNet|eToken|YubiKey|Feitian|Aladdin|Gemalto|TrustKey|mToken|HyperPKI') {
              $isHw = $true
            }
          }
          try { $rsa.Dispose() } catch {}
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
        thumbprint = $tp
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
  } catch {} finally {
    try { $store.Close() } catch {}
  }
}

$certs = @($certs | Sort-Object -Property @{Expression='isHardwareToken';Descending=$true}, @{Expression='commonName';Ascending=$true})
@{ ok = $true; certificates = $certs; usbReaders = $readers } | ConvertTo-Json -Depth 6 -Compress
`;

const WINDOWS_SIGN_CSHARP = `
using System;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using System.Text;

public static class DocFlowUsbSigner
{
    private const uint CRYPT_ACQUIRE_ALLOW_NCRYPT_KEY_FLAG = 0x00010000u;
    private const uint CRYPT_ACQUIRE_PREFER_NCRYPT_KEY_FLAG = 0x00020000u;
    private const uint CERT_NCRYPT_KEY_SPEC = 0xFFFFFFFFu;
    private const uint AT_KEYEXCHANGE = 1u;
    private const uint AT_SIGNATURE = 2u;
    private const uint PP_KEYEXCHANGE_PIN = 32u;
    private const uint PP_SIGNATURE_PIN = 33u;
    private const uint CALG_SHA_256 = 0x0000800Cu;
    private const uint HP_HASHVAL = 0x0002u;
    private const uint BCRYPT_PAD_PKCS1 = 0x00000002u;

    [StructLayout(LayoutKind.Sequential)]
    private struct BCRYPT_PKCS1_PADDING_INFO
    {
        [MarshalAs(UnmanagedType.LPWStr)]
        public string pszAlgId;
    }

    [DllImport("crypt32.dll", SetLastError = true)]
    private static extern bool CryptAcquireCertificatePrivateKey(
        IntPtr pCert,
        uint dwFlags,
        IntPtr pvParameters,
        out IntPtr phCryptProvOrNCryptKey,
        out uint pdwKeySpec,
        out bool pfCallerFreeProvOrNCryptKey);

    [DllImport("advapi32.dll", SetLastError = true)]
    private static extern bool CryptReleaseContext(IntPtr hProv, uint dwFlags);

    [DllImport("advapi32.dll", SetLastError = true)]
    private static extern bool CryptSetProvParam(IntPtr hProv, uint dwParam, byte[] pbData, uint dwFlags);

    [DllImport("advapi32.dll", SetLastError = true)]
    private static extern bool CryptCreateHash(IntPtr hProv, uint Algid, IntPtr hKey, uint dwFlags, out IntPtr phHash);

    [DllImport("advapi32.dll", SetLastError = true)]
    private static extern bool CryptHashData(IntPtr hHash, byte[] pbData, uint dwDataLen, uint dwFlags);

    [DllImport("advapi32.dll", SetLastError = true)]
    private static extern bool CryptSetHashParam(IntPtr hHash, uint dwParam, byte[] pbData, uint dwFlags);

    [DllImport("advapi32.dll", SetLastError = true)]
    private static extern bool CryptSignHash(
        IntPtr hHash,
        uint dwKeySpec,
        string sDescription,
        uint dwFlags,
        byte[] pbSignature,
        ref uint pdwSigLen);

    [DllImport("advapi32.dll", SetLastError = true)]
    private static extern bool CryptDestroyHash(IntPtr hHash);

    [DllImport("ncrypt.dll", CharSet = CharSet.Unicode)]
    private static extern int NCryptFreeObject(IntPtr hObject);

    [DllImport("ncrypt.dll", CharSet = CharSet.Unicode)]
    private static extern int NCryptSetProperty(
        IntPtr hObject,
        string pszProperty,
        byte[] pbInput,
        int cbInput,
        uint dwFlags);

    [DllImport("ncrypt.dll", CharSet = CharSet.Unicode)]
    private static extern int NCryptSignHash(
        IntPtr hKey,
        ref BCRYPT_PKCS1_PADDING_INFO pPaddingInfo,
        byte[] pbHashValue,
        int cbHashValue,
        byte[] pbSignature,
        int cbSignature,
        out int pcbResult,
        uint dwFlags);

    public static bool IsPinOrCancelCode(int code)
    {
        uint u = unchecked((uint)code);
        return u == 0x8010006Eu || u == 0x8010006Bu || u == 0x8010006Cu || u == 0x80090036u || u == 0x800704C7u || u == 1223u;
    }

    public static string DescribeWin32Code(int code)
    {
        uint u = unchecked((uint)code);
        if (u == 0x8010006Eu || u == 0x80090036u || u == 0x800704C7u || u == 1223u)
            return "USB Token signing was cancelled by the user.";
        if (u == 0x8010006Bu)
            return "Incorrect USB Token PIN. Please verify your token PIN and try again.";
        if (u == 0x8010006Cu)
            return "USB Token PIN is locked/blocked. Please unlock it using your USB token manager utility.";
        if (u == 0x80100069u || u == 0x8010000Cu)
            return "USB Token was removed or is not responding. Reinsert the token and retry.";
        if (u == 0x80090016u || u == 0x80090014u || u == 0x8009000Du)
            return "Unable to access the private key on this USB token (0x" + u.ToString("X8") + "). Ensure your USB token driver (ePass2003 / ProxKey / SafeNet) is installed and the token is plugged in.";
        return "Windows CryptoAPI/CNG error 0x" + u.ToString("X8");
    }

    private static bool VerifyRsaSha256(X509Certificate2 cert, byte[] data, byte[] sig)
    {
        try
        {
            using (RSA pub = RSACertificateExtensions.GetRSAPublicKey(cert))
            {
                if (pub != null)
                {
                    return pub.VerifyData(data, sig, HashAlgorithmName.SHA256, RSASignaturePadding.Pkcs1);
                }
            }
        }
        catch { }
        return false;
    }

    private static byte[] NormalizeSignatureEndianness(X509Certificate2 cert, byte[] data, byte[] rawSig, bool cryptoApiLittleEndian)
    {
        byte[] primary = (byte[])rawSig.Clone();
        if (cryptoApiLittleEndian) Array.Reverse(primary);
        if (VerifyRsaSha256(cert, data, primary)) return primary;

        byte[] alt = (byte[])rawSig.Clone();
        if (!cryptoApiLittleEndian) Array.Reverse(alt);
        if (VerifyRsaSha256(cert, data, alt)) return alt;

        return primary;
    }

    private static byte[] TrySignWithFlags(X509Certificate2 cert, byte[] data, byte[] sha256Hash, string pin, uint acquireFlags, out int lastErr)
    {
        lastErr = 0;
        IntPtr handle = IntPtr.Zero;
        uint keySpec = 0;
        bool callerFree = false;

        if (!CryptAcquireCertificatePrivateKey(cert.Handle, acquireFlags, IntPtr.Zero, out handle, out keySpec, out callerFree))
        {
            lastErr = Marshal.GetLastWin32Error();
            return null;
        }

        try
        {
            if (keySpec == CERT_NCRYPT_KEY_SPEC)
            {
                if (!string.IsNullOrEmpty(pin))
                {
                    byte[] pinBytes = Encoding.Unicode.GetBytes(pin + "\\0");
                    NCryptSetProperty(handle, "SmartCardPin", pinBytes, pinBytes.Length, 0);
                }
                var pad = new BCRYPT_PKCS1_PADDING_INFO { pszAlgId = "SHA256" };
                int sigLen = 0;
                int status = NCryptSignHash(handle, ref pad, sha256Hash, sha256Hash.Length, null, 0, out sigLen, BCRYPT_PAD_PKCS1);
                if (status != 0 || sigLen <= 0)
                {
                    lastErr = status != 0 ? status : -1;
                    return null;
                }
                byte[] sig = new byte[sigLen];
                int actualLen = 0;
                status = NCryptSignHash(handle, ref pad, sha256Hash, sha256Hash.Length, sig, sig.Length, out actualLen, BCRYPT_PAD_PKCS1);
                if (status != 0 || actualLen <= 0)
                {
                    lastErr = status != 0 ? status : -1;
                    return null;
                }
                if (actualLen != sig.Length) Array.Resize(ref sig, actualLen);
                return NormalizeSignatureEndianness(cert, data, sig, false);
            }
            else
            {
                if (!string.IsNullOrEmpty(pin))
                {
                    byte[] pinAscii = Encoding.ASCII.GetBytes(pin + "\\0");
                    uint firstPinParam = (keySpec == AT_SIGNATURE) ? PP_SIGNATURE_PIN : PP_KEYEXCHANGE_PIN;
                    if (!CryptSetProvParam(handle, firstPinParam, pinAscii, 0))
                    {
                        uint altPinParam = (firstPinParam == PP_SIGNATURE_PIN) ? PP_KEYEXCHANGE_PIN : PP_SIGNATURE_PIN;
                        CryptSetProvParam(handle, altPinParam, pinAscii, 0);
                    }
                }

                IntPtr hHash = IntPtr.Zero;
                if (!CryptCreateHash(handle, CALG_SHA_256, IntPtr.Zero, 0, out hHash))
                {
                    lastErr = Marshal.GetLastWin32Error();
                    return null;
                }

                try
                {
                    if (!CryptHashData(hHash, data, (uint)data.Length, 0))
                    {
                        if (!CryptSetHashParam(hHash, HP_HASHVAL, sha256Hash, 0))
                        {
                            lastErr = Marshal.GetLastWin32Error();
                            return null;
                        }
                    }

                    uint usedSpec = (keySpec == AT_SIGNATURE || keySpec == AT_KEYEXCHANGE) ? keySpec : AT_SIGNATURE;
                    uint sigLen = 0;
                    if (!CryptSignHash(hHash, usedSpec, null, 0, null, ref sigLen))
                    {
                        int e1 = Marshal.GetLastWin32Error();
                        if (IsPinOrCancelCode(e1))
                        {
                            lastErr = e1;
                            return null;
                        }
                        uint altSpec = (usedSpec == AT_SIGNATURE) ? AT_KEYEXCHANGE : AT_SIGNATURE;
                        sigLen = 0;
                        if (!CryptSignHash(hHash, altSpec, null, 0, null, ref sigLen))
                        {
                            lastErr = Marshal.GetLastWin32Error();
                            return null;
                        }
                        usedSpec = altSpec;
                    }

                    byte[] sig = new byte[sigLen];
                    if (!CryptSignHash(hHash, usedSpec, null, 0, sig, ref sigLen))
                    {
                        lastErr = Marshal.GetLastWin32Error();
                        return null;
                    }
                    if (sigLen != (uint)sig.Length) Array.Resize(ref sig, (int)sigLen);
                    return NormalizeSignatureEndianness(cert, data, sig, true);
                }
                finally
                {
                    if (hHash != IntPtr.Zero) CryptDestroyHash(hHash);
                }
            }
        }
        finally
        {
            if (callerFree && handle != IntPtr.Zero)
            {
                if (keySpec == CERT_NCRYPT_KEY_SPEC) NCryptFreeObject(handle);
                else CryptReleaseContext(handle, 0);
            }
        }
    }

    public static byte[] SignSha256Pkcs1(X509Certificate2 cert, byte[] data, string pin)
    {
        byte[] sha256Hash;
        using (var sha = SHA256.Create())
        {
            sha256Hash = sha.ComputeHash(data);
        }

        int err1 = 0;
        byte[] sig = TrySignWithFlags(
            cert,
            data,
            sha256Hash,
            pin,
            CRYPT_ACQUIRE_ALLOW_NCRYPT_KEY_FLAG | CRYPT_ACQUIRE_PREFER_NCRYPT_KEY_FLAG,
            out err1);
        if (sig != null && sig.Length > 0) return sig;
        if (IsPinOrCancelCode(err1))
        {
            throw new CryptographicException(DescribeWin32Code(err1), new ExternalException(DescribeWin32Code(err1), err1));
        }

        int err2 = 0;
        sig = TrySignWithFlags(cert, data, sha256Hash, pin, 0u, out err2);
        if (sig != null && sig.Length > 0) return sig;
        if (IsPinOrCancelCode(err2))
        {
            throw new CryptographicException(DescribeWin32Code(err2), new ExternalException(DescribeWin32Code(err2), err2));
        }

        int finalCode = err2 != 0 ? err2 : err1;
        throw new CryptographicException(DescribeWin32Code(finalCode), new ExternalException(DescribeWin32Code(finalCode), finalCode));
    }
}
`;

const WINDOWS_SIGN_PS = `
param(
  [Parameter(Mandatory=$true)][string]$PayloadPath
)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

function Write-Result($obj) {
  $obj | ConvertTo-Json -Compress
}

function Invoke-DotNetFallbackSign([System.Security.Cryptography.X509Certificates.X509Certificate2]$cert, [byte[]]$data, [string]$pin) {
  $sha = [System.Security.Cryptography.SHA256]::Create()
  $hash = $sha.ComputeHash($data)
  $rsa = $null
  try { $rsa = [System.Security.Cryptography.X509Certificates.RSACertificateExtensions]::GetRSAPrivateKey($cert) } catch {}
  if ($null -eq $rsa) {
    try { $rsa = $cert.PrivateKey } catch {}
  }
  if ($null -eq $rsa) {
    throw 'RSA private key is unavailable on this USB token.'
  }
  if ($rsa -is [System.Security.Cryptography.RSACng]) {
    if ($pin) {
      try {
        $pinBytes = [System.Text.Encoding]::Unicode.GetBytes($pin + [char]0)
        $prop = New-Object System.Security.Cryptography.CngProperty('SmartCardPin', $pinBytes, [System.Security.Cryptography.CngPropertyOptions]::None)
        $rsa.Key.SetProperty($prop)
      } catch {}
    }
    return $rsa.SignData($data, [System.Security.Cryptography.HashAlgorithmName]::SHA256, [System.Security.Cryptography.RSASignaturePadding]::Pkcs1)
  }
  if ($rsa -is [System.Security.Cryptography.RSACryptoServiceProvider]) {
    try {
      return $rsa.SignHash($hash, [System.Security.Cryptography.CryptoConfig]::MapNameToOID('SHA256'))
    } catch {
      $info = $rsa.CspKeyContainerInfo
      $csp = New-Object System.Security.Cryptography.CspParameters(24, $info.ProviderName, $info.KeyContainerName)
      $csp.KeyNumber = [int]$info.KeyNumber
      $csp.Flags = [System.Security.Cryptography.CspProviderFlags]::UseExistingKey
      if ($info.MachineKeyStore) {
        $csp.Flags = $csp.Flags -bor [System.Security.Cryptography.CspProviderFlags]::UseMachineKeyStore
      }
      if ($pin) {
        $secPin = New-Object System.Security.SecureString
        foreach ($ch in $pin.ToCharArray()) { $secPin.AppendChar($ch) }
        $secPin.MakeReadOnly()
        $csp.KeyPassword = $secPin
      }
      $aesRsa = New-Object System.Security.Cryptography.RSACryptoServiceProvider($csp)
      try {
        return $aesRsa.SignHash($hash, [System.Security.Cryptography.CryptoConfig]::MapNameToOID('SHA256'))
      } finally {
        $aesRsa.Dispose()
      }
    }
  }
  return $rsa.SignData($data, [System.Security.Cryptography.HashAlgorithmName]::SHA256, [System.Security.Cryptography.RSASignaturePadding]::Pkcs1)
}

try {
  Add-Type -AssemblyName System.Security
  $rawJson = [System.IO.File]::ReadAllText($PayloadPath, [System.Text.Encoding]::UTF8)
  $payload = $rawJson | ConvertFrom-Json
  $thumbprint = [string]$payload.thumbprint
  $attrsB64 = [string]$payload.attrsDerB64
  $pin = if ($payload.pin) { [string]$payload.pin } else { '' }
  $data = [Convert]::FromBase64String($attrsB64)

  $cert = $null
  $openedStore = $null
  foreach ($locName in @('CurrentUser', 'LocalMachine')) {
    $st = New-Object System.Security.Cryptography.X509Certificates.X509Store('My', $locName)
    $st.Open([System.Security.Cryptography.X509Certificates.OpenFlags]::ReadOnly)
    $found = $st.Certificates.Find([System.Security.Cryptography.X509Certificates.X509FindType]::FindByThumbprint, $thumbprint, $false)
    if ($found.Count -gt 0) {
      $cert = $found[0]
      $openedStore = $st
      break
    }
    $st.Close()
  }

  if ($null -eq $cert) {
    Write-Result @{ ok = $false; error = 'Selected USB token certificate not found. Please verify the USB token is plugged in.' }
    exit 0
  }

  try {
    $sig = $null
    $nativeErr = $null

    if (-not ('DocFlowUsbSigner' -as [type])) {
      try {
        $csCode = @'
${WINDOWS_SIGN_CSHARP}
'@
        Add-Type -TypeDefinition $csCode -ReferencedAssemblies System.Core, System.Security -ErrorAction Stop
      } catch {
        $nativeErr = $_.Exception.Message
      }
    }

    if ('DocFlowUsbSigner' -as [type]) {
      try {
        $sig = [DocFlowUsbSigner]::SignSha256Pkcs1($cert, $data, $pin)
      } catch {
        $ex = $_.Exception
        if ($ex.InnerException) { $ex = $ex.InnerException }
        $nativeErr = $ex.Message
        $isPinCancel = $false
        if ($ex.InnerException -and $ex.InnerException.ErrorCode) {
          $isPinCancel = [DocFlowUsbSigner]::IsPinOrCancelCode([int]$ex.InnerException.ErrorCode)
        }
        if ($isPinCancel -or ($nativeErr -match 'cancelled|Incorrect USB Token PIN|locked/blocked')) {
          Write-Result @{ ok = $false; error = $nativeErr; pinOrCancel = $true }
          exit 0
        }
      }
    }

    if ($null -eq $sig -or $sig.Length -eq 0) {
      try {
        $sig = Invoke-DotNetFallbackSign $cert $data $pin
      } catch {
        $fbMsg = $_.Exception.Message
        $combined = if ($nativeErr) { "$nativeErr ($fbMsg)" } else { $fbMsg }
        Write-Result @{ ok = $false; error = $combined }
        exit 0
      }
    }

    Write-Result @{ ok = $true; signatureB64 = [Convert]::ToBase64String($sig) }
  } finally {
    if ($openedStore) { try { $openedStore.Close() } catch {} }
  }
} catch {
  $msg = $_.Exception.Message
  if ($_.Exception.InnerException -and $_.Exception.InnerException.Message) {
    $msg = "$msg ($($_.Exception.InnerException.Message))"
  }
  Write-Result @{ ok = $false; error = $msg }
  exit 0
}
`;

function parseLastJsonObject(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed);
  } catch {
    const lines = trimmed.split(/\r?\n/).reverse();
    for (const line of lines) {
      const s = line.trim();
      if (s.startsWith('{') && s.endsWith('}')) {
        try {
          return JSON.parse(s);
        } catch {
          // continue scanning
        }
      }
    }
    return null;
  }
}

function getWindowsPowerShellCandidates() {
  const sysRoot = process.env.SystemRoot || 'C:\\Windows';
  const ps64 = path.join(sysRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const ps32 = path.join(sysRoot, 'SysWOW64', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const list = [];
  if (fs.existsSync(ps64)) list.push(ps64);
  else list.push('powershell.exe');
  if (fs.existsSync(ps32) && ps32.toLowerCase() !== list[0].toLowerCase()) {
    list.push(ps32);
  }
  return list;
}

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
    const parsed = parseLastJsonObject(stdout);
    if (!parsed) {
      return { ok: true, certificates: [], usbReaders: [] };
    }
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

const WINDOWS_SIGN_CMS_PS = `
param(
  [Parameter(Mandatory=$true)][string]$MetaPath,
  [Parameter(Mandatory=$true)][string]$DataPath,
  [Parameter(Mandatory=$true)][string]$OutPath
)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

function Write-Result($obj) {
  $obj | ConvertTo-Json -Compress
}

try {
  Add-Type -AssemblyName System.Security
  $meta = ([System.IO.File]::ReadAllText($MetaPath, [System.Text.Encoding]::UTF8)) | ConvertFrom-Json
  $thumbprint = ([string]$meta.thumbprint) -replace '\\s+', ''
  $pin = if ($meta.pin) { [string]$meta.pin } else { '' }
  $dataBytes = [System.IO.File]::ReadAllBytes($DataPath)

  $cert = $null
  $openedStore = $null
  foreach ($locName in @('CurrentUser', 'LocalMachine')) {
    $st = New-Object System.Security.Cryptography.X509Certificates.X509Store('My', $locName)
    $st.Open([System.Security.Cryptography.X509Certificates.OpenFlags]::ReadOnly)
    $found = $st.Certificates.Find([System.Security.Cryptography.X509Certificates.X509FindType]::FindByThumbprint, $thumbprint, $false)
    if ($found.Count -gt 0) {
      $cert = $found[0]
      $openedStore = $st
      break
    }
    $st.Close()
  }

  if ($null -eq $cert) {
    Write-Result @{ ok = $false; error = 'Selected USB token certificate not found in Windows Certificate Store. Reinsert the USB token and refresh.' }
    exit 0
  }

  try {
    if ($pin) {
      try {
        $rsaTmp = [System.Security.Cryptography.X509Certificates.RSACertificateExtensions]::GetRSAPrivateKey($cert)
        if ($rsaTmp -is [System.Security.Cryptography.RSACng]) {
          $pinBytes = [System.Text.Encoding]::Unicode.GetBytes($pin + [char]0)
          $prop = New-Object System.Security.Cryptography.CngProperty('SmartCardPin', $pinBytes, [System.Security.Cryptography.CngPropertyOptions]::None)
          $rsaTmp.Key.SetProperty($prop)
        }
        if ($rsaTmp) { try { $rsaTmp.Dispose() } catch {} }
      } catch {}
    }

    $cmsDer = $null
    $lastErr = ''
    foreach ($incOpt in @(
      [System.Security.Cryptography.X509Certificates.X509IncludeOption]::ExcludeRoot,
      [System.Security.Cryptography.X509Certificates.X509IncludeOption]::EndCertOnly
    )) {
      try {
        $contentInfo = New-Object System.Security.Cryptography.Pkcs.ContentInfo (,$dataBytes)
        $signedCms = New-Object System.Security.Cryptography.Pkcs.SignedCms ($contentInfo, $true)
        $signer = New-Object System.Security.Cryptography.Pkcs.CmsSigner ($cert)
        $signer.DigestAlgorithm = New-Object System.Security.Cryptography.Oid('2.16.840.1.101.3.4.2.1')
        $signer.IncludeOption = $incOpt
        $signer.SignedAttributes.Add((New-Object System.Security.Cryptography.Pkcs.Pkcs9SigningTime))
        $signedCms.ComputeSignature($signer, $false)
        $cmsDer = $signedCms.Encode()
        break
      } catch {
        $ex = $_.Exception
        while ($ex.InnerException) { $ex = $ex.InnerException }
        $hrHex = ('0x{0:X8}' -f ($ex.HResult -band 0xFFFFFFFF))
        $lastErr = "$($ex.Message) ($hrHex)"
        if ($hrHex -match '8010006E|80090036|800704C7') {
          Write-Result @{ ok = $false; error = 'USB Token signing was cancelled by the user.'; pinOrCancel = $true }
          exit 0
        }
        if ($hrHex -match '8010006B') {
          Write-Result @{ ok = $false; error = 'Incorrect USB Token PIN. Please verify your token PIN and try again.'; pinOrCancel = $true }
          exit 0
        }
        if ($hrHex -match '8010006C') {
          Write-Result @{ ok = $false; error = 'USB Token PIN is locked/blocked. Unlock it using your USB token manager utility.'; pinOrCancel = $true }
          exit 0
        }
      }
    }

    if ($null -eq $cmsDer -or $cmsDer.Length -eq 0) {
      Write-Result @{ ok = $false; error = $(if ($lastErr) { $lastErr } else { 'USB token failed to produce a PKCS#7 signature.' }) }
      exit 0
    }

    try {
      $verifyInfo = New-Object System.Security.Cryptography.Pkcs.ContentInfo (,$dataBytes)
      $verifyCms = New-Object System.Security.Cryptography.Pkcs.SignedCms ($verifyInfo, $true)
      $verifyCms.Decode($cmsDer)
      $verifyCms.CheckSignature($true)
    } catch {
      Write-Result @{ ok = $false; error = "Token signature verification failed: $($_.Exception.Message)" }
      exit 0
    }

    [System.IO.File]::WriteAllBytes($OutPath, $cmsDer)
    Write-Result @{ ok = $true; bytesLen = $cmsDer.Length }
  } finally {
    if ($openedStore) { try { $openedStore.Close() } catch {} }
  }
} catch {
  $ex = $_.Exception
  while ($ex.InnerException) { $ex = $ex.InnerException }
  Write-Result @{ ok = $false; error = $ex.Message }
  exit 0
}
`;

async function signCmsDetachedWindows(thumbprint, dataBytes, pin = '') {
  const cleanThumb = String(thumbprint || '').replace(/\s+/g, '');
  if (!/^[a-fA-F0-9]{20,128}$/.test(cleanThumb)) {
    throw new Error('Invalid certificate thumbprint format.');
  }
  const suffix = crypto.randomBytes(6).toString('hex');
  const tmpScript = path.join(os.tmpdir(), `docflow-cms-${suffix}.ps1`);
  const tmpMeta = path.join(os.tmpdir(), `docflow-cms-${suffix}.json`);
  const tmpData = path.join(os.tmpdir(), `docflow-cms-${suffix}.bin`);
  const tmpOut = path.join(os.tmpdir(), `docflow-cms-${suffix}.p7s`);

  try {
    fs.writeFileSync(tmpScript, WINDOWS_SIGN_CMS_PS, 'utf8');
    fs.writeFileSync(
      tmpMeta,
      JSON.stringify({ thumbprint: cleanThumb, pin: String(pin || '') }),
      { encoding: 'utf8', mode: 0o600 },
    );
    fs.writeFileSync(tmpData, Buffer.from(dataBytes));

    const psCandidates = getWindowsPowerShellCandidates();
    let lastError = 'Windows USB token PKCS#7 signing failed.';

    for (let i = 0; i < psCandidates.length; i += 1) {
      const psExe = psCandidates[i];
      const res = await runExecFile(
        psExe,
        [
          '-STA',
          '-NoProfile',
          '-WindowStyle',
          'Hidden',
          '-ExecutionPolicy',
          'Bypass',
          '-File',
          tmpScript,
          '-MetaPath',
          tmpMeta,
          '-DataPath',
          tmpData,
          '-OutPath',
          tmpOut,
        ],
        { timeout: 120000, allowNonZero: true, windowsHide: false },
      );

      const parsed = parseLastJsonObject(res.stdout);
      if (parsed && parsed.ok && fs.existsSync(tmpOut)) {
        const cmsBuf = fs.readFileSync(tmpOut);
        if (cmsBuf.length > 0) {
          return cmsBuf.toString('base64');
        }
      }

      if (parsed && parsed.error) {
        lastError = String(parsed.error);
        if (parsed.pinOrCancel) {
          throw new Error(lastError);
        }
      } else {
        const stderrClean = (res.stderr || '').trim();
        const stdoutClean = (res.stdout || '').trim();
        lastError =
          stderrClean ||
          stdoutClean ||
          `Windows USB token signing exited with code ${res.code}. Ensure your USB token driver is installed and the token is plugged in.`;
      }
    }

    throw new Error(lastError);
  } finally {
    for (const f of [tmpScript, tmpMeta, tmpData, tmpOut]) {
      try { fs.unlinkSync(f); } catch {}
    }
  }
}

async function signWindowsUsbToken(thumbprint, attrsDerB64, pin = '') {
  const cleanThumb = String(thumbprint || '').replace(/\s+/g, '');
  if (!/^[a-fA-F0-9]{20,128}$/.test(cleanThumb)) {
    throw new Error('Invalid certificate thumbprint format.');
  }
  const suffix = crypto.randomBytes(6).toString('hex');
  const tmpScript = path.join(os.tmpdir(), `docflow-sign-${suffix}.ps1`);
  const tmpPayload = path.join(os.tmpdir(), `docflow-sign-${suffix}.json`);

  try {
    fs.writeFileSync(tmpScript, WINDOWS_SIGN_PS, 'utf8');
    fs.writeFileSync(
      tmpPayload,
      JSON.stringify({ thumbprint: cleanThumb, attrsDerB64, pin: String(pin || '') }),
      { encoding: 'utf8', mode: 0o600 },
    );

    const psCandidates = getWindowsPowerShellCandidates();
    let lastError = 'USB token signing failed.';

    for (let i = 0; i < psCandidates.length; i += 1) {
      const psExe = psCandidates[i];
      const res = await runExecFile(
        psExe,
        [
          '-STA',
          '-NoProfile',
          '-WindowStyle',
          'Hidden',
          '-ExecutionPolicy',
          'Bypass',
          '-File',
          tmpScript,
          '-PayloadPath',
          tmpPayload,
        ],
        { timeout: 120000, allowNonZero: true, windowsHide: false },
      );

      const parsed = parseLastJsonObject(res.stdout);
      if (parsed && parsed.ok && parsed.signatureB64) {
        return parsed.signatureB64;
      }

      if (parsed && parsed.error) {
        lastError = String(parsed.error);
        if (parsed.pinOrCancel) {
          throw new Error(lastError);
        }
      } else {
        const stderrClean = (res.stderr || '').trim();
        const stdoutClean = (res.stdout || '').trim();
        lastError =
          stderrClean ||
          stdoutClean ||
          `Windows USB token signing helper exited with code ${res.code}. Please ensure your USB token driver is installed and the token is connected.`;
      }
    }

    throw new Error(lastError);
  } finally {
    try {
      fs.unlinkSync(tmpScript);
    } catch {
      // ignore cleanup errors
    }
    try {
      fs.unlinkSync(tmpPayload);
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

async function signCmsDetachedWithUsbToken(payload) {
  if (process.platform !== 'win32') {
    throw new Error('UNSUPPORTED_CMS_PLATFORM');
  }
  if (!payload || !payload.dataBytes || !payload.dataBytes.length) {
    throw new Error('Missing PDF ByteRange payload for CMS signing.');
  }
  return signCmsDetachedWindows(
    String(payload.thumbprint || ''),
    payload.dataBytes,
    String(payload.pin || ''),
  );
}

module.exports = {
  listUsbTokenCertificates,
  signAttrsWithUsbToken,
  signCmsDetachedWithUsbToken,
};
