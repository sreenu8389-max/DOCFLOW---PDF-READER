function getAppOrigin(): string {
  if (typeof window === 'undefined') return 'https://123pdfworld.com';
  return window.location.origin;
}

function windowsPdfRegistryBlock(): string[] {
  return [
    '# Download crisp multi-size ICO files (16..256px RGBA) into %LOCALAPPDATA%\\DocFlowReader',
    '$DownloadedAppIco = $false',
    'try {',
    '  Invoke-WebRequest -Uri "$AppUrl/docflow-app.ico" -OutFile $IconIco -UseBasicParsing',
    '  $DownloadedAppIco = (Test-Path $IconIco) -and ((Get-Item $IconIco).Length -gt 512)',
    '} catch {}',
    'if (-not $DownloadedAppIco) {',
    '  try {',
    '    Invoke-WebRequest -Uri "$AppUrl/pwa-512x512.png" -OutFile $IconPng -UseBasicParsing',
    '    Add-Type -AssemblyName System.Drawing',
    '    $bmp = [System.Drawing.Bitmap]::FromFile($IconPng)',
    '    $resized = New-Object System.Drawing.Bitmap($bmp, 256, 256)',
    '    $hIcon = $resized.GetHicon()',
    '    $icon = [System.Drawing.Icon]::FromHandle($hIcon)',
    '    $fs = New-Object System.IO.FileStream($IconIco, [System.IO.FileMode]::Create)',
    '    $icon.Save($fs)',
    '    $fs.Close()',
    '    $resized.Dispose()',
    '    $bmp.Dispose()',
    '  } catch {}',
    '}',
    '',
    '$DownloadedPdfIco = $false',
    'try {',
    '  Invoke-WebRequest -Uri "$AppUrl/pdf-file-icon.ico" -OutFile $PdfIconIco -UseBasicParsing',
    '  $DownloadedPdfIco = (Test-Path $PdfIconIco) -and ((Get-Item $PdfIconIco).Length -gt 512)',
    '} catch {}',
    'if (-not $DownloadedPdfIco) {',
    '  try {',
    '    Invoke-WebRequest -Uri "$AppUrl/pdf-file-icon-256.png" -OutFile $PdfIconPng -UseBasicParsing',
    '    Add-Type -AssemblyName System.Drawing',
    '    $bmp = [System.Drawing.Bitmap]::FromFile($PdfIconPng)',
    '    $resized = New-Object System.Drawing.Bitmap($bmp, 256, 256)',
    '    $hIcon = $resized.GetHicon()',
    '    $icon = [System.Drawing.Icon]::FromHandle($hIcon)',
    '    $fs = New-Object System.IO.FileStream($PdfIconIco, [System.IO.FileMode]::Create)',
    '    $icon.Save($fs)',
    '    $fs.Close()',
    '    $resized.Dispose()',
    '    $bmp.Dispose()',
    '  } catch {}',
    '}',
    '',
    '# Repair Chrome / Edge PWA .pdf ProgID DefaultIcon entries (fixes plain white PDF icon bug on Windows)',
    'if (Test-Path $PdfIconIco) {',
    '  $UserChoiceProgId = $null',
    '  try {',
    '    $uc = Get-ItemProperty "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\FileExts\\.pdf\\UserChoice" -ErrorAction SilentlyContinue',
    '    if ($uc) { $UserChoiceProgId = $uc.ProgId }',
    '  } catch {}',
    '',
    '  $DetectedPwaCommand = $null',
    '  $UpdatedCount = 0',
    '  $ClassesRoot = "HKCU:\\Software\\Classes"',
    '  $ClassKeys = Get-ChildItem -Path $ClassesRoot -ErrorAction SilentlyContinue',
    '  foreach ($Key in $ClassKeys) {',
    '    $Name = $Key.PSChildName',
    '    $FullKey = $Key.PSPath',
    '    $CmdPath = Join-Path $FullKey "shell\\open\\command"',
    '    $CmdVal = ""',
    '    if (Test-Path $CmdPath) {',
    '      $CmdVal = (Get-ItemProperty $CmdPath -ErrorAction SilentlyContinue)."(default)"',
    '    }',
    '    $AppKey = Join-Path $FullKey "Application"',
    '    $AppNameVal = ""',
    '    if (Test-Path $AppKey) {',
    '      $AppNameVal = (Get-ItemProperty $AppKey -ErrorAction SilentlyContinue).ApplicationName',
    '    }',
    '    $SupportsPdf = Test-Path (Join-Path $FullKey "SupportedTypes\\.pdf")',
    '    $IsDocFlowKey = ($Name -eq "DocFlow.PDF") -or ($AppNameVal -match "DocFlow|123PDFWORLD") -or ($CmdVal -match "123pdfworld\\.com|docflowpdf\\.online")',
    '    $IsUserChoicePwa = $UserChoiceProgId -and ($Name -eq $UserChoiceProgId) -and (($CmdVal -match "pwa_launcher|msedge_proxy|--app-id|docflow|123pdfworld") -or ($Name -match "_crx_|pwa_launcher|msedge_proxy"))',
    '    $IsCrxPdfHandler = ($Name -match "_crx_") -and $SupportsPdf -and (($AppNameVal -match "DocFlow|123PDFWORLD") -or ($Name -eq $UserChoiceProgId))',
    '    if ($IsDocFlowKey -or $IsUserChoicePwa -or $IsCrxPdfHandler) {',
    '      if ($CmdVal -and ($CmdVal -match "--app-id=" -or $CmdVal -match "pwa_launcher|msedge_proxy") -and -not $DetectedPwaCommand) {',
    '        $DetectedPwaCommand = $CmdVal',
    '      }',
    '      $DefIconKey = Join-Path $FullKey "DefaultIcon"',
    '      New-Item -Path $DefIconKey -Force | Out-Null',
    '      Set-ItemProperty -Path $DefIconKey -Name "(default)" -Value "$PdfIconIco,0"',
    '      New-Item -Path $AppKey -Force | Out-Null',
    '      Set-ItemProperty -Path $AppKey -Name "ApplicationIcon" -Value "$PdfIconIco,0"',
    '      $UpdatedCount++',
    '    }',
    '  }',
    '',
    '  if ($UserChoiceProgId -and ($UserChoiceProgId -match "^Applications\\\\(chrome_pwa_launcher|msedge_proxy)\\.exe$")) {',
    '    $AppProgKey = Join-Path $ClassesRoot $UserChoiceProgId',
    '    $DefIconKey = Join-Path $AppProgKey "DefaultIcon"',
    '    New-Item -Path $DefIconKey -Force | Out-Null',
    '    Set-ItemProperty -Path $DefIconKey -Name "(default)" -Value "$PdfIconIco,0"',
    '    $UpdatedCount++',
    '  }',
    '',
    '  # Register clean DocFlow.PDF ProgID pointing directly to Standalone Offline Reader (/?mode=reader)',
    '  $DocFlowProgKey = Join-Path $ClassesRoot "DocFlow.PDF"',
    '  New-Item -Path $DocFlowProgKey -Force | Out-Null',
    '  Set-ItemProperty -Path $DocFlowProgKey -Name "(default)" -Value "123PDFWORLD PDF Document"',
    '  New-Item -Path (Join-Path $DocFlowProgKey "DefaultIcon") -Force | Out-Null',
    '  Set-ItemProperty -Path (Join-Path $DocFlowProgKey "DefaultIcon") -Name "(default)" -Value "$PdfIconIco,0"',
    '  New-Item -Path (Join-Path $DocFlowProgKey "Application") -Force | Out-Null',
    '  Set-ItemProperty -Path (Join-Path $DocFlowProgKey "Application") -Name "ApplicationName" -Value "123PDFWORLD Reader"',
    '  Set-ItemProperty -Path (Join-Path $DocFlowProgKey "Application") -Name "ApplicationIcon" -Value "$PdfIconIco,0"',
    '  New-Item -Path (Join-Path $DocFlowProgKey "SupportedTypes") -Force | Out-Null',
    '  New-ItemProperty -Path (Join-Path $DocFlowProgKey "SupportedTypes") -Name ".pdf" -Value "" -PropertyType String -Force | Out-Null',
    '  $OpenCmd = if ($DetectedPwaCommand) { $DetectedPwaCommand } elseif ($BrowserExe) { "`"$BrowserExe`" --app=$AppUrl/?mode=reader --user-data-dir=`"$ProfileDir`" --class=DocFlowReader `"%1`"" } else { $null }',
    '  if ($OpenCmd) {',
    '    New-Item -Path (Join-Path $DocFlowProgKey "shell\\open\\command") -Force | Out-Null',
    '    Set-ItemProperty -Path (Join-Path $DocFlowProgKey "shell\\open\\command") -Name "(default)" -Value $OpenCmd',
    '  }',
    '  $PdfExtProgids = Join-Path $ClassesRoot ".pdf\\OpenWithProgids"',
    '  New-Item -Path $PdfExtProgids -Force | Out-Null',
    '  New-ItemProperty -Path $PdfExtProgids -Name "DocFlow.PDF" -Value "" -PropertyType String -Force | Out-Null',
    '',
    '  # Notify Windows Explorer immediately to refresh .pdf file icons',
    '  try {',
    '    Add-Type -TypeDefinition @"',
    'using System;',
    'using System.Runtime.InteropServices;',
    'public class DocFlowShellNotify {',
    '  [DllImport("shell32.dll", CharSet = CharSet.Auto, SetLastError = true)]',
    '  public static extern void SHChangeNotify(int wEventId, uint uFlags, IntPtr dwItem1, IntPtr dwItem2);',
    '}',
    '"@ -ErrorAction SilentlyContinue',
    '    [DocFlowShellNotify]::SHChangeNotify(0x08000000, 0x0000, [IntPtr]::Zero, [IntPtr]::Zero)',
    '  } catch {}',
    '  Start-Process -FilePath "ie4uinit.exe" -ArgumentList "-show" -WindowStyle Hidden -ErrorAction SilentlyContinue',
    '  Start-Process -FilePath "ie4uinit.exe" -ArgumentList "-ClearIconCache" -WindowStyle Hidden -ErrorAction SilentlyContinue',
    '  Write-Host "Applied DocFlow PDF file icon to $UpdatedCount existing association(s) + DocFlow.PDF." -ForegroundColor Green',
    '}',
  ];
}

/**
 * Local loopback-only (127.0.0.1:47219) Windows USB DSC Token Bridge script.
 * Auto-detects plugged-in USB DSC tokens (ePass2003, ProxKey, Watchdata, SafeNet, YubiKey, Smart Card)
 * via Windows CryptoAPI / CNG Certificate Store and signs CMS SignedAttributes on the hardware token.
 */
function windowsUsbBridgePs1Content(): string {
  return [
    '# DocFlow Local USB DSC Token Bridge (127.0.0.1:47219 - Loopback Only)',
    '$ErrorActionPreference = "Stop"',
    'Add-Type -AssemblyName System.Security',
    '',
    '$Prefix = "http://127.0.0.1:47219/"',
    '$Listener = New-Object System.Net.HttpListener',
    '$Listener.Prefixes.Add($Prefix)',
    'try {',
    '  $Listener.Start()',
    '} catch {',
    '  # Another instance may already be listening on 127.0.0.1:47219',
    '  exit 0',
    '}',
    '',
    'function Parse-DnField([string]$dn, [string]$field) {',
    '  if (-not $dn) { return "" }',
    '  $m = [regex]::Match($dn, "(?:^|,\\s*)" + $field + "=([^,]+)", "IgnoreCase")',
    '  if ($m.Success) { return $m.Groups[1].Value.Trim().Trim([char]34) }',
    '  return ""',
    '}',
    '',
    'function Set-CorsHeaders($ctx) {',
    '  $origin = $ctx.Request.Headers["Origin"]',
    '  if ($origin -and ($origin -match "^https?://(127\\.0\\.0\\.1|localhost)(:\\d+)?$|^https://(www\\.)?(123pdfworld\\.com|docflowpdf\\.online)$|^https://[a-z0-9-]+\\.(run\\.app|web\\.app|firebaseapp\\.com)$")) {',
    '    $ctx.Response.Headers["Access-Control-Allow-Origin"] = $origin',
    '  } else {',
    '    $ctx.Response.Headers["Access-Control-Allow-Origin"] = "https://123pdfworld.com"',
    '  }',
    '  $ctx.Response.Headers["Vary"] = "Origin"',
    '  $ctx.Response.Headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"',
    '  $ctx.Response.Headers["Access-Control-Allow-Headers"] = "Content-Type, Access-Control-Request-Private-Network"',
    '  $ctx.Response.Headers["Access-Control-Allow-Private-Network"] = "true"',
    '  $ctx.Response.Headers["Cache-Control"] = "no-store"',
    '}',
    '',
    'function Write-Json($ctx, $obj, [int]$status = 200) {',
    '  $json = $obj | ConvertTo-Json -Depth 6 -Compress',
    '  $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)',
    '  $ctx.Response.StatusCode = $status',
    '  $ctx.Response.ContentType = "application/json; charset=utf-8"',
    '  $ctx.Response.ContentLength64 = $bytes.Length',
    '  $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)',
    '  $ctx.Response.OutputStream.Close()',
    '}',
    '',
    'function Get-UsbTokenSnapshot {',
    '  $readers = New-Object System.Collections.ArrayList',
    '  try {',
    '    $pnp = Get-CimInstance Win32_PnPEntity -Filter "Status=\'OK\' AND (PNPClass=\'SmartCard\' OR PNPClass=\'SmartCardReader\')" -ErrorAction SilentlyContinue',
    '    foreach ($d in $pnp) {',
    '      [void]$readers.Add(@{ name = [string]$d.Name; vendor = [string]$d.Manufacturer })',
    '    }',
    '  } catch {}',
    '',
    '  $certs = New-Object System.Collections.ArrayList',
    '  $store = New-Object System.Security.Cryptography.X509Certificates.X509Store("My", "CurrentUser")',
    '  try {',
    '    $store.Open([System.Security.Cryptography.X509Certificates.OpenFlags]::ReadOnly)',
    '    $sha = [System.Security.Cryptography.SHA256]::Create()',
    '    foreach ($c in $store.Certificates) {',
    '      if (-not $c.HasPrivateKey) { continue }',
    '      $isHw = $false',
    '      $providerName = "Windows Certificate Store"',
    '      $tokenLabel = "Personal Certificate"',
    '      try {',
    '        $rsa = [System.Security.Cryptography.X509Certificates.RSACertificateExtensions]::GetRSAPrivateKey($c)',
    '        if ($rsa -is [System.Security.Cryptography.RSACng]) {',
    '          $prov = [string]$rsa.Key.Provider.Provider',
    '          if ($prov) { $providerName = $prov }',
    '          if ($prov -match "Smart Card|ePass|ProxKey|Watchdata|SafeNet|eToken|Gemalto|EnterSafe|TrustKey|Yubi|Hardware|USB") {',
    '            $isHw = $true',
    '            $tokenLabel = $prov',
    '          }',
    '        } elseif ($rsa -is [System.Security.Cryptography.RSACryptoServiceProvider]) {',
    '          $info = $rsa.CspKeyContainerInfo',
    '          if ($info.ProviderName) { $providerName = [string]$info.ProviderName }',
    '          if ($info.HardwareDevice -or $info.Removable -or ($providerName -match "Smart Card|ePass|ProxKey|Watchdata|SafeNet|eToken|Gemalto|EnterSafe|TrustKey|USB")) {',
    '            $isHw = $true',
    '            $tokenLabel = $providerName',
    '          }',
    '        }',
    '      } catch {}',
    '      $fpBytes = $sha.ComputeHash($c.RawData)',
    '      $fpHex = (($fpBytes | ForEach-Object { $_.ToString("X2") }) -join ":")',
    '      $cn = Parse-DnField $c.Subject "CN"',
    '      if (-not $cn) { $cn = $c.GetNameInfo([System.Security.Cryptography.X509Certificates.X509NameType]::SimpleName, $false) }',
    '      $issuerCn = Parse-DnField $c.Issuer "CN"',
    '      if (-not $issuerCn) { $issuerCn = $c.Issuer }',
    '      [void]$certs.Add(@{',
    '        thumbprint = [string]$c.Thumbprint',
    '        commonName = [string]$cn',
    '        email = (Parse-DnField $c.Subject "E")',
    '        organization = (Parse-DnField $c.Subject "O")',
    '        country = (Parse-DnField $c.Subject "C")',
    '        issuerName = [string]$issuerCn',
    '        serialHex = [string]$c.SerialNumber',
    '        fingerprintSha256 = $fpHex',
    '        validFromIso = $c.NotBefore.ToUniversalTime().ToString("o")',
    '        validToIso = $c.NotAfter.ToUniversalTime().ToString("o")',
    '        tokenLabel = $tokenLabel',
    '        providerName = $providerName',
    '        isHardwareToken = [bool]$isHw',
    '        certDerB64 = [Convert]::ToBase64String($c.RawData)',
    '      })',
    '    }',
    '  } finally {',
    '    $store.Close()',
    '  }',
    '  return @{ ok = $true; certificates = @($certs); usbReaders = @($readers) }',
    '}',
    '',
    'while ($Listener.IsListening) {',
    '  try {',
    '    $ctx = $Listener.GetContext()',
    '    Set-CorsHeaders $ctx',
    '    $method = $ctx.Request.HttpMethod',
    '    $path = $ctx.Request.Url.AbsolutePath',
    '',
    '    if ($method -eq "OPTIONS") {',
    '      $ctx.Response.StatusCode = 204',
    '      $ctx.Response.OutputStream.Close()',
    '      continue',
    '    }',
    '',
    '    if ($method -eq "GET" -and $path -eq "/status") {',
    '      Write-Json $ctx @{ ok = $true; service = "docflow-usb-bridge"; version = "1.1.0"; platform = "windows" }',
    '      continue',
    '    }',
    '',
    '    if ($method -eq "GET" -and $path -eq "/certificates") {',
    '      $snap = Get-UsbTokenSnapshot',
    '      Write-Json $ctx $snap',
    '      continue',
    '    }',
    '',
    '    if ($method -eq "POST" -and $path -eq "/sign-raw") {',
    '      $reader = New-Object System.IO.StreamReader($ctx.Request.InputStream, [System.Text.Encoding]::UTF8)',
    '      $rawBody = $reader.ReadToEnd()',
    '      $reader.Close()',
    '      $payload = $rawBody | ConvertFrom-Json',
    '      $thumb = [string]$payload.thumbprint',
    '      $rawB64 = if ($payload.dataB64) { [string]$payload.dataB64 } else { [string]$payload.attrsDerB64 }',
    '      $dataBytes = [Convert]::FromBase64String($rawB64)',
    '      $pin = [string]$payload.pin',
    '',
    '      $store = New-Object System.Security.Cryptography.X509Certificates.X509Store("My", "CurrentUser")',
    '      $store.Open([System.Security.Cryptography.X509Certificates.OpenFlags]::ReadOnly)',
    '      try {',
    '        $found = $store.Certificates.Find([System.Security.Cryptography.X509Certificates.X509FindType]::FindByThumbprint, $thumb, $false)',
    '        if ($found.Count -eq 0) {',
    '          Write-Json $ctx @{ ok = $false; error = "Selected USB token certificate is no longer connected." } 404',
    '          continue',
    '        }',
    '        $cert = $found[0]',
    '        $rsa = [System.Security.Cryptography.X509Certificates.RSACertificateExtensions]::GetRSAPrivateKey($cert)',
    '        if (-not $rsa -and $cert.PrivateKey) {',
    '          $rsa = $cert.PrivateKey',
    '        }',
    '        if (-not $rsa) {',
    '          Write-Json $ctx @{ ok = $false; error = "No RSA private key available on this USB token certificate." } 400',
    '          continue',
    '        }',
    '        if ($pin -and ($rsa -is [System.Security.Cryptography.RSACng])) {',
    '          try {',
    '            $pinBytes = [System.Text.Encoding]::Unicode.GetBytes($pin + [char]0)',
    '            $prop = New-Object System.Security.Cryptography.CngProperty("SmartCardPin", $pinBytes, [System.Security.Cryptography.CngPropertyOptions]::None)',
    '            $rsa.Key.SetProperty($prop)',
    '          } catch {}',
    '        }',
    '        $sig = $rsa.SignData($dataBytes, [System.Security.Cryptography.HashAlgorithmName]::SHA256, [System.Security.Cryptography.RSASignaturePadding]::Pkcs1)',
    '        Write-Json $ctx @{ ok = $true; signatureB64 = [Convert]::ToBase64String($sig) }',
    '      } catch {',
    '        Write-Json $ctx @{ ok = $false; error = $_.Exception.Message } 500',
    '      } finally {',
    '        $store.Close()',
    '      }',
    '      continue',
    '    }',
    '',
    '    Write-Json $ctx @{ ok = $false; error = "Not found" } 404',
    '  } catch {',
    '    try { $ctx.Response.Close() } catch {}',
    '  }',
    '}',
  ].join('\r\n');
}

function windowsInstallUsbBridgeBlock(): string[] {
  const bridgeB64 =
    typeof btoa === 'function'
      ? btoa(unescape(encodeURIComponent(windowsUsbBridgePs1Content())))
      : '';
  return [
    '# Install & start lightweight Local USB DSC Token Bridge (127.0.0.1:47219, auto-detects plugged-in USB tokens)',
    '$BridgeScript = Join-Path $InstallDir "docflow-usb-bridge.ps1"',
    '$BridgeLauncher = Join-Path $InstallDir "start-usb-bridge.vbs"',
    `$BridgeB64 = "${bridgeB64}"`,
    '[IO.File]::WriteAllBytes($BridgeScript, [Convert]::FromBase64String($BridgeB64))',
    '',
    '$VbsContent = "Set sh = CreateObject(""WScript.Shell"")" + [Environment]::NewLine + "sh.Run ""powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File """"" + $BridgeScript + """"""", 0, False"',
    '[IO.File]::WriteAllText($BridgeLauncher, $VbsContent, [Text.Encoding]::ASCII)',
    '',
    '# Register auto-start on Windows sign-in (HKCU Run, no admin required)',
    '$RunKey = "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run"',
    'New-Item -Path $RunKey -Force | Out-Null',
    'Set-ItemProperty -Path $RunKey -Name "DocFlowUsbTokenBridge" -Value "wscript.exe `"$BridgeLauncher`""',
    '',
    '# Start bridge silently right now',
    'Start-Process -FilePath "wscript.exe" -ArgumentList "`"$BridgeLauncher`"" -WindowStyle Hidden',
    'Write-Host "DocFlow USB DSC Token Auto-Detect Service started on http://127.0.0.1:47219." -ForegroundColor Green',
  ];
}

/**
 * Standalone Offline PDF Reader Installer for Windows (Reader-only, no full-app offline caching of other services).
 * Includes crisp .pdf file icons + automatic USB DSC Token detection service.
 */
export function buildWindowsReaderInstallerScript(appUrl = getAppOrigin()): string {
  const safeUrl = appUrl.replace(/"/g, '').replace(/'/g, '');
  const lines = [
    '@echo off',
    'setlocal',
    'set "DOCFLOW_SELF=%~f0"',
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "$m = \'###DOCFLOW_\' + \'PS_START###\'; $raw = Get-Content -LiteralPath $env:DOCFLOW_SELF -Raw; $code = $raw.Substring($raw.IndexOf($m) + $m.Length); & ([scriptblock]::Create($code))"',
    'if errorlevel 1 pause',
    'exit /b %errorlevel%',
    '###DOCFLOW_PS_START###',
    '# DocFlow Standalone Offline PDF Reader Installer for Windows (10 / 11)',
    '# Installs ONLY the lightweight Offline PDF Reader (View, Highlight, Lock, eSign, Certificate & USB Token Sign)',
    '$ErrorActionPreference = "Stop"',
    '$AppName = "123PDFWORLD Reader"',
    `$AppUrl = "${safeUrl}"`,
    '$ReaderUrl = "$AppUrl/?mode=reader"',
    '$InstallDir = Join-Path $env:LOCALAPPDATA "DocFlowReader"',
    '$ProfileDir = Join-Path $InstallDir "Profile"',
    '$IconPng = Join-Path $InstallDir "docflow.png"',
    '$IconIco = Join-Path $InstallDir "docflow.ico"',
    '$PdfIconPng = Join-Path $InstallDir "docflow-pdf.png"',
    '$PdfIconIco = Join-Path $InstallDir "docflow-pdf.ico"',
    '',
    'Write-Host "Installing $AppName (Standalone Offline Reader + USB DSC Token Auto-Detect)..." -ForegroundColor Cyan',
    'New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null',
    'New-Item -ItemType Directory -Force -Path $ProfileDir | Out-Null',
    '',
    '# Locate Chromium-based browser (Microsoft Edge, Google Chrome, or Brave)',
    '$Candidates = @(',
    '  "$env:ProgramFiles(x86)\\Microsoft\\Edge\\Application\\msedge.exe",',
    '  "$env:ProgramFiles\\Microsoft\\Edge\\Application\\msedge.exe",',
    '  "$env:ProgramFiles\\Google\\Chrome\\Application\\chrome.exe",',
    '  "$env:ProgramFiles(x86)\\Google\\Chrome\\Application\\chrome.exe",',
    '  "$env:LOCALAPPDATA\\Google\\Chrome\\Application\\chrome.exe",',
    '  "$env:ProgramFiles\\BraveSoftware\\Brave-Browser\\Application\\brave.exe",',
    '  "$env:LOCALAPPDATA\\BraveSoftware\\Brave-Browser\\Application\\brave.exe"',
    ')',
    '',
    '$BrowserExe = $Candidates | Where-Object { Test-Path $_ } | Select-Object -First 1',
    'if (-not $BrowserExe) {',
    '  Write-Host "Microsoft Edge, Google Chrome, or Brave is required to run 123PDFWORLD Reader in standalone offline window mode." -ForegroundColor Red',
    '  exit 1',
    '}',
    '',
    ...windowsPdfRegistryBlock(),
    '',
    ...windowsInstallUsbBridgeBlock(),
    '',
    '$Arguments = "--app=$ReaderUrl --user-data-dir=`"$ProfileDir`" --class=DocFlowReader"',
    '$WshShell = New-Object -ComObject WScript.Shell',
    '',
    '# 1. Start Menu Shortcut',
    '$StartMenuPath = Join-Path $env:APPDATA "Microsoft\\Windows\\Start Menu\\Programs\\123PDFWORLD Reader.lnk"',
    '$StartShortcut = $WshShell.CreateShortcut($StartMenuPath)',
    '$StartShortcut.TargetPath = $BrowserExe',
    '$StartShortcut.Arguments = $Arguments',
    '$StartShortcut.WorkingDirectory = $InstallDir',
    '$StartShortcut.Description = "123PDFWORLD Standalone Offline PDF Reader (View, Highlight, Lock, eSign, Certificate & USB Token Sign)"',
    'if (Test-Path $IconIco) { $StartShortcut.IconLocation = "$IconIco,0" }',
    '$StartShortcut.Save()',
    '',
    '# 2. Desktop Shortcut',
    '$DesktopPath = Join-Path ([Environment]::GetFolderPath("Desktop")) "123PDFWORLD Reader.lnk"',
    '$DesktopShortcut = $WshShell.CreateShortcut($DesktopPath)',
    '$DesktopShortcut.TargetPath = $BrowserExe',
    '$DesktopShortcut.Arguments = $Arguments',
    '$DesktopShortcut.WorkingDirectory = $InstallDir',
    '$DesktopShortcut.Description = "123PDFWORLD Standalone Offline PDF Reader (View, Highlight, Lock, eSign, Certificate & USB Token Sign)"',
    'if (Test-Path $IconIco) { $DesktopShortcut.IconLocation = "$IconIco,0" }',
    '$DesktopShortcut.Save()',
    '',
    'Write-Host ""',
    'Write-Host "123PDFWORLD Standalone Offline PDF Reader + USB DSC Token Auto-Detect are ready!" -ForegroundColor Green',
    'Write-Host "Plug in any USB DSC token (ePass2003, ProxKey, Watchdata, SafeNet, YubiKey) and 123PDFWORLD Reader will auto-detect its certificates." -ForegroundColor Cyan',
    'Start-Process -FilePath $BrowserExe -ArgumentList $Arguments',
    '',
  ];
  return lines.join('\r\n');
}

export function buildWindowsUsbBridgeScript(): string {
  const lines = [
    '@echo off',
    'setlocal',
    'set "DOCFLOW_SELF=%~f0"',
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "$m = \'###DOCFLOW_\' + \'PS_START###\'; $raw = Get-Content -LiteralPath $env:DOCFLOW_SELF -Raw; $code = $raw.Substring($raw.IndexOf($m) + $m.Length); & ([scriptblock]::Create($code))"',
    'pause',
    'exit /b %errorlevel%',
    '###DOCFLOW_PS_START###',
    '# DocFlow USB DSC Token Auto-Detect Service Installer for Windows (No Admin Required)',
    '$ErrorActionPreference = "Stop"',
    '$InstallDir = Join-Path $env:LOCALAPPDATA "DocFlowReader"',
    'New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null',
    'Write-Host "Enabling DocFlow USB DSC Token Auto-Detect Service (127.0.0.1:47219)..." -ForegroundColor Cyan',
    ...windowsInstallUsbBridgeBlock(),
    'Write-Host ""',
    'Write-Host "Done! Return to DocFlow PDF Reader and plug in your USB DSC token — certificates will appear automatically." -ForegroundColor Green',
    '',
  ];
  return lines.join('\r\n');
}

export function buildWindowsPdfIconFixScript(appUrl = getAppOrigin()): string {
  const safeUrl = appUrl.replace(/"/g, '').replace(/'/g, '');
  const lines = [
    '@echo off',
    'setlocal',
    'set "DOCFLOW_SELF=%~f0"',
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "$m = \'###DOCFLOW_\' + \'PS_START###\'; $raw = Get-Content -LiteralPath $env:DOCFLOW_SELF -Raw; $code = $raw.Substring($raw.IndexOf($m) + $m.Length); & ([scriptblock]::Create($code))"',
    'pause',
    'exit /b %errorlevel%',
    '###DOCFLOW_PS_START###',
    '# DocFlow Windows PDF File Icon Repair Tool (No Admin Required)',
    '$ErrorActionPreference = "Stop"',
    `$AppUrl = "${safeUrl}"`,
    '$InstallDir = Join-Path $env:LOCALAPPDATA "DocFlowReader"',
    '$ProfileDir = Join-Path $InstallDir "Profile"',
    '$IconPng = Join-Path $InstallDir "docflow.png"',
    '$IconIco = Join-Path $InstallDir "docflow.ico"',
    '$PdfIconPng = Join-Path $InstallDir "docflow-pdf.png"',
    '$PdfIconIco = Join-Path $InstallDir "docflow-pdf.ico"',
    'New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null',
    '$Candidates = @(',
    '  "$env:ProgramFiles(x86)\\Microsoft\\Edge\\Application\\msedge.exe",',
    '  "$env:ProgramFiles\\Microsoft\\Edge\\Application\\msedge.exe",',
    '  "$env:ProgramFiles\\Google\\Chrome\\Application\\chrome.exe",',
    '  "$env:ProgramFiles(x86)\\Google\\Chrome\\Application\\chrome.exe",',
    '  "$env:LOCALAPPDATA\\Google\\Chrome\\Application\\chrome.exe",',
    '  "$env:ProgramFiles\\BraveSoftware\\Brave-Browser\\Application\\brave.exe"',
    ')',
    '$BrowserExe = $Candidates | Where-Object { Test-Path $_ } | Select-Object -First 1',
    'Write-Host "Fixing DocFlow .pdf file icons in Windows Registry..." -ForegroundColor Cyan',
    ...windowsPdfRegistryBlock(),
    'Write-Host ""',
    'Write-Host "Done! If File Explorer still caches an old thumbnail, choose Open with -> Choose another app -> DocFlow PDF Document -> Always." -ForegroundColor Green',
    '',
  ];
  return lines.join('\r\n');
}

function linuxUsbBridgePyContent(): string {
  return `#!/usr/bin/env python3
"""DocFlow Local USB DSC Token Bridge for Linux (127.0.0.1:47219 - Loopback Only).
Auto-detects connected PKCS#11 USB DSC tokens (ePass2003, ProxKey, SafeNet, YubiKey, OpenSC)
and signs PDF CMS SignedAttributes using the hardware token's private key.
"""
import base64
import hashlib
import json
import os
import re
import shutil
import subprocess
import tempfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ALLOWED_ORIGIN_RE = re.compile(
    r"^https?://(127\\.0\\.0\\.1|localhost)(:\\d+)?$|^https://(www\\.)?(123pdfworld\\.com|docflowpdf\\.online)$|^https://[a-z0-9-]+\\.(run\\.app|web\\.app|firebaseapp\\.com)$"
)

PKCS11_CANDIDATES = [
    "/usr/lib/x86_64-linux-gnu/opensc-pkcs11.so",
    "/usr/lib/x86_64-linux-gnu/pkcs11/opensc-pkcs11.so",
    "/usr/lib/aarch64-linux-gnu/opensc-pkcs11.so",
    "/usr/lib64/opensc-pkcs11.so",
    "/usr/lib/opensc-pkcs11.so",
    "/usr/lib/libeToken.so",
    "/usr/lib64/libeToken.so",
    "/usr/lib/WatchData/ProxKey/lib/libwdpkcs_SignatureP11.so",
    "/usr/lib/WatchData/ProxKey/lib/libwdpkcs.so",
    "/usr/lib/libwdpkcs.so",
    "/usr/lib/libcastle.so.1.0.0",
    "/usr/lib/x86_64-linux-gnu/p11-kit-proxy.so",
    "/usr/lib64/p11-kit-proxy.so",
]

def find_pkcs11_modules():
    return [m for m in PKCS11_CANDIDATES if os.path.exists(m)]

def parse_dn(dn_str, field):
    m = re.search(r"(?:^|[,/])\\s*" + field + r"\\s*=\\s*([^,/]+)", dn_str or "", re.IGNORECASE)
    return m.group(1).strip() if m else ""

def parse_cert_der(der_bytes):
    fp = ":".join(f"{b:02X}" for b in hashlib.sha256(der_bytes).digest())
    thumb = hashlib.sha1(der_bytes).hexdigest().upper()
    info = {
        "thumbprint": thumb,
        "fingerprintSha256": fp,
        "commonName": "USB Token Signer",
        "email": "",
        "organization": "",
        "country": "",
        "issuerName": "Hardware DSC CA",
        "serialHex": "",
        "validFromIso": "",
        "validToIso": "",
        "certDerB64": base64.b64encode(der_bytes).decode("ascii"),
    }
    if not shutil.which("openssl"):
        return info
    try:
        proc = subprocess.run(
            ["openssl", "x509", "-inform", "DER", "-noout", "-subject", "-issuer", "-serial", "-dates"],
            input=der_bytes,
            capture_output=True,
            timeout=5,
        )
        out = proc.stdout.decode("utf-8", errors="ignore")
        for line in out.splitlines():
            if line.startswith("subject="):
                subj = line[len("subject="):].strip()
                info["commonName"] = parse_dn(subj, "CN") or info["commonName"]
                info["email"] = parse_dn(subj, "emailAddress") or parse_dn(subj, "E")
                info["organization"] = parse_dn(subj, "O")
                info["country"] = parse_dn(subj, "C")
            elif line.startswith("issuer="):
                iss = line[len("issuer="):].strip()
                info["issuerName"] = parse_dn(iss, "CN") or iss
            elif line.startswith("serial="):
                info["serialHex"] = line[len("serial="):].strip()
            elif line.startswith("notBefore="):
                info["validFromIso"] = line[len("notBefore="):].strip()
            elif line.startswith("notAfter="):
                info["validToIso"] = line[len("notAfter="):].strip()
    except Exception:
        pass
    return info

def list_usb_tokens_and_certs():
    readers = []
    certs = []
    if not shutil.which("pkcs11-tool"):
        return {"ok": True, "certificates": certs, "usbReaders": readers}
    seen_thumbs = set()
    for mod in find_pkcs11_modules():
        try:
            slots_out = subprocess.run(
                ["pkcs11-tool", "--module", mod, "--list-slots"],
                capture_output=True,
                text=True,
                timeout=5,
            ).stdout
        except Exception:
            continue
        current_slot = None
        current_reader = ""
        current_label = ""
        for line in slots_out.splitlines():
            sm = re.match(r"Slot\\s+(\\d+)\\s+\\(0x[0-9a-fA-F]+\\):\\s*(.+)", line.strip())
            if sm:
                current_slot = sm.group(1)
                current_reader = sm.group(2).strip()
                current_label = ""
            elif "token label" in line and ":" in line:
                current_label = line.split(":", 1)[1].strip()
                if current_slot is not None and current_label:
                    readers.append({"name": current_reader or current_label, "vendor": current_label})
                    try:
                        objs = subprocess.run(
                            ["pkcs11-tool", "--module", mod, "--slot", current_slot, "--list-objects", "--type", "cert"],
                            capture_output=True,
                            text=True,
                            timeout=5,
                        ).stdout
                        for key_id in re.findall(r"ID:\\s*([0-9a-fA-F]+)", objs):
                            der = subprocess.run(
                                ["pkcs11-tool", "--module", mod, "--slot", current_slot, "--read-object", "--type", "cert", "--id", key_id],
                                capture_output=True,
                                timeout=5,
                            ).stdout
                            if not der:
                                continue
                            parsed = parse_cert_der(der)
                            if parsed["thumbprint"] in seen_thumbs:
                                continue
                            seen_thumbs.add(parsed["thumbprint"])
                            parsed["tokenLabel"] = current_label
                            parsed["providerName"] = os.path.basename(mod)
                            parsed["isHardwareToken"] = True
                            parsed["slotId"] = f"{mod}::{current_slot}"
                            parsed["keyId"] = key_id
                            certs.append(parsed)
                    except Exception:
                        pass
    return {"ok": True, "certificates": certs, "usbReaders": readers}

class Handler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        return

    def _cors(self):
        origin = self.headers.get("Origin", "")
        if origin and ALLOWED_ORIGIN_RE.match(origin):
            self.send_header("Access-Control-Allow-Origin", origin)
        else:
            self.send_header("Access-Control-Allow-Origin", "https://123pdfworld.com")
        self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Access-Control-Request-Private-Network")
        self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Cache-Control", "no-store")

    def _json(self, obj, code=200):
        body = json.dumps(obj).encode("utf-8")
        self.send_response(code)
        self._cors()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self):
        if self.path == "/status":
            self._json({"ok": True, "service": "docflow-usb-bridge", "version": "1.1.0", "platform": "linux"})
        elif self.path == "/certificates":
            self._json(list_usb_tokens_and_certs())
        else:
            self._json({"ok": False, "error": "Not found"}, 404)

    def do_POST(self):
        if self.path != "/sign-raw":
            self._json({"ok": False, "error": "Not found"}, 404)
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            payload = json.loads(self.rfile.read(length).decode("utf-8"))
            data_bytes = base64.b64decode(payload.get("dataB64") or payload.get("attrsDerB64") or "")
            pin = payload.get("pin", "")
            slot_spec = payload.get("slotId", "")
            key_id = payload.get("keyId", "")
            if "::" not in slot_spec or not key_id:
                self._json({"ok": False, "error": "Missing PKCS#11 slot/key metadata for USB token."}, 400)
                return
            mod, slot_num = slot_spec.split("::", 1)
            if not pin:
                self._json({"ok": False, "error": "Enter your USB Token PIN to sign on Linux."}, 400)
                return
            with tempfile.NamedTemporaryFile(delete=False) as fin, tempfile.NamedTemporaryFile(delete=False) as fout:
                in_path, out_path = fin.name, fout.name
                fin.write(data_bytes)
            try:
                res = subprocess.run(
                    [
                        "pkcs11-tool", "--module", mod, "--slot", slot_num,
                        "--id", key_id, "--login", "--pin", pin,
                        "--sign", "--mechanism", "SHA256-RSA-PKCS",
                        "-i", in_path, "-o", out_path,
                    ],
                    capture_output=True,
                    text=True,
                    timeout=20,
                )
                if res.returncode != 0:
                    self._json({"ok": False, "error": (res.stderr or res.stdout or "USB token signing failed").strip()}, 400)
                    return
                with open(out_path, "rb") as f:
                    sig_bytes = f.read()
                self._json({"ok": True, "signatureB64": base64.b64encode(sig_bytes).decode("ascii")})
            finally:
                for p in (in_path, out_path):
                    try:
                        os.unlink(p)
                    except OSError:
                        pass
        except Exception as exc:
            self._json({"ok": False, "error": str(exc)}, 500)

if __name__ == "__main__":
    try:
        srv = ThreadingHTTPServer(("127.0.0.1", 47219), Handler)
        srv.serve_forever()
    except OSError:
        pass
`;
}

/**
 * Standalone Offline PDF Reader Installer for Linux (Reader-only + USB DSC Token Auto-Detect Bridge).
 */
export function buildLinuxReaderInstallerScript(appUrl = getAppOrigin()): string {
  const safeUrl = appUrl.replace(/"/g, '').replace(/'/g, '');
  const pyBridge = linuxUsbBridgePyContent();
  return `#!/usr/bin/env bash
# DocFlow Standalone Offline PDF Reader Installer for Linux (Reader-Only + USB DSC Token Auto-Detect)
# Usage: chmod +x install-docflow-reader-linux.sh && ./install-docflow-reader-linux.sh

set -euo pipefail

APP_NAME="123PDFWORLD Reader"
APP_ID="docflow-reader"
APP_URL="${safeUrl}"
READER_URL="$APP_URL/?mode=reader"
DATA_DIR="$HOME/.local/share/docflow-reader"
PROFILE_DIR="$DATA_DIR/profile"
BRIDGE_SCRIPT="$DATA_DIR/docflow-usb-bridge.py"
AUTOSTART_DIR="$HOME/.config/autostart"
ICON_DIR="$HOME/.local/share/icons/hicolor/512x512/apps"
MIME_ICON_DIR="$HOME/.local/share/icons/hicolor/256x256/mimetypes"
APP_DIR="$HOME/.local/share/applications"
ICON_PATH="$ICON_DIR/$APP_ID.png"
PDF_ICON_PATH="$MIME_ICON_DIR/application-pdf.png"
DESKTOP_FILE="$APP_DIR/$APP_ID.desktop"

echo "Installing $APP_NAME (Standalone Offline Reader + USB DSC Token Auto-Detect)..."
mkdir -p "$PROFILE_DIR" "$AUTOSTART_DIR" "$ICON_DIR" "$MIME_ICON_DIR" "$APP_DIR"

# Auto-detect installed Chromium-based browser
BROWSER_CMD=""
for bin in google-chrome google-chrome-stable chromium chromium-browser brave-browser microsoft-edge microsoft-edge-stable vivaldi; do
  if command -v "$bin" >/dev/null 2>&1; then
    BROWSER_CMD="$(command -v "$bin")"
    break
  fi
done

if [ -z "$BROWSER_CMD" ] && command -v flatpak >/dev/null 2>&1; then
  for fp in com.google.Chrome org.chromium.Chromium com.brave.Browser com.microsoft.Edge; do
    if flatpak info "$fp" >/dev/null 2>&1; then
      BROWSER_CMD="flatpak run $fp"
      break
    fi
  done
fi

if [ -z "$BROWSER_CMD" ]; then
  echo "Error: Please install Chromium, Google Chrome, Brave, or Microsoft Edge to run 123PDFWORLD Reader in standalone offline window mode." >&2
  exit 1
fi

# Download crisp 512x512 app icon and 256x256 PDF file icon
if command -v curl >/dev/null 2>&1; then
  curl -fsSL "$APP_URL/pwa-512x512.png" -o "$ICON_PATH" || true
  curl -fsSL "$APP_URL/pdf-file-icon-256.png" -o "$PDF_ICON_PATH" || true
elif command -v wget >/dev/null 2>&1; then
  wget -qO "$ICON_PATH" "$APP_URL/pwa-512x512.png" || true
  wget -qO "$PDF_ICON_PATH" "$APP_URL/pdf-file-icon-256.png" || true
fi

# Install lightweight local USB DSC Token Bridge (127.0.0.1:47219)
cat > "$BRIDGE_SCRIPT" <<'DOCFLOW_PY_EOF'
${pyBridge}
DOCFLOW_PY_EOF
chmod +x "$BRIDGE_SCRIPT"

cat > "$AUTOSTART_DIR/docflow-usb-bridge.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=123PDFWORLD USB Token Auto-Detect Bridge
Exec=python3 $BRIDGE_SCRIPT
Hidden=false
NoDisplay=true
X-GNOME-Autostart-enabled=true
EOF

if command -v python3 >/dev/null 2>&1; then
  nohup python3 "$BRIDGE_SCRIPT" >/dev/null 2>&1 &
  echo "USB DSC Token Auto-Detect Bridge started on http://127.0.0.1:47219 (install opensc if pkcs11-tool is missing)."
fi

# Write Freedesktop .desktop launcher pointing ONLY to Standalone Offline Reader
cat > "$DESKTOP_FILE" <<EOF
[Desktop Entry]
Version=1.0
Type=Application
Name=123PDFWORLD Reader
GenericName=Offline PDF Reader
Comment=Standalone offline PDF reader: view, highlight, lock, eSign, USB token certificate signing & Drive handoff to 123pdfworld.com
Exec=$BROWSER_CMD --app=$READER_URL --user-data-dir=$PROFILE_DIR --class=DocFlowReader %U
Icon=$ICON_PATH
Terminal=false
Categories=Office;Utility;
MimeType=application/pdf;
StartupNotify=true
StartupWMClass=DocFlowReader
EOF

chmod +x "$DESKTOP_FILE"

if [ -d "$HOME/Desktop" ]; then
  cp "$DESKTOP_FILE" "$HOME/Desktop/123PDFWORLD-Reader.desktop"
  chmod +x "$HOME/Desktop/123PDFWORLD-Reader.desktop"
fi

command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$APP_DIR" || true
command -v gtk-update-icon-cache >/dev/null 2>&1 && gtk-update-icon-cache -f -t "$HOME/.local/share/icons/hicolor" || true

echo ""
echo "123PDFWORLD Standalone Offline PDF Reader installed!"
echo "Launching 123PDFWORLD Reader once to cache offline reader files..."
nohup $BROWSER_CMD --app="$READER_URL" --user-data-dir="$PROFILE_DIR" --class=DocFlowReader >/dev/null 2>&1 &
`;
}

export function buildLinuxUsbBridgeScript(): string {
  const pyBridge = linuxUsbBridgePyContent();
  return `#!/usr/bin/env bash
# DocFlow USB DSC Token Auto-Detect Service Installer for Linux
set -euo pipefail
DATA_DIR="$HOME/.local/share/docflow-reader"
BRIDGE_SCRIPT="$DATA_DIR/docflow-usb-bridge.py"
AUTOSTART_DIR="$HOME/.config/autostart"
mkdir -p "$DATA_DIR" "$AUTOSTART_DIR"

cat > "$BRIDGE_SCRIPT" <<'DOCFLOW_PY_EOF'
${pyBridge}
DOCFLOW_PY_EOF
chmod +x "$BRIDGE_SCRIPT"

cat > "$AUTOSTART_DIR/docflow-usb-bridge.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=DocFlow USB Token Auto-Detect Bridge
Exec=python3 $BRIDGE_SCRIPT
Hidden=false
NoDisplay=true
X-GNOME-Autostart-enabled=true
EOF

nohup python3 "$BRIDGE_SCRIPT" >/dev/null 2>&1 &
echo "DocFlow USB DSC Token Auto-Detect Service started on http://127.0.0.1:47219!"
echo "Tip: Ensure opensc & pcscd are installed (e.g., sudo apt install opensc pcscd) for USB smart card tokens."
`;
}

// Backward-compatible aliases pointing directly to Standalone Reader installers
export const buildWindowsInstallerScript = buildWindowsReaderInstallerScript;
export const buildLinuxInstallerScript = buildLinuxReaderInstallerScript;

export function downloadTextFile(filename: string, content: string, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
