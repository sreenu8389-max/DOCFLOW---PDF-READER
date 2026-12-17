'use strict';

/**
 * Native OS Share Sheet Bridge for 123PDFWORLD Reader Desktop (Windows 10/11 & Linux).
 *
 * On Windows 10/11, invokes the genuine WinRT Windows Share UI (`IDataTransferManagerInterop`)
 * so users see all installed Windows share targets: WhatsApp, Mail/Outlook, Nearby Sharing,
 * Bluetooth, Phone Link, Teams, OneNote, Telegram, etc., for BOTH PDF files and App links.
 */

const { spawn } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const WINDOWS_SHARE_CSHARP = `
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.WindowsRuntime;
using System.Windows.Forms;
using Windows.ApplicationModel.DataTransfer;
using Windows.Storage;

public static class DocFlowWinShareHost
{
    [ComImport]
    [Guid("3A3DCD6C-3EAB-43DC-BCDE-45671CE800C8")]
    [InterfaceType(ComInterfaceType.InterfaceIsIInspectable)]
    private interface IDataTransferManagerInterop
    {
        IntPtr GetForWindow([In] IntPtr appWindow, [In] ref Guid riid);
        void ShowShareUIForWindow(IntPtr appWindow);
    }

    private static readonly Guid IID_DataTransferManager = new Guid("a5caee9b-8708-49d1-8d36-67d25a8da00c");

    public static void ShowShare(string title, string text, string url, string filePath)
    {
        Application.EnableVisualStyles();
        var form = new Form();
        form.Text = string.IsNullOrEmpty(title) ? "123PDFWORLD Reader" : title;
        form.FormBorderStyle = FormBorderStyle.None;
        form.ShowInTaskbar = false;
        form.StartPosition = FormStartPosition.Manual;
        form.Size = new Size(1, 1);
        var screen = Screen.PrimaryScreen != null ? Screen.PrimaryScreen.WorkingArea : new Rectangle(0, 0, 1280, 720);
        form.Location = new Point(screen.Left + screen.Width / 2, screen.Top + screen.Height / 2);
        form.Opacity = 0.01;
        form.TopMost = true;

        var keepAliveTimer = new Timer();
        keepAliveTimer.Interval = 45000;
        keepAliveTimer.Tick += (s, e) => {
            keepAliveTimer.Stop();
            try { form.Close(); } catch { }
        };

        var closeSoonTimer = new Timer();
        closeSoonTimer.Interval = 2500;
        closeSoonTimer.Tick += (s, e) => {
            closeSoonTimer.Stop();
            try { form.Close(); } catch { }
        };

        DataTransferManager dtm = null;

        form.Shown += (s, e) => {
            try
            {
                form.Activate();
                var factory = WindowsRuntimeMarshal.GetActivationFactory(typeof(DataTransferManager));
                var interop = (IDataTransferManagerInterop)factory;
                Guid iid = IID_DataTransferManager;
                IntPtr ptr = interop.GetForWindow(form.Handle, ref iid);
                dtm = (DataTransferManager)Marshal.GetObjectForIUnknown(ptr);
                Marshal.Release(ptr);

                dtm.DataRequested += (sender, args) => {
                    var req = args.Request;
                    req.Data.Properties.Title = string.IsNullOrEmpty(title) ? "123PDFWORLD Reader" : title;
                    if (!string.IsNullOrEmpty(text))
                    {
                        req.Data.Properties.Description = text;
                    }
                    if (!string.IsNullOrEmpty(filePath) && System.IO.File.Exists(filePath))
                    {
                        var deferral = req.GetDeferral();
                        try
                        {
                            var sf = StorageFile.GetFileFromPathAsync(filePath).AsTask().GetAwaiter().GetResult();
                            var items = new List<IStorageItem>();
                            items.Add(sf);
                            req.Data.SetStorageItems(items, true);
                        }
                        finally
                        {
                            deferral.Complete();
                        }
                    }
                    else
                    {
                        if (!string.IsNullOrEmpty(text)) req.Data.SetText(text);
                        if (!string.IsNullOrEmpty(url))
                        {
                            try { req.Data.SetWebLink(new Uri(url)); } catch { }
                        }
                    }
                };

                dtm.TargetApplicationChosen += (sender, args) => {
                    try { form.BeginInvoke((Action)(() => { closeSoonTimer.Start(); })); } catch { }
                };

                interop.ShowShareUIForWindow(form.Handle);
                Console.WriteLine("{\\"ok\\":true,\\"shown\\":true}");
                Console.Out.Flush();
                keepAliveTimer.Start();
            }
            catch (Exception ex)
            {
                var msg = (ex.Message ?? "Windows Share UI unavailable").Replace("\\\\", "\\\\\\\\").Replace("\\"", "'").Replace("\\r", " ").Replace("\\n", " ");
                Console.WriteLine("{\\"ok\\":false,\\"error\\":\\"" + msg + "\\"}");
                Console.Out.Flush();
                try { form.Close(); } catch { }
            }
        };

        Application.Run(form);
    }
}
`;

const WINDOWS_SHARE_PS = `
param(
  [Parameter(Mandatory=$true)][string]$PayloadPath
)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

function Write-Err($m) {
  @{ ok = $false; error = [string]$m } | ConvertTo-Json -Compress
}

try {
  $payload = ([System.IO.File]::ReadAllText($PayloadPath, [System.Text.Encoding]::UTF8)) | ConvertFrom-Json
  $title = if ($payload.title) { [string]$payload.title } else { '123PDFWORLD Reader' }
  $text = if ($payload.text) { [string]$payload.text } else { '' }
  $url = if ($payload.url) { [string]$payload.url } else { '' }
  $filePath = if ($payload.filePath) { [string]$payload.filePath } else { '' }

  $winMeta = Join-Path $env:SystemRoot 'System32\\WinMetadata'
  $appModelWinmd = Join-Path $winMeta 'Windows.ApplicationModel.winmd'
  $storageWinmd = Join-Path $winMeta 'Windows.Storage.winmd'
  $foundationWinmd = Join-Path $winMeta 'Windows.Foundation.winmd'

  $fx64 = Join-Path $env:SystemRoot 'Microsoft.NET\\Framework64\\v4.0.30319'
  $fx32 = Join-Path $env:SystemRoot 'Microsoft.NET\\Framework\\v4.0.30319'
  $fxDir = if (Test-Path (Join-Path $fx64 'System.Runtime.WindowsRuntime.dll')) { $fx64 } else { $fx32 }
  $winrtDll = Join-Path $fxDir 'System.Runtime.WindowsRuntime.dll'
  $interopDll = Join-Path $fxDir 'System.Runtime.InteropServices.WindowsRuntime.dll'

  if (-not (Test-Path $appModelWinmd) -or -not (Test-Path $storageWinmd) -or -not (Test-Path $winrtDll)) {
    Write-Err 'Windows WinRT Share metadata not available on this OS version.'
    exit 0
  }

  $refs = @(
    'System.Windows.Forms',
    'System.Drawing',
    'System.Core',
    $winrtDll,
    $appModelWinmd,
    $storageWinmd,
    $foundationWinmd
  )
  if (Test-Path $interopDll) { $refs += $interopDll }

  if (-not ('DocFlowWinShareHost' -as [type])) {
    $csCode = @'
${WINDOWS_SHARE_CSHARP}
'@
    Add-Type -TypeDefinition $csCode -ReferencedAssemblies $refs -ErrorAction Stop
  }

  [DocFlowWinShareHost]::ShowShare($title, $text, $url, $filePath)
} catch {
  $ex = $_.Exception
  while ($ex.InnerException) { $ex = $ex.InnerException }
  Write-Err $ex.Message
  exit 0
}
`;

function ensureShareDir() {
  const dir = path.join(os.tmpdir(), '123PDFWORLD-Share');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function sanitizeShareFileName(name) {
  const base = path.basename(String(name || 'Document.pdf')).replace(/[<>:"/\\|?*\x00-\x1F]/g, '_').trim();
  const safe = base || 'Document.pdf';
  return safe.toLowerCase().endsWith('.pdf') ? safe : `${safe}.pdf`;
}

function stagePdfForSharing(fileName, bytes) {
  const dir = ensureShareDir();
  const safeName = sanitizeShareFileName(fileName);
  const targetPath = path.join(dir, safeName);
  fs.writeFileSync(targetPath, Buffer.from(bytes));
  return targetPath;
}

function invokeWindowsShareUi({ title, text, url, filePath }) {
  return new Promise((resolve) => {
    const suffix = crypto.randomBytes(6).toString('hex');
    const tmpScript = path.join(os.tmpdir(), `docflow-share-${suffix}.ps1`);
    const tmpPayload = path.join(os.tmpdir(), `docflow-share-${suffix}.json`);

    try {
      fs.writeFileSync(tmpScript, WINDOWS_SHARE_PS, 'utf8');
      fs.writeFileSync(
        tmpPayload,
        JSON.stringify({
          title: String(title || '123PDFWORLD Reader'),
          text: String(text || ''),
          url: String(url || ''),
          filePath: String(filePath || ''),
        }),
        'utf8',
      );
    } catch (err) {
      resolve({
        shared: false,
        fallback: true,
        filePath,
        error: err instanceof Error ? err.message : 'Unable to prepare Windows share payload.',
      });
      return;
    }

    let settled = false;
    let stdoutBuf = '';
    let stderrBuf = '';

    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(launchTimer);
      resolve(result);
    };

    const cleanupFiles = () => {
      try { fs.unlinkSync(tmpScript); } catch {}
      try { fs.unlinkSync(tmpPayload); } catch {}
    };

    const sysRoot = process.env.SystemRoot || 'C:\\Windows';
    const ps64 = path.join(sysRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
    const psExe = fs.existsSync(ps64) ? ps64 : 'powershell.exe';

    const child = spawn(
      psExe,
      ['-STA', '-NoProfile', '-WindowStyle', 'Hidden', '-ExecutionPolicy', 'Bypass', '-File', tmpScript, '-PayloadPath', tmpPayload],
      { windowsHide: false, stdio: ['ignore', 'pipe', 'pipe'] },
    );

    const launchTimer = setTimeout(() => {
      finish({
        shared: false,
        fallback: true,
        filePath,
        error: 'Windows Share Sheet timed out.',
      });
    }, 10000);

    child.stdout.on('data', (chunk) => {
      stdoutBuf += chunk.toString('utf8');
      const lines = stdoutBuf.split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
          try {
            const parsed = JSON.parse(trimmed);
            if (parsed.ok && parsed.shown) {
              finish({ shared: true, fallback: false, filePath });
              return;
            }
            if (parsed.ok === false) {
              finish({
                shared: false,
                fallback: true,
                filePath,
                error: parsed.error || 'Windows Share UI unavailable.',
              });
              return;
            }
          } catch {
            // continue reading
          }
        }
      }
    });

    child.stderr.on('data', (chunk) => {
      stderrBuf += chunk.toString('utf8');
    });

    child.on('error', (err) => {
      cleanupFiles();
      finish({
        shared: false,
        fallback: true,
        filePath,
        error: err.message,
      });
    });

    child.on('close', () => {
      cleanupFiles();
      if (!settled) {
        finish({
          shared: false,
          fallback: true,
          filePath,
          error: stderrBuf.trim() || 'Windows Share Sheet closed without launching.',
        });
      }
    });
  });
}

async function sharePdfNative(fileName, bytes) {
  let stagedPath = '';
  try {
    stagedPath = stagePdfForSharing(fileName, bytes);
  } catch (err) {
    return {
      shared: false,
      fallback: true,
      error: err instanceof Error ? err.message : 'Unable to stage PDF for sharing.',
    };
  }

  if (process.platform === 'win32') {
    return invokeWindowsShareUi({
      title: sanitizeShareFileName(fileName),
      text: `Shared via 123PDFWORLD Reader (https://123pdfworld.com)`,
      url: '',
      filePath: stagedPath,
    });
  }

  return {
    shared: false,
    fallback: true,
    filePath: stagedPath,
  };
}

async function shareTextNative(title, text, url = 'https://123pdfworld.com') {
  if (process.platform === 'win32') {
    return invokeWindowsShareUi({
      title: title || '123PDFWORLD PDF Reader',
      text: text || '',
      url: url || 'https://123pdfworld.com',
      filePath: '',
    });
  }
  return { shared: false, fallback: true };
}

function launchWindowsBluetoothWizard(filePath) {
  if (process.platform !== 'win32') return false;
  try {
    const sysRoot = process.env.SystemRoot || 'C:\\Windows';
    const fsquirt = path.join(sysRoot, 'System32', 'fsquirt.exe');
    const exe = fs.existsSync(fsquirt) ? fsquirt : 'fsquirt.exe';
    const args = filePath && fs.existsSync(filePath) ? ['-send', filePath] : ['-send'];
    const proc = spawn(exe, args, { detached: true, stdio: 'ignore' });
    proc.unref();
    return true;
  } catch {
    return false;
  }
}

module.exports = {
  sharePdfNative,
  shareTextNative,
  stagePdfForSharing,
  launchWindowsBluetoothWizard,
};
