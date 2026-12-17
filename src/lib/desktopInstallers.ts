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
 * Self-contained pure-ASCII HTML page served directly by the local Hardware Bridge at
 * http://127.0.0.1:47219/scanner (same-origin -> zero CORS, zero Mixed Content, zero iframe blocks).
 * Scans from USB/WIA/SANE or Wi-Fi/LAN eSCL printers and posts pages straight back to 123PDFWORLD via window.opener.postMessage.
 */
function localBridgeScannerHtml(): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>123PDFWORLD Local Hardware Scanner Bridge</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:#f8fafc;color:#0f172a}
  .wrap{max-width:780px;margin:28px auto;padding:0 16px}
  .card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:20px;margin-bottom:16px}
  h1{margin:0 0 4px;font-size:20px;font-weight:700}
  .sub{margin:0;font-size:13px;color:#475569}
  .row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin-top:14px}
  label{display:block;font-size:12px;font-weight:600;color:#334155;margin-bottom:4px}
  input,select{width:100%;padding:9px 11px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;background:#fff;color:#0f172a}
  button{cursor:pointer;border:1px solid transparent;border-radius:10px;padding:9px 14px;font-size:13px;font-weight:600}
  .btn-primary{background:#2563eb;color:#fff}.btn-primary:hover{background:#1d4ed8}.btn-primary:disabled{opacity:.5;cursor:not-allowed}
  .btn-dark{background:#0f172a;color:#fff}.btn-dark:hover{background:#1e293b}
  .btn-ghost{background:#fff;color:#334155;border-color:#cbd5e1}.btn-ghost:hover{border-color:#2563eb;color:#1d4ed8}
  .dev-list{border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;margin-top:12px}
  .dev{padding:11px 14px;display:flex;justify-content:space-between;align-items:center;gap:10px;border-top:1px solid #f1f5f9;cursor:pointer}
  .dev:first-child{border-top:none}.dev.active{background:#eff6ff}.dev:hover{background:#f8fafc}
  .dev-name{font-size:14px;font-weight:600}.dev-meta{font-size:12px;color:#64748b}
  .msg{padding:11px 14px;border-radius:10px;font-size:13px;margin-bottom:14px;display:none}
  .msg.ok{display:block;background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46}
  .msg.err{display:block;background:#fff1f2;border:1px solid #fecdd3;color:#9f1239}
  .thumbs{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin-top:14px}
  .thumb{border:1px solid #e2e8f0;border-radius:10px;padding:8px;background:#f8fafc;text-align:center}
  .thumb img{max-width:100%;max-height:190px;border-radius:6px;display:block;margin:0 auto 8px}
  .thumb a{font-size:12px;color:#2563eb;text-decoration:none;font-weight:600}
</style>
</head>
<body>
<div class="wrap">
  <div class="card">
    <div class="row" style="justify-content:space-between">
      <div>
        <h1>123PDFWORLD Local Hardware Scanner</h1>
        <p class="sub">Direct same-origin bridge to your USB, LAN, and Wi-Fi printers (bypasses browser CORS and iframe blocks).</p>
      </div>
      <button class="btn-ghost" id="btnRefresh" type="button">Refresh Devices</button>
    </div>
  </div>
  <div id="statusBox" class="msg"></div>
  <div class="card">
    <label>Connected Scanners &amp; Multi-Function Printers</label>
    <div id="devList" class="dev-list"><div class="dev"><span class="dev-meta">Searching local scanners...</span></div></div>
    <form id="wifiForm" class="row" style="margin-top:14px">
      <input id="wifiIp" type="text" placeholder="Wi-Fi / LAN Printer IP (e.g. 192.168.1.50 or HP-MFP.local)" style="flex:1;min-width:220px" />
      <button class="btn-dark" id="btnProbe" type="submit">Connect Wi-Fi Printer</button>
    </form>
  </div>
  <div class="card">
    <div class="grid">
      <div><label for="src">Paper Source</label><select id="src"><option value="flatbed">Flatbed</option><option value="adf">Feeder (ADF)</option><option value="duplex">Duplex</option></select></div>
      <div><label for="dpi">Resolution (DPI)</label><select id="dpi"><option value="150">150 DPI</option><option value="200" selected>200 DPI</option><option value="300">300 DPI</option><option value="600">600 DPI</option></select></div>
      <div><label for="cm">Color Mode</label><select id="cm"><option value="color">Color</option><option value="grayscale">Grayscale</option><option value="bw">Black &amp; White</option></select></div>
      <div><label for="ps">Paper Size</label><select id="ps"><option value="A4">A4</option><option value="Letter">Letter</option><option value="Legal">Legal</option></select></div>
    </div>
    <div class="row" style="margin-top:16px">
      <button class="btn-primary" id="btnScan" type="button" style="flex:1">Scan Page Now</button>
      <button class="btn-ghost" id="btnSendBack" type="button" style="display:none">Send Pages to 123PDFWORLD</button>
    </div>
    <div id="thumbs" class="thumbs"></div>
  </div>
</div>
<script>
(function(){
  var ORIGIN_RE=/^https?:\\/\\/(127\\.0\\.0\\.1|localhost)(:\\d+)?$|^https:\\/\\/(www\\.)?(123pdfworld\\.com|123world\\.com|docflowpdf\\.online)$|^https:\\/\\/[a-z0-9.-]+\\.(run\\.app|web\\.app|firebaseapp\\.com)$/i;
  var qs=new URLSearchParams(location.search);
  var rawReturn=qs.get("returnOrigin")||"";
  var returnOrigin=ORIGIN_RE.test(rawReturn)?rawReturn:"";
  var savedKey="df_local_bridge_scanners_v1";
  var devices=[]; var selectedId=""; var lastPages=[]; var lastScannerName="";
  var statusBox=document.getElementById("statusBox");
  var devList=document.getElementById("devList");
  var wifiIp=document.getElementById("wifiIp");
  var btnScan=document.getElementById("btnScan");
  var btnSendBack=document.getElementById("btnSendBack");
  var thumbs=document.getElementById("thumbs");

  if(qs.get("dpi")) document.getElementById("dpi").value=qs.get("dpi");
  if(qs.get("colorMode")) document.getElementById("cm").value=qs.get("colorMode");
  if(qs.get("source")) document.getElementById("src").value=qs.get("source");
  if(qs.get("paperSize")&&qs.get("paperSize")!=="Auto") document.getElementById("ps").value=qs.get("paperSize");
  if(qs.get("address")) wifiIp.value=qs.get("address");

  function showMsg(text,isErr){
    statusBox.textContent=text;
    statusBox.className="msg "+(isErr?"err":"ok");
  }
  function loadSaved(){
    try{var a=JSON.parse(localStorage.getItem(savedKey)||"[]");return Array.isArray(a)?a:[]}catch(e){return[]}
  }
  function saveWifi(dev){
    try{var a=loadSaved().filter(function(x){return x.id!==dev.id});a.unshift(dev);localStorage.setItem(savedKey,JSON.stringify(a.slice(0,10)));}catch(e){}
  }
  function renderDevices(){
    if(!devices.length){
      devList.innerHTML='<div class="dev"><span class="dev-meta">No USB/OS scanners detected. Enter your Wi-Fi or LAN printer IP address below.</span></div>';
      btnScan.disabled=true;
      return;
    }
    if(!selectedId||!devices.some(function(d){return d.id===selectedId})) selectedId=devices[0].id;
    btnScan.disabled=false;
    devList.innerHTML="";
    devices.forEach(function(d){
      var el=document.createElement("div");
      el.className="dev"+(d.id===selectedId?" active":"");
      el.onclick=function(){selectedId=d.id;renderDevices();};
      var left=document.createElement("div");
      var nm=document.createElement("div");nm.className="dev-name";nm.textContent=d.name||d.id;
      var mt=document.createElement("div");mt.className="dev-meta";mt.textContent=(d.connection||"usb").toUpperCase()+" / "+(d.backend||"native").toUpperCase()+(d.endpointUrl?" - "+d.endpointUrl:"");
      left.appendChild(nm);left.appendChild(mt);el.appendChild(left);devList.appendChild(el);
    });
  }
  async function refresh(){
    try{
      var r=await fetch("/scanners");
      var j=await r.json();
      var raw=j&&j.scanners;
      var list=Array.isArray(raw)?raw:(raw&&typeof raw==="object"?[raw]:[]);
      var merged=list.slice();
      loadSaved().forEach(function(s){if(!merged.some(function(x){return x.id===s.id})) merged.push(s);});
      var preId=qs.get("deviceId")||"";
      if(preId&&preId.indexOf("escl::")===0&&!merged.some(function(x){return x.id===preId})){
        merged.unshift({id:preId,name:qs.get("scannerName")||("Wi-Fi Scanner ("+preId.slice(6)+")"),connection:"wifi",backend:"escl",endpointUrl:preId.slice(6)});
      }
      devices=merged;
      if(preId&&devices.some(function(x){return x.id===preId})) selectedId=preId;
      renderDevices();
    }catch(e){showMsg("Could not list scanners: "+e.message,true);}
  }
  function postToOpener(pages,name){
    if(window.opener&&returnOrigin){
      try{
        window.opener.postMessage({type:"DOCFLOW_BRIDGE_SCANNED_PAGES",pages:pages,scannerName:name},returnOrigin);
        showMsg("Scanned "+pages.length+" page(s) and sent them directly to 123PDFWORLD! You can scan another page or switch back to the 123PDFWORLD tab.",false);
        return true;
      }catch(e){}
    }
    return false;
  }
  document.getElementById("btnRefresh").onclick=refresh;
  document.getElementById("wifiForm").onsubmit=async function(ev){
    ev.preventDefault();
    var addr=wifiIp.value.trim(); if(!addr) return;
    showMsg("Connecting to "+addr+"...",false);
    try{
      var r=await fetch("/scanners/probe",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({address:addr})});
      var j=await r.json();
      if(j&&j.ok&&j.scanner){
        saveWifi(j.scanner);
        if(!devices.some(function(x){return x.id===j.scanner.id})) devices.unshift(j.scanner);
        selectedId=j.scanner.id; wifiIp.value="";
        renderDevices();
        showMsg("Connected to "+j.scanner.name+" over Wi-Fi/LAN!",false);
      }else{
        showMsg((j&&j.error)||"Could not reach printer at "+addr+". Verify the IP and make sure AirScan/eSCL is enabled on the printer.",true);
      }
    }catch(e){showMsg("Probe error: "+e.message,true);}
  };
  btnSendBack.onclick=function(){
    if(!lastPages.length) return;
    if(!postToOpener(lastPages,lastScannerName)){
      showMsg("123PDFWORLD tab link was closed. Click Download JPG below to save your scan, or reopen this window from 123PDFWORLD.",true);
    }
  };
  btnScan.onclick=async function(){
    var dev=devices.find(function(x){return x.id===selectedId});
    if(!dev) return;
    btnScan.disabled=true;
    showMsg("Scanning from "+dev.name+"... Please wait.",false);
    try{
      var r=await fetch("/scanners/scan",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        deviceId:dev.id,
        dpi:Number(document.getElementById("dpi").value)||200,
        colorMode:document.getElementById("cm").value,
        source:document.getElementById("src").value,
        paperSize:document.getElementById("ps").value
      })});
      var j=await r.json();
      var raw=j&&j.pages;
      var pages=Array.isArray(raw)?raw:(raw&&typeof raw==="object"?[raw]:[]);
      if(!j||!j.ok||!pages.length){
        showMsg((j&&j.error)||"Scanner returned no pages.",true);
        return;
      }
      lastPages=pages; lastScannerName=dev.name;
      thumbs.innerHTML="";
      pages.forEach(function(p,idx){
        var box=document.createElement("div"); box.className="thumb";
        var img=document.createElement("img"); img.src=p.imageDataUrl; img.alt="Scanned page "+(idx+1);
        var dl=document.createElement("a"); dl.href=p.imageDataUrl; dl.download="scan-page-"+(idx+1)+".jpg"; dl.textContent="Download Page "+(idx+1)+" JPG";
        box.appendChild(img); box.appendChild(dl); thumbs.appendChild(box);
      });
      if(window.opener&&returnOrigin) btnSendBack.style.display="inline-block";
      if(!postToOpener(pages,dev.name)){
        showMsg("Scanned "+pages.length+" page(s)! Download JPG below or reopen from 123PDFWORLD for automatic transfer.",false);
      }
    }catch(e){
      showMsg("Scan failed: "+e.message,true);
    }finally{
      btnScan.disabled=false;
    }
  };
  refresh();
})();
</script>
</body>
</html>`;
}

/**
 * Local loopback-only (127.0.0.1:47219) Windows USB DSC Token & Hardware Scanner Bridge script.
 * Auto-detects plugged-in USB DSC tokens and USB/WIA/Network/Wi-Fi eSCL scanners.
 */
function windowsUsbBridgePs1Content(): string {
  const scannerHtmlB64 =
    typeof btoa === 'function'
      ? btoa(unescape(encodeURIComponent(localBridgeScannerHtml())))
      : '';
  return [
    '# 123PDFWORLD Local Hardware Bridge: USB DSC Tokens + USB/Network/Wi-Fi Scanners (127.0.0.1:47219 / 47220 - Loopback Only)',
    '$ErrorActionPreference = "Stop"',
    '$LogFile = Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) "bridge-error.log"',
    'try { if (Test-Path $LogFile) { Remove-Item $LogFile -Force -ErrorAction SilentlyContinue } } catch {}',
    'try {',
    '  Add-Type -AssemblyName System.Security',
    '  Add-Type -AssemblyName System.Drawing',
    '  try { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 -bor [Net.SecurityProtocolType]::Tls11 -bor [Net.SecurityProtocolType]::Tls } catch {}',
    '  [System.Net.ServicePointManager]::Expect100Continue = $false',
    '  [System.Net.ServicePointManager]::DefaultConnectionLimit = 16',
    '  [System.Net.ServicePointManager]::ServerCertificateValidationCallback = { $true }',
    '} catch {',
    '  try { [IO.File]::WriteAllText($LogFile, "Init error: " + $_.Exception.Message) } catch {}',
    '}',
    `$ScannerHtmlBytes = [Convert]::FromBase64String("${scannerHtmlB64}")`,
    '',
    '$Listener = $null',
    '$BoundPort = 0',
    'foreach ($port in @(47219, 47220)) {',
    '  foreach ($prefixSet in @(@("http://127.0.0.1:" + $port + "/", "http://localhost:" + $port + "/"), @("http://127.0.0.1:" + $port + "/"), @("http://localhost:" + $port + "/"))) {',
    '    $tryListener = New-Object System.Net.HttpListener',
    '    foreach ($pfx in $prefixSet) { $tryListener.Prefixes.Add($pfx) }',
    '    try {',
    '      $tryListener.Start()',
    '      $Listener = $tryListener',
    '      $BoundPort = $port',
    '      break',
    '    } catch {',
    '      try { $tryListener.Close() } catch {}',
    '    }',
    '  }',
    '  if ($Listener) { break }',
    '}',
    'if (-not $Listener) {',
    '  try { [IO.File]::WriteAllText($LogFile, "Ports 47219 and 47220 are already in use or blocked.") } catch {}',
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
    '  if ($origin -and ($origin -match "^https?://(127\\.0\\.0\\.1|localhost)(:\\d+)?$|^https://(www\\.)?(123pdfworld\\.com|123world\\.com|docflowpdf\\.online)$|^https://[a-z0-9.-]+\\.(run\\.app|web\\.app|firebaseapp\\.com)$")) {',
    '    $ctx.Response.Headers["Access-Control-Allow-Origin"] = $origin',
    '  } else {',
    '    $ctx.Response.Headers["Access-Control-Allow-Origin"] = "https://123pdfworld.com"',
    '  }',
    '  $ctx.Response.Headers["Vary"] = "Origin"',
    '  $ctx.Response.Headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"',
    '  $reqHdrs = $ctx.Request.Headers["Access-Control-Request-Headers"]',
    '  if ($reqHdrs) {',
    '    $ctx.Response.Headers["Access-Control-Allow-Headers"] = $reqHdrs',
    '  } else {',
    '    $ctx.Response.Headers["Access-Control-Allow-Headers"] = "Content-Type, Access-Control-Request-Private-Network"',
    '  }',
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
    'function Write-HtmlBytes($ctx, [byte[]]$bytes) {',
    '  $ctx.Response.StatusCode = 200',
    '  $ctx.Response.ContentType = "text/html; charset=utf-8"',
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
    'function Get-ScannerConnType([string]$s) {',
    '  $low = ($s + "").ToLower()',
    '  if ($low -match "wifi|wi-fi|wireless|airscan|escl|mopria|bonjour|mdns") { return "wifi" }',
    '  if ($low -match "wsd|network|lan|tcp|http|192\\.168\\.|10\\.|172\\.|ipp") { return "network" }',
    '  return "usb"',
    '}',
    '',
    'function Test-SafeLocalScannerUrl([string]$rawUrl) {',
    '  $u = [Uri]$rawUrl',
    '  if ($u.Scheme -ne "http" -and $u.Scheme -ne "https") { throw "Only HTTP/HTTPS local scanners are supported." }',
    '  $h = $u.Host.ToLower()',
    '  if ($h -eq "localhost" -or $h -eq "127.0.0.1" -or $h -match "\\.(local|lan|home|localdomain)$" -or $h -match "^[a-z0-9][a-z0-9-]{0,62}$") { return $u }',
    '  if ($h -match "^(10\\.|192\\.168\\.|172\\.(1[6-9]|2[0-9]|3[0-1])\\.)") { return $u }',
    '  throw "Only local Wi-Fi/LAN scanner addresses (192.168.x.x, 10.x.x.x, 172.16-31.x.x, or .local) are allowed."',
    '}',
    '',
    'function Normalize-EsclUrl([string]$addr) {',
    '  $a = ($addr + "").Trim()',
    '  if ($a.StartsWith("escl::")) { $a = $a.Substring(6) }',
    '  if ($a -notmatch "^https?://") { $a = "http://" + $a }',
    '  $u = Test-SafeLocalScannerUrl $a',
    '  $p = $u.AbsolutePath.TrimEnd("/")',
    '  if ($p -notmatch "/eSCL$") { $p = $p + "/eSCL" }',
    '  return ($u.Scheme + "://" + $u.Authority + $p)',
    '}',
    '',
    'function Test-OpenTcpPorts([string]$hostName, [int[]]$ports, [int]$timeoutMs = 1500) {',
    '  $pending = @()',
    '  foreach ($p in $ports) {',
    '    try {',
    '      $tc = New-Object System.Net.Sockets.TcpClient',
    '      $ar = $tc.BeginConnect($hostName, $p, $null, $null)',
    '      $pending += [PSCustomObject]@{ Port = $p; Client = $tc; Async = $ar }',
    '    } catch {}',
    '  }',
    '  $deadline = [DateTime]::UtcNow.AddMilliseconds($timeoutMs)',
    '  while ([DateTime]::UtcNow -lt $deadline) {',
    '    $allDone = $true',
    '    foreach ($item in $pending) { if (-not $item.Async.IsCompleted) { $allDone = $false; break } }',
    '    if ($allDone) { break }',
    '    Start-Sleep -Milliseconds 60',
    '  }',
    '  $open = @()',
    '  foreach ($item in $pending) {',
    '    try {',
    '      if ($item.Async.IsCompleted -and $item.Client.Connected) {',
    '        $item.Client.EndConnect($item.Async)',
    '        $open += $item.Port',
    '      }',
    '    } catch {}',
    '    try { $item.Client.Close() } catch {}',
    '  }',
    '  return $open',
    '}',
    '',
    '$CurlExe = Join-Path $env:SystemRoot "System32\\curl.exe"',
    '$HasCurl = Test-Path $CurlExe',
    '',
    'function Invoke-DirectHttpGet([string]$url, [int]$timeoutSec = 6) {',
    '  if ($HasCurl) {',
    '    $tmpOut = Join-Path $env:TEMP ("dfget_" + [Guid]::NewGuid().ToString("N") + ".txt")',
    '    try {',
    '      $meta = & $CurlExe -sS -k -L --http1.1 --noproxy "*" --connect-timeout 4 --max-time $timeoutSec -A "123PDFWORLD-Bridge/1.4" -o $tmpOut -w "%{http_code}|%{url_effective}" $url 2>&1',
    '      $metaLine = ($meta | Select-Object -Last 1) + ""',
    '      if ($metaLine -match "^(\\d{3})\\|(.*)$") {',
    '        $code = [int]$Matches[1]',
    '        $eff = [string]$Matches[2]',
    '        $body = if (Test-Path $tmpOut) { [IO.File]::ReadAllText($tmpOut, [Text.Encoding]::UTF8) } else { "" }',
    '        return @{ ok = $true; status = $code; finalUrl = $eff; body = $body; err = "" }',
    '      }',
    '      return @{ ok = $false; status = 0; finalUrl = $url; body = ""; err = ($meta -join " ").Trim() }',
    '    } finally {',
    '      Remove-Item $tmpOut -Force -ErrorAction SilentlyContinue',
    '    }',
    '  }',
    '  try {',
    '    $req = [System.Net.HttpWebRequest]::Create($url)',
    '    $req.Method = "GET"; $req.Proxy = $null; $req.KeepAlive = $false; $req.AllowAutoRedirect = $true',
    '    $req.Timeout = ($timeoutSec * 1000); $req.ReadWriteTimeout = ($timeoutSec * 1000)',
    '    $req.Accept = "text/xml, application/xml, */*"',
    '    $resp = $req.GetResponse()',
    '    try {',
    '      $sr = New-Object System.IO.StreamReader($resp.GetResponseStream(), [System.Text.Encoding]::UTF8)',
    '      $body = $sr.ReadToEnd(); $sr.Close()',
    '      return @{ ok = $true; status = [int]$resp.StatusCode; finalUrl = [string]$resp.ResponseUri.AbsoluteUri; body = $body; err = "" }',
    '    } finally { try { $resp.Close() } catch {} }',
    '  } catch [System.Net.WebException] {',
    '    $c = if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode } else { 0 }',
    '    return @{ ok = $false; status = $c; finalUrl = $url; body = ""; err = $_.Exception.Message }',
    '  } catch {',
    '    return @{ ok = $false; status = 0; finalUrl = $url; body = ""; err = $_.Exception.Message }',
    '  }',
    '}',
    '',
    'function Probe-EsclScanner([string]$rawAddr) {',
    '  $t = ($rawAddr + "").Trim()',
    '  $cands = New-Object System.Collections.ArrayList',
    '  $probeHost = ""',
    '  $anyPortOpen = $false',
    '  if ($t -match "^https?://" -or $t.StartsWith("escl::")) {',
    '    $u0 = Normalize-EsclUrl $t',
    '    [void]$cands.Add($u0)',
    '    $probeHost = ([Uri]$u0).Host',
    '  } elseif ($t.Contains(":")) {',
    '    $u1 = Normalize-EsclUrl ("http://" + $t)',
    '    $u2 = Normalize-EsclUrl ("https://" + $t)',
    '    [void]$cands.Add($u1); [void]$cands.Add($u2)',
    '    $probeHost = ([Uri]$u1).Host',
    '  } else {',
    '    $uCheck = Test-SafeLocalScannerUrl ("http://" + $t)',
    '    $probeHost = $uCheck.Host',
    '    $openPorts = @(Test-OpenTcpPorts $probeHost @(443, 80, 8080, 4433, 9095, 8081) 1800)',
    '    if ($openPorts.Count -eq 0) {',
    '      return @{ ok = $false; error = ("No response from " + $probeHost + " (ports 80, 443, 8080, 9095 timed out). Check that the printer IP is correct, the printer is awake, your PC and printer are on the same Wi-Fi/LAN (not Guest Wi-Fi), and VPN is disconnected.") }',
    '    }',
    '    $anyPortOpen = $true',
    '    if ($openPorts -contains 443) { [void]$cands.Add((Normalize-EsclUrl ("https://" + $t))) }',
    '    if ($openPorts -contains 80) { [void]$cands.Add((Normalize-EsclUrl ("http://" + $t))) }',
    '    if ($openPorts -contains 8080) { [void]$cands.Add((Normalize-EsclUrl ("http://" + $t + ":8080"))) }',
    '    if ($openPorts -contains 4433) { [void]$cands.Add((Normalize-EsclUrl ("https://" + $t + ":4433"))) }',
    '    if ($openPorts -contains 9095) { [void]$cands.Add((Normalize-EsclUrl ("http://" + $t + ":9095"))) }',
    '    if ($openPorts -contains 8081) { [void]$cands.Add((Normalize-EsclUrl ("http://" + $t + ":8081"))) }',
    '  }',
    '  $trace = New-Object System.Collections.ArrayList',
    '  foreach ($base in $cands) {',
    '    $resp = Invoke-DirectHttpGet ($base + "/ScannerCapabilities") 6',
    '    if ($resp.status -ge 200 -and $resp.status -lt 300 -and $resp.body -match "ScannerCapabilities") {',
    '      $xml = [string]$resp.body',
    '      $finalBase = $base',
    '      if ($resp.finalUrl -and $resp.finalUrl -match "^(https?://.+)/ScannerCapabilities") {',
    '        $finalBase = $Matches[1].TrimEnd("/")',
    '      }',
    '      $mm = [regex]::Match($xml, "<(?:[a-z0-9_-]+:)?MakeAndModel[^>]*>([^<]+)<", "IgnoreCase")',
    '      $model = if ($mm.Success) { $mm.Groups[1].Value.Trim() } else { "Wi-Fi / Network Scanner" }',
    '      return @{ ok = $true; scanner = @{',
    '        id = ("escl::" + $finalBase); name = $model; manufacturer = ($model.Split(" ")[0]); connection = "wifi"; backend = "escl"; endpointUrl = $finalBase;',
    '        supportsFlatbed = ($xml -match "Platen" -or -not ($xml -match "Adf")); supportsAdf = ($xml -match "Adf"); supportsDuplex = ($xml -match "AdfDuplex"); resolutions = @(150, 200, 300)',
    '      } }',
    '    }',
    '    $detail = if ($resp.status -gt 0) { "HTTP " + $resp.status } elseif ($resp.err) { $resp.err } else { "no response" }',
    '    [void]$trace.Add(($base + " -> " + $detail))',
    '  }',
    '  $summary = if ($trace.Count -gt 0) { ($trace -join "; ") } else { "no eSCL endpoint" }',
    '  if ($anyPortOpen) {',
    '    return @{ ok = $false; error = ("Printer at " + $probeHost + " is online, but AirScan/eSCL did not respond (" + $summary + "). Open http://" + $probeHost + " to enable WebScan/eSCL/AirScan, OR select Windows Scanner Picker (WIA) in the device list to scan using your installed Windows driver.") }',
    '  }',
    '  return @{ ok = $false; error = ("Could not connect to " + $probeHost + ": " + $summary) }',
    '}',
    '',
    'function Get-WiaScanners {',
    '  $list = New-Object System.Collections.ArrayList',
    '  try {',
    '    $mgr = New-Object -ComObject WIA.DeviceManager',
    '    foreach ($info in $mgr.DeviceInfos) {',
    '      if ($info.Type -ne 1 -and $info.Type -ne 0) { continue }',
    '      $props = @{}',
    '      foreach ($p in $info.Properties) { try { $props[[string]$p.Name] = [string]$p.Value } catch {} }',
    '      $name = if ($props["Name"]) { $props["Name"] } else { "Windows Scanner" }',
    '      $mfg = if ($props["Manufacturer"]) { $props["Manufacturer"] } else { "WIA Scanner" }',
    '      $port = if ($props["Port"]) { $props["Port"] } else { "" }',
    '      $desc = if ($props["Description"]) { $props["Description"] } else { "" }',
    '      [void]$list.Add(@{',
    '        id = [string]$info.DeviceID',
    '        name = $name',
    '        manufacturer = $mfg',
    '        connection = (Get-ScannerConnType ($name + " " + $port + " " + $desc + " " + $info.DeviceID))',
    '        backend = "wia"',
    '        supportsFlatbed = $true',
    '        supportsAdf = $true',
    '        supportsDuplex = $true',
    '        resolutions = @(150, 200, 300, 600)',
    '      })',
    '    }',
    '  } catch {}',
    '  # Also auto-check up to 4 installed Windows TCP/IP printer ports for AirScan/eSCL support',
    '  try {',
    '    $ipSet = @{}',
    '    $ports = Get-CimInstance Win32_TCPIPPrinterPort -ErrorAction SilentlyContinue',
    '    foreach ($pt in $ports) {',
    '      $ha = ([string]$pt.HostAddress).Trim()',
    '      if ($ha -match "^(10\\.|192\\.168\\.|172\\.(1[6-9]|2[0-9]|3[0-1])\\.)") { $ipSet[$ha] = $true }',
    '      if ($ipSet.Count -ge 4) { break }',
    '    }',
    '    foreach ($ip in $ipSet.Keys) {',
    '      $pr = Probe-EsclScanner $ip',
    '      if ($pr.ok -and $pr.scanner) {',
    '        $already = $false',
    '        foreach ($ex in $list) { if ($ex.id -eq $pr.scanner.id) { $already = $true; break } }',
    '        if (-not $already) { [void]$list.Add($pr.scanner) }',
    '      }',
    '    }',
    '  } catch {}',
    '  # Always offer native Windows WIA Scanner Picker dialog as universal fallback for any USB/WSD/Wi-Fi printer driver',
    '  [void]$list.Add(@{',
    '    id = "wia::dialog"',
    '    name = "Windows Scanner Picker (Any Installed USB / Wi-Fi / WSD Driver)"',
    '    manufacturer = "Windows WIA"',
    '    connection = "usb"',
    '    backend = "wia"',
    '    supportsFlatbed = $true',
    '    supportsAdf = $true',
    '    supportsDuplex = $true',
    '    resolutions = @(150, 200, 300, 600)',
    '  })',
    '  return @{ ok = $true; platform = "windows"; scanners = @($list) }',
    '}',
    '',
    'function Post-EsclJob([string]$base, [string]$xmlBody) {',
    '  if ($HasCurl) {',
    '    $tmpReq = Join-Path $env:TEMP ("dfjob_" + [Guid]::NewGuid().ToString("N") + ".xml")',
    '    $tmpHdr = Join-Path $env:TEMP ("dfhdr_" + [Guid]::NewGuid().ToString("N") + ".txt")',
    '    $tmpOut = Join-Path $env:TEMP ("dfout_" + [Guid]::NewGuid().ToString("N") + ".txt")',
    '    try {',
    '      [IO.File]::WriteAllText($tmpReq, $xmlBody, (New-Object System.Text.UTF8Encoding($false)))',
    '      $meta = & $CurlExe -sS -k -L --http1.1 --noproxy "*" --connect-timeout 8 --max-time 45 -X POST -H "Content-Type: text/xml; charset=utf-8" -H "Expect:" --data-binary ("@" + $tmpReq) -D $tmpHdr -o $tmpOut -w "%{http_code}|%{url_effective}" ($base + "/ScanJobs") 2>&1',
    '      $metaLine = ($meta | Select-Object -Last 1) + ""',
    '      $code = 0; $eff = $base',
    '      if ($metaLine -match "^(\\d{3})\\|(.*)$") { $code = [int]$Matches[1]; $eff = [string]$Matches[2] }',
    '      $loc = ""',
    '      if (Test-Path $tmpHdr) {',
    '        foreach ($ln in (Get-Content -LiteralPath $tmpHdr -ErrorAction SilentlyContinue)) {',
    '          if ($ln -match "^Location:\\s*(.+)$") { $loc = $Matches[1].Trim() }',
    '        }',
    '      }',
    '      return @{ status = $code; loc = $loc; effBase = ($eff -replace "/ScanJobs/?$", "").TrimEnd("/"); err = ($meta -join " ").Trim() }',
    '    } finally {',
    '      Remove-Item $tmpReq,$tmpHdr,$tmpOut -Force -ErrorAction SilentlyContinue',
    '    }',
    '  }',
    '  $req = [System.Net.HttpWebRequest]::Create($base + "/ScanJobs")',
    '  $req.Method = "POST"; $req.Proxy = $null; $req.KeepAlive = $false; $req.AllowAutoRedirect = $false',
    '  $req.ContentType = "text/xml; charset=utf-8"; $req.Timeout = 45000; $req.ReadWriteTimeout = 45000',
    '  $bytes = [System.Text.Encoding]::UTF8.GetBytes($xmlBody)',
    '  $req.ContentLength = $bytes.Length',
    '  $s = $req.GetRequestStream(); $s.Write($bytes, 0, $bytes.Length); $s.Close()',
    '  try {',
    '    $resp = $req.GetResponse()',
    '    try {',
    '      return @{ status = [int]$resp.StatusCode; loc = [string]$resp.Headers["Location"]; effBase = $base; err = "" }',
    '    } finally { try { $resp.Close() } catch {} }',
    '  } catch [System.Net.WebException] {',
    '    $c = if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode } else { 0 }',
    '    return @{ status = $c; loc = ""; effBase = $base; err = $_.Exception.Message }',
    '  }',
    '}',
    '',
    'function Get-EsclDocument([string]$docUrl) {',
    '  if ($HasCurl) {',
    '    $tmpHdr = Join-Path $env:TEMP ("dfdh_" + [Guid]::NewGuid().ToString("N") + ".txt")',
    '    $tmpBin = Join-Path $env:TEMP ("dfdb_" + [Guid]::NewGuid().ToString("N") + ".bin")',
    '    try {',
    '      $meta = & $CurlExe -sS -k -L --http1.1 --noproxy "*" --connect-timeout 10 --max-time 120 -D $tmpHdr -o $tmpBin -w "%{http_code}" $docUrl 2>&1',
    '      $metaLine = ($meta | Select-Object -Last 1) + ""',
    '      $code = if ($metaLine -match "^(\\d{3})$") { [int]$Matches[1] } else { 0 }',
    '      $ct = "image/jpeg"',
    '      if (Test-Path $tmpHdr) {',
    '        foreach ($ln in (Get-Content -LiteralPath $tmpHdr -ErrorAction SilentlyContinue)) {',
    '          if ($ln -match "^Content-Type:\\s*([^;\\r\\n]+)") { $cVal = $Matches[1].Trim().ToLower(); if ($cVal.StartsWith("image/")) { $ct = $cVal } }',
    '        }',
    '      }',
    '      $bytes = if ($code -ge 200 -and $code -lt 300 -and (Test-Path $tmpBin)) { [IO.File]::ReadAllBytes($tmpBin) } else { @() }',
    '      return @{ status = $code; contentType = $ct; bytes = $bytes; err = ($meta -join " ").Trim() }',
    '    } finally {',
    '      Remove-Item $tmpHdr,$tmpBin -Force -ErrorAction SilentlyContinue',
    '    }',
    '  }',
    '  try {',
    '    $greq = [System.Net.HttpWebRequest]::Create($docUrl)',
    '    $greq.Method = "GET"; $greq.Proxy = $null; $greq.KeepAlive = $false; $greq.Timeout = 120000; $greq.ReadWriteTimeout = 120000',
    '    $gresp = $greq.GetResponse()',
    '    try {',
    '      $ms = New-Object System.IO.MemoryStream',
    '      $gresp.GetResponseStream().CopyTo($ms)',
    '      $ct = ($gresp.ContentType + "").Split(";")[0].Trim()',
    '      if (-not $ct.StartsWith("image/")) { $ct = "image/jpeg" }',
    '      return @{ status = [int]$gresp.StatusCode; contentType = $ct; bytes = $ms.ToArray(); err = "" }',
    '    } finally { try { $gresp.Close() } catch {} }',
    '  } catch [System.Net.WebException] {',
    '    $c = if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode } else { 0 }',
    '    return @{ status = $c; contentType = "image/jpeg"; bytes = @(); err = $_.Exception.Message }',
    '  }',
    '}',
    '',
    'function Invoke-EsclScan([string]$devId, [int]$dpi, [string]$colorMode, [string]$source, [string]$paperSize) {',
    '  $base = Normalize-EsclUrl $devId',
    '  $isFeeder = ($source -eq "adf" -or $source -eq "duplex")',
    '  $inSrc = if ($isFeeder) { "Feeder" } else { "Platen" }',
    '  $cm = if ($colorMode -eq "bw") { "BlackAndWhite1" } elseif ($colorMode -eq "grayscale") { "Grayscale8" } else { "RGB24" }',
    '  $w = 2480; $h = 3508',
    '  if ($paperSize -eq "Letter") { $w = 2550; $h = 3300 } elseif ($paperSize -eq "Legal") { $w = 2550; $h = 4200 }',
    '  $dupXml = if ($isFeeder) { "<scan:Duplex>" + $(if ($source -eq "duplex") { "true" } else { "false" }) + "</scan:Duplex>" } else { "" }',
    '  $xmlBody = "<?xml version=""1.0"" encoding=""UTF-8""?><scan:ScanSettings xmlns:scan=""http://schemas.hp.com/imaging/escl/2011/05/03"" xmlns:pwg=""http://www.pwg.org/schemas/2010/12/sm""><pwg:Version>2.6</pwg:Version><pwg:ScanRegions><pwg:ScanRegion><pwg:Height>$h</pwg:Height><pwg:ContentRegionUnits>escl:ThreeHundredthsOfInches</pwg:ContentRegionUnits><pwg:Width>$w</pwg:Width><pwg:XOffset>0</pwg:XOffset><pwg:YOffset>0</pwg:YOffset></pwg:ScanRegion></pwg:ScanRegions><pwg:InputSource>$inSrc</pwg:InputSource>$dupXml<scan:ColorMode>$cm</scan:ColorMode><pwg:DocumentFormat>image/jpeg</pwg:DocumentFormat><scan:XResolution>$dpi</scan:XResolution><scan:YResolution>$dpi</scan:YResolution></scan:ScanSettings>"',
    '  $fallbackXml = "<?xml version=""1.0"" encoding=""UTF-8""?><scan:ScanSettings xmlns:scan=""http://schemas.hp.com/imaging/escl/2011/05/03"" xmlns:pwg=""http://www.pwg.org/schemas/2010/12/sm""><pwg:Version>2.0</pwg:Version><pwg:InputSource>$inSrc</pwg:InputSource><scan:ColorMode>$cm</scan:ColorMode><pwg:DocumentFormat>image/jpeg</pwg:DocumentFormat><scan:XResolution>$dpi</scan:XResolution><scan:YResolution>$dpi</scan:YResolution></scan:ScanSettings>"',
    '  $jr = Post-EsclJob $base $xmlBody',
    '  if ($jr.status -ge 300 -and $jr.status -lt 400 -and $jr.loc) {',
    '    $base = ($jr.loc -replace "/ScanJobs/?$", "").TrimEnd("/")',
    '    $jr = Post-EsclJob $base $xmlBody',
    '  }',
    '  if ($jr.status -ge 400 -and $jr.status -lt 600) {',
    '    $jr = Post-EsclJob $jr.effBase $fallbackXml',
    '  }',
    '  if ($jr.status -lt 200 -or $jr.status -ge 300) {',
    '    throw ("Could not start scan on " + $base + " (HTTP " + $jr.status + " " + $jr.err + "). Check paper/lid and printer status.")',
    '  }',
    '  $loc = $jr.loc',
    '  if (-not $loc) { throw "Scanner did not return a scan job URL." }',
    '  $jobBase = if ($jr.effBase) { $jr.effBase } else { $base }',
    '  $jobUrl = if ($loc -match "^https?://") { $loc.TrimEnd("/") } else { (New-Object System.Uri([System.Uri]($jobBase + "/"), $loc)).AbsoluteUri.TrimEnd("/") }',
    '  $pages = New-Object System.Collections.ArrayList',
    '  $maxP = if ($isFeeder) { 40 } else { 1 }',
    '  try {',
    '    for ($i = 0; $i -lt $maxP; $i++) {',
    '      $got = $false',
    '      for ($try = 0; $try -lt 10; $try++) {',
    '        $doc = Get-EsclDocument ($jobUrl + "/NextDocument")',
    '        if ($doc.status -eq 503) { Start-Sleep -Milliseconds 1200; continue }',
    '        if ($doc.status -eq 404) { break }',
    '        if ($doc.status -ge 200 -and $doc.status -lt 300 -and $doc.bytes.Length -gt 0) {',
    '          [void]$pages.Add(@{ pageNumber = ($pages.Count + 1); mimeType = $doc.contentType; imageDataUrl = ("data:" + $doc.contentType + ";base64," + [Convert]::ToBase64String($doc.bytes)) })',
    '          $got = $true',
    '          break',
    '        }',
    '        if ($pages.Count -gt 0) { break }',
    '        throw ("Failed reading scanned page from printer (HTTP " + $doc.status + " " + $doc.err + ").")',
    '      }',
    '      if (-not $got) { break }',
    '    }',
    '  } finally {',
    '    if ($HasCurl) { try { & $CurlExe -s -k --http1.1 --noproxy "*" --max-time 3 -X DELETE $jobUrl | Out-Null } catch {} }',
    '    else { try { $dreq = [System.Net.HttpWebRequest]::Create($jobUrl); $dreq.Method = "DELETE"; $dreq.Proxy = $null; $dreq.KeepAlive = $false; $dreq.Timeout = 3000; $dreq.GetResponse().Close() } catch {} }',
    '  }',
    '  if ($pages.Count -eq 0) { throw "No scanned pages were returned by the network scanner." }',
    '  return @{ ok = $true; pages = @($pages) }',
    '}',
    '',
    'function Invoke-WiaDialogScan {',
    '  $dlg = New-Object -ComObject WIA.CommonDialog',
    '  $wiaJpg = "{B96B3CAE-0728-11D3-9D7B-0000F81EF32E}"; $wiaBmp = "{B96B3CAB-0728-11D3-9D7B-0000F81EF32E}"',
    '  $imgFile = $null',
    '  try {',
    '    try { $imgFile = $dlg.ShowAcquireImage(1, 0, 65536, $wiaJpg, $true, $true, $false) } catch { $imgFile = $dlg.ShowAcquireImage(0, 0, 65536, $wiaBmp, $true, $true, $false) }',
    '  } catch {',
    '    throw ("No Windows WIA scanner driver is installed yet (" + $_.Exception.Message + "). Install your printer Windows driver or add the printer in Windows Settings -> Printers & scanners.")',
    '  }',
    '  if (-not $imgFile) { throw "Scan was cancelled in the Windows scanner dialog." }',
    '  $tmpRaw = Join-Path $env:TEMP ("dfwia_" + [Guid]::NewGuid().ToString("N") + "." + $imgFile.FileExtension)',
    '  $tmpJpg = Join-Path $env:TEMP ("dfwia_" + [Guid]::NewGuid().ToString("N") + ".jpg")',
    '  $imgFile.SaveFile($tmpRaw)',
    '  try {',
    '    if ($imgFile.FileExtension -match "^jpe?g$") { $bytes = [IO.File]::ReadAllBytes($tmpRaw) }',
    '    else { $im = [System.Drawing.Image]::FromFile($tmpRaw); try { $im.Save($tmpJpg, [System.Drawing.Imaging.ImageFormat]::Jpeg) } finally { $im.Dispose() }; $bytes = [IO.File]::ReadAllBytes($tmpJpg) }',
    '    return @{ ok = $true; pages = @(@{ pageNumber = 1; mimeType = "image/jpeg"; imageDataUrl = ("data:image/jpeg;base64," + [Convert]::ToBase64String($bytes)) }) }',
    '  } finally {',
    '    Remove-Item $tmpRaw,$tmpJpg -Force -ErrorAction SilentlyContinue',
    '  }',
    '}',
    '',
    'function Invoke-WiaScan([string]$devId, [int]$dpi, [string]$colorMode, [string]$source) {',
    '  if ($devId -eq "wia::dialog") { return Invoke-WiaDialogScan }',
    '  $mgr = New-Object -ComObject WIA.DeviceManager',
    '  $target = $null',
    '  foreach ($info in $mgr.DeviceInfos) { if ([string]$info.DeviceID -eq $devId) { $target = $info; break } }',
    '  if (-not $target) { throw "Selected scanner is no longer connected." }',
    '  $dev = $target.Connect()',
    '  $srcCode = if ($source -eq "adf") { 1 } elseif ($source -eq "duplex") { 5 } else { 2 }',
    '  foreach ($p in $dev.Properties) { try { if ($p.PropertyID -eq 3088) { $p.Value = $srcCode } } catch {} }',
    '  $item = $dev.Items.Item(1)',
    '  $intent = if ($colorMode -eq "grayscale") { 2 } elseif ($colorMode -eq "bw") { 4 } else { 1 }',
    '  foreach ($p in $item.Properties) {',
    '    try {',
    '      if ($p.PropertyID -eq 6146) { $p.Value = $intent }',
    '      elseif ($p.PropertyID -eq 6147 -or $p.PropertyID -eq 6148) { $p.Value = $dpi }',
    '    } catch {}',
    '  }',
    '  $wiaBmp = "{B96B3CAB-0728-11D3-9D7B-0000F81EF32E}"; $wiaJpg = "{B96B3CAE-0728-11D3-9D7B-0000F81EF32E}"',
    '  $maxP = if ($source -eq "adf" -or $source -eq "duplex") { 40 } else { 1 }',
    '  $pages = New-Object System.Collections.ArrayList',
    '  for ($i = 1; $i -le $maxP; $i++) {',
    '    $imgFile = $null',
    '    try { try { $imgFile = $item.Transfer($wiaJpg) } catch { $imgFile = $item.Transfer($wiaBmp) } } catch { if ($pages.Count -gt 0) { break }; throw $_.Exception.Message }',
    '    if (-not $imgFile) { break }',
    '    $tmpRaw = Join-Path $env:TEMP ("dfscan_" + [Guid]::NewGuid().ToString("N") + "." + $imgFile.FileExtension)',
    '    $tmpJpg = Join-Path $env:TEMP ("dfscan_" + [Guid]::NewGuid().ToString("N") + ".jpg")',
    '    $imgFile.SaveFile($tmpRaw)',
    '    try {',
    '      if ($imgFile.FileExtension -match "^jpe?g$") { $bytes = [IO.File]::ReadAllBytes($tmpRaw) }',
    '      else { $im = [System.Drawing.Image]::FromFile($tmpRaw); try { $im.Save($tmpJpg, [System.Drawing.Imaging.ImageFormat]::Jpeg) } finally { $im.Dispose() }; $bytes = [IO.File]::ReadAllBytes($tmpJpg) }',
    '      [void]$pages.Add(@{ pageNumber = ($pages.Count + 1); mimeType = "image/jpeg"; imageDataUrl = ("data:image/jpeg;base64," + [Convert]::ToBase64String($bytes)) })',
    '    } finally { Remove-Item $tmpRaw,$tmpJpg -Force -ErrorAction SilentlyContinue }',
    '    if ($source -eq "flatbed") { break }',
    '    $more = $false',
    '    foreach ($p in $dev.Properties) { try { if ($p.PropertyID -eq 3087 -and (([int]$p.Value -band 1) -ne 0)) { $more = $true } } catch {} }',
    '    if (-not $more) { break }',
    '  }',
    '  if ($pages.Count -eq 0) { throw "Scanner did not return any page." }',
    '  return @{ ok = $true; pages = @($pages) }',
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
    '    if ($method -eq "GET" -and ($path -eq "/" -or $path -eq "/scanner")) {',
    '      Write-HtmlBytes $ctx $ScannerHtmlBytes',
    '      continue',
    '    }',
    '',
    '    if ($method -eq "GET" -and $path -eq "/status") {',
    '      Write-Json $ctx @{ ok = $true; service = "docflow-usb-bridge"; version = "1.4.0"; platform = "windows"; port = $BoundPort; capabilities = @("usb-tokens", "scanners", "escl", "local-ui", "wia-dialog") }',
    '      continue',
    '    }',
    '',
    '    if ($method -eq "GET" -and $path -eq "/certificates") {',
    '      $snap = Get-UsbTokenSnapshot',
    '      Write-Json $ctx $snap',
    '      continue',
    '    }',
    '',
    '    if ($method -eq "GET" -and $path -eq "/scanners") {',
    '      Write-Json $ctx (Get-WiaScanners)',
    '      continue',
    '    }',
    '',
    '    if ($method -eq "POST" -and $path -eq "/scanners/probe") {',
    '      $reader = New-Object System.IO.StreamReader($ctx.Request.InputStream, [System.Text.Encoding]::UTF8)',
    '      $payload = ($reader.ReadToEnd()) | ConvertFrom-Json',
    '      $reader.Close()',
    '      try {',
    '        $res = Probe-EsclScanner ([string]$payload.address)',
    '        $statusCode = if ($res.ok) { 200 } else { 400 }',
    '        Write-Json $ctx $res $statusCode',
    '      } catch {',
    '        Write-Json $ctx @{ ok = $false; error = $_.Exception.Message } 400',
    '      }',
    '      continue',
    '    }',
    '',
    '    if ($method -eq "POST" -and $path -eq "/scanners/scan") {',
    '      $reader = New-Object System.IO.StreamReader($ctx.Request.InputStream, [System.Text.Encoding]::UTF8)',
    '      $payload = ($reader.ReadToEnd()) | ConvertFrom-Json',
    '      $reader.Close()',
    '      try {',
    '        $devId = [string]$payload.deviceId',
    '        $dpi = if ($payload.dpi) { [int]$payload.dpi } else { 200 }',
    '        $cm = if ($payload.colorMode) { [string]$payload.colorMode } else { "color" }',
    '        $src = if ($payload.source) { [string]$payload.source } else { "flatbed" }',
    '        $psize = if ($payload.paperSize) { [string]$payload.paperSize } else { "A4" }',
    '        $res = if ($devId.StartsWith("escl::") -or $devId -match "^https?://") { Invoke-EsclScan $devId $dpi $cm $src $psize } else { Invoke-WiaScan $devId $dpi $cm $src }',
    '        Write-Json $ctx $res 200',
    '      } catch {',
    '        Write-Json $ctx @{ ok = $false; error = $_.Exception.Message } 500',
    '      }',
    '      continue',
    '    }',
    '',
    '    if ($method -eq "POST" -and $path -eq "/sign-raw") {',
    '      $reader = New-Object System.IO.StreamReader($ctx.Request.InputStream, [System.Text.Encoding]::UTF8)',
    '      $rawBody = $reader.ReadToEnd()',
    '      $reader.Close()',
    '      $payload = $rawBody | ConvertFrom-Json',
    '      $thumb = ([string]$payload.thumbprint) -replace "\\s+", ""',
    '      $rawB64 = if ($payload.dataB64) { [string]$payload.dataB64 } else { [string]$payload.attrsDerB64 }',
    '      $dataBytes = [Convert]::FromBase64String($rawB64)',
    '      $pin = if ($payload.pin) { [string]$payload.pin } else { "" }',
    '',
    '      if (-not ("DocFlowBridgeUsbSigner" -as [type])) {',
    '        try {',
    "          $csBridge = @'",
    'using System;',
    'using System.Runtime.InteropServices;',
    'using System.Security.Cryptography;',
    'using System.Security.Cryptography.X509Certificates;',
    'using System.Text;',
    'public static class DocFlowBridgeUsbSigner {',
    '  private const uint CRYPT_ACQUIRE_ALLOW_NCRYPT_KEY_FLAG = 0x00010000u;',
    '  private const uint CRYPT_ACQUIRE_PREFER_NCRYPT_KEY_FLAG = 0x00020000u;',
    '  private const uint CERT_NCRYPT_KEY_SPEC = 0xFFFFFFFFu;',
    '  private const uint AT_KEYEXCHANGE = 1u;',
    '  private const uint AT_SIGNATURE = 2u;',
    '  private const uint PP_KEYEXCHANGE_PIN = 32u;',
    '  private const uint PP_SIGNATURE_PIN = 33u;',
    '  private const uint CALG_SHA_256 = 0x0000800Cu;',
    '  private const uint HP_HASHVAL = 0x0002u;',
    '  private const uint BCRYPT_PAD_PKCS1 = 0x00000002u;',
    '  [StructLayout(LayoutKind.Sequential)] private struct BCRYPT_PKCS1_PADDING_INFO { [MarshalAs(UnmanagedType.LPWStr)] public string pszAlgId; }',
    '  [DllImport("crypt32.dll", SetLastError = true)] private static extern bool CryptAcquireCertificatePrivateKey(IntPtr pCert, uint dwFlags, IntPtr pvParameters, out IntPtr ph, out uint pdwKeySpec, out bool pfFree);',
    '  [DllImport("advapi32.dll", SetLastError = true)] private static extern bool CryptReleaseContext(IntPtr hProv, uint dwFlags);',
    '  [DllImport("advapi32.dll", SetLastError = true)] private static extern bool CryptSetProvParam(IntPtr hProv, uint dwParam, byte[] pbData, uint dwFlags);',
    '  [DllImport("advapi32.dll", SetLastError = true)] private static extern bool CryptCreateHash(IntPtr hProv, uint Algid, IntPtr hKey, uint dwFlags, out IntPtr phHash);',
    '  [DllImport("advapi32.dll", SetLastError = true)] private static extern bool CryptHashData(IntPtr hHash, byte[] pbData, uint dwDataLen, uint dwFlags);',
    '  [DllImport("advapi32.dll", SetLastError = true)] private static extern bool CryptSetHashParam(IntPtr hHash, uint dwParam, byte[] pbData, uint dwFlags);',
    '  [DllImport("advapi32.dll", SetLastError = true)] private static extern bool CryptSignHash(IntPtr hHash, uint dwKeySpec, string sDesc, uint dwFlags, byte[] pbSig, ref uint pdwSigLen);',
    '  [DllImport("advapi32.dll", SetLastError = true)] private static extern bool CryptDestroyHash(IntPtr hHash);',
    '  [DllImport("ncrypt.dll", CharSet = CharSet.Unicode)] private static extern int NCryptFreeObject(IntPtr hObj);',
    '  [DllImport("ncrypt.dll", CharSet = CharSet.Unicode)] private static extern int NCryptSetProperty(IntPtr hObj, string pszProp, byte[] pbIn, int cbIn, uint dwFlags);',
    '  [DllImport("ncrypt.dll", CharSet = CharSet.Unicode)] private static extern int NCryptSignHash(IntPtr hKey, ref BCRYPT_PKCS1_PADDING_INFO pPad, byte[] pbHash, int cbHash, byte[] pbSig, int cbSig, out int pcbRes, uint dwFlags);',
    '  public static bool IsPinOrCancel(int c) { uint u = unchecked((uint)c); return u == 0x8010006Eu || u == 0x8010006Bu || u == 0x8010006Cu || u == 0x80090036u || u == 0x800704C7u || u == 1223u; }',
    '  private static bool Verify(X509Certificate2 cert, byte[] data, byte[] sig) { try { using (RSA p = RSACertificateExtensions.GetRSAPublicKey(cert)) { return p != null && p.VerifyData(data, sig, HashAlgorithmName.SHA256, RSASignaturePadding.Pkcs1); } } catch { return false; } }',
    '  private static byte[] FixEndian(X509Certificate2 cert, byte[] data, byte[] raw, bool le) { byte[] a = (byte[])raw.Clone(); if (le) Array.Reverse(a); if (Verify(cert, data, a)) return a; byte[] b = (byte[])raw.Clone(); if (!le) Array.Reverse(b); if (Verify(cert, data, b)) return b; return a; }',
    '  private static byte[] TrySign(X509Certificate2 cert, byte[] data, byte[] hash, string pin, uint flags, out int err) {',
    '    err = 0; IntPtr h = IntPtr.Zero; uint ks = 0; bool fr = false;',
    '    if (!CryptAcquireCertificatePrivateKey(cert.Handle, flags, IntPtr.Zero, out h, out ks, out fr)) { err = Marshal.GetLastWin32Error(); return null; }',
    '    try {',
    '      if (ks == CERT_NCRYPT_KEY_SPEC) {',
    '        if (!string.IsNullOrEmpty(pin)) { byte[] pb = Encoding.Unicode.GetBytes(pin + (char)0); NCryptSetProperty(h, "SmartCardPin", pb, pb.Length, 0); }',
    '        var pad = new BCRYPT_PKCS1_PADDING_INFO { pszAlgId = "SHA256" }; int n = 0;',
    '        int st = NCryptSignHash(h, ref pad, hash, hash.Length, null, 0, out n, BCRYPT_PAD_PKCS1);',
    '        if (st != 0 || n <= 0) { err = st; return null; }',
    '        byte[] sig = new byte[n]; int act = 0;',
    '        st = NCryptSignHash(h, ref pad, hash, hash.Length, sig, sig.Length, out act, BCRYPT_PAD_PKCS1);',
    '        if (st != 0 || act <= 0) { err = st; return null; }',
    '        if (act != sig.Length) Array.Resize(ref sig, act);',
    '        return FixEndian(cert, data, sig, false);',
    '      } else {',
    '        if (!string.IsNullOrEmpty(pin)) { byte[] pa = Encoding.ASCII.GetBytes(pin + (char)0); uint p1 = (ks == AT_SIGNATURE) ? PP_SIGNATURE_PIN : PP_KEYEXCHANGE_PIN; if (!CryptSetProvParam(h, p1, pa, 0)) CryptSetProvParam(h, p1 == PP_SIGNATURE_PIN ? PP_KEYEXCHANGE_PIN : PP_SIGNATURE_PIN, pa, 0); }',
    '        IntPtr hh = IntPtr.Zero; if (!CryptCreateHash(h, CALG_SHA_256, IntPtr.Zero, 0, out hh)) { err = Marshal.GetLastWin32Error(); return null; }',
    '        try {',
    '          if (!CryptHashData(hh, data, (uint)data.Length, 0) && !CryptSetHashParam(hh, HP_HASHVAL, hash, 0)) { err = Marshal.GetLastWin32Error(); return null; }',
    '          uint spec = (ks == AT_SIGNATURE || ks == AT_KEYEXCHANGE) ? ks : AT_SIGNATURE; uint sl = 0;',
    '          if (!CryptSignHash(hh, spec, null, 0, null, ref sl)) { int e1 = Marshal.GetLastWin32Error(); if (IsPinOrCancel(e1)) { err = e1; return null; } spec = (spec == AT_SIGNATURE) ? AT_KEYEXCHANGE : AT_SIGNATURE; sl = 0; if (!CryptSignHash(hh, spec, null, 0, null, ref sl)) { err = Marshal.GetLastWin32Error(); return null; } }',
    '          byte[] sig = new byte[sl]; if (!CryptSignHash(hh, spec, null, 0, sig, ref sl)) { err = Marshal.GetLastWin32Error(); return null; }',
    '          if (sl != (uint)sig.Length) Array.Resize(ref sig, (int)sl);',
    '          return FixEndian(cert, data, sig, true);',
    '        } finally { if (hh != IntPtr.Zero) CryptDestroyHash(hh); }',
    '      }',
    '    } finally { if (fr && h != IntPtr.Zero) { if (ks == CERT_NCRYPT_KEY_SPEC) NCryptFreeObject(h); else CryptReleaseContext(h, 0); } }',
    '  }',
    '  public static byte[] Sign(X509Certificate2 cert, byte[] data, string pin) {',
    '    byte[] hash; using (var s = SHA256.Create()) { hash = s.ComputeHash(data); }',
    '    int e1 = 0; byte[] r = TrySign(cert, data, hash, pin, CRYPT_ACQUIRE_ALLOW_NCRYPT_KEY_FLAG | CRYPT_ACQUIRE_PREFER_NCRYPT_KEY_FLAG, out e1);',
    '    if (r != null && r.Length > 0) return r;',
    '    if (IsPinOrCancel(e1)) throw new CryptographicException("USB token PIN rejected or cancelled (0x" + unchecked((uint)e1).ToString("X8") + ").");',
    '    int e2 = 0; r = TrySign(cert, data, hash, pin, 0u, out e2);',
    '    if (r != null && r.Length > 0) return r;',
    '    int fc = e2 != 0 ? e2 : e1;',
    '    throw new CryptographicException("Windows CryptoAPI/CNG error 0x" + unchecked((uint)fc).ToString("X8"));',
    '  }',
    '}',
    "'@",
    '          Add-Type -TypeDefinition $csBridge -ReferencedAssemblies System.Core, System.Security -ErrorAction Stop',
    '        } catch {}',
    '      }',
    '',
    '      $cert = $null',
    '      $openedStore = $null',
    '      foreach ($locName in @("CurrentUser", "LocalMachine")) {',
    '        $st = New-Object System.Security.Cryptography.X509Certificates.X509Store("My", $locName)',
    '        $st.Open([System.Security.Cryptography.X509Certificates.OpenFlags]::ReadOnly)',
    '        $found = $st.Certificates.Find([System.Security.Cryptography.X509Certificates.X509FindType]::FindByThumbprint, $thumb, $false)',
    '        if ($found.Count -gt 0) { $cert = $found[0]; $openedStore = $st; break }',
    '        $st.Close()',
    '      }',
    '      if (-not $cert) {',
    '        Write-Json $ctx @{ ok = $false; error = "Selected USB token certificate is no longer connected." } 404',
    '        continue',
    '      }',
    '      try {',
    '        $sig = $null',
    '        $nativeErr = $null',
    '        if ("DocFlowBridgeUsbSigner" -as [type]) {',
    '          try { $sig = [DocFlowBridgeUsbSigner]::Sign($cert, $dataBytes, $pin) } catch { $nativeErr = $_.Exception.Message }',
    '        }',
    '        if (-not $sig -or $sig.Length -eq 0) {',
    '          $sha = [System.Security.Cryptography.SHA256]::Create()',
    '          $hashBytes = $sha.ComputeHash($dataBytes)',
    '          $rsa = $null',
    '          try { $rsa = [System.Security.Cryptography.X509Certificates.RSACertificateExtensions]::GetRSAPrivateKey($cert) } catch {}',
    '          if (-not $rsa) { try { $rsa = $cert.PrivateKey } catch {} }',
    '          if (-not $rsa) { throw $(if ($nativeErr) { $nativeErr } else { "No RSA private key available on this USB token certificate." }) }',
    '          if ($rsa -is [System.Security.Cryptography.RSACng]) {',
    '            if ($pin) { try { $pb = [System.Text.Encoding]::Unicode.GetBytes($pin + [char]0); $rsa.Key.SetProperty((New-Object System.Security.Cryptography.CngProperty("SmartCardPin", $pb, [System.Security.Cryptography.CngPropertyOptions]::None))) } catch {} }',
    '            $sig = $rsa.SignData($dataBytes, [System.Security.Cryptography.HashAlgorithmName]::SHA256, [System.Security.Cryptography.RSASignaturePadding]::Pkcs1)',
    '          } elseif ($rsa -is [System.Security.Cryptography.RSACryptoServiceProvider]) {',
    '            try {',
    '              $sig = $rsa.SignHash($hashBytes, [System.Security.Cryptography.CryptoConfig]::MapNameToOID("SHA256"))',
    '            } catch {',
    '              $info = $rsa.CspKeyContainerInfo',
    '              $csp = New-Object System.Security.Cryptography.CspParameters(24, $info.ProviderName, $info.KeyContainerName)',
    '              $csp.KeyNumber = [int]$info.KeyNumber',
    '              $csp.Flags = [System.Security.Cryptography.CspProviderFlags]::UseExistingKey',
    '              if ($info.MachineKeyStore) { $csp.Flags = $csp.Flags -bor [System.Security.Cryptography.CspProviderFlags]::UseMachineKeyStore }',
    '              if ($pin) { $sp = New-Object System.Security.SecureString; foreach ($ch in $pin.ToCharArray()) { $sp.AppendChar($ch) }; $sp.MakeReadOnly(); $csp.KeyPassword = $sp }',
    '              $aesRsa = New-Object System.Security.Cryptography.RSACryptoServiceProvider($csp)',
    '              try { $sig = $aesRsa.SignHash($hashBytes, [System.Security.Cryptography.CryptoConfig]::MapNameToOID("SHA256")) } finally { $aesRsa.Dispose() }',
    '            }',
    '          } else {',
    '            $sig = $rsa.SignData($dataBytes, [System.Security.Cryptography.HashAlgorithmName]::SHA256, [System.Security.Cryptography.RSASignaturePadding]::Pkcs1)',
    '          }',
    '        }',
    '        Write-Json $ctx @{ ok = $true; signatureB64 = [Convert]::ToBase64String($sig) }',
    '      } catch {',
    '        Write-Json $ctx @{ ok = $false; error = $_.Exception.Message } 500',
    '      } finally {',
    '        if ($openedStore) { try { $openedStore.Close() } catch {} }',
    '      }',
    '      continue',
    '    }',
    '',
    '    if ($method -eq "POST" -and $path -eq "/sign-cms") {',
    '      $reader = New-Object System.IO.StreamReader($ctx.Request.InputStream, [System.Text.Encoding]::UTF8)',
    '      $rawBody = $reader.ReadToEnd()',
    '      $reader.Close()',
    '      $payload = $rawBody | ConvertFrom-Json',
    '      $thumb = ([string]$payload.thumbprint) -replace "\\s+", ""',
    '      $dataBytes = [Convert]::FromBase64String([string]$payload.dataB64)',
    '      $pin = if ($payload.pin) { [string]$payload.pin } else { "" }',
    '      $cert = $null',
    '      $openedStore = $null',
    '      foreach ($locName in @("CurrentUser", "LocalMachine")) {',
    '        $st = New-Object System.Security.Cryptography.X509Certificates.X509Store("My", $locName)',
    '        $st.Open([System.Security.Cryptography.X509Certificates.OpenFlags]::ReadOnly)',
    '        $found = $st.Certificates.Find([System.Security.Cryptography.X509Certificates.X509FindType]::FindByThumbprint, $thumb, $false)',
    '        if ($found.Count -gt 0) { $cert = $found[0]; $openedStore = $st; break }',
    '        $st.Close()',
    '      }',
    '      if (-not $cert) {',
    '        Write-Json $ctx @{ ok = $false; error = "Selected USB token certificate is no longer connected." } 404',
    '        continue',
    '      }',
    '      try {',
    '        if ($pin) {',
    '          try {',
    '            $rsaTmp = [System.Security.Cryptography.X509Certificates.RSACertificateExtensions]::GetRSAPrivateKey($cert)',
    '            if ($rsaTmp -is [System.Security.Cryptography.RSACng]) {',
    '              $pb = [System.Text.Encoding]::Unicode.GetBytes($pin + [char]0)',
    '              $rsaTmp.Key.SetProperty((New-Object System.Security.Cryptography.CngProperty("SmartCardPin", $pb, [System.Security.Cryptography.CngPropertyOptions]::None)))',
    '            }',
    '            if ($rsaTmp) { try { $rsaTmp.Dispose() } catch {} }',
    '          } catch {}',
    '        }',
    '        $cmsDer = $null',
    '        $lastErr = ""',
    '        foreach ($incOpt in @([System.Security.Cryptography.X509Certificates.X509IncludeOption]::ExcludeRoot, [System.Security.Cryptography.X509Certificates.X509IncludeOption]::EndCertOnly)) {',
    '          try {',
    '            $ci = New-Object System.Security.Cryptography.Pkcs.ContentInfo (,$dataBytes)',
    '            $sc = New-Object System.Security.Cryptography.Pkcs.SignedCms ($ci, $true)',
    '            $sg = New-Object System.Security.Cryptography.Pkcs.CmsSigner ($cert)',
    '            $sg.DigestAlgorithm = New-Object System.Security.Cryptography.Oid("2.16.840.1.101.3.4.2.1")',
    '            $sg.IncludeOption = $incOpt',
    '            $sg.SignedAttributes.Add((New-Object System.Security.Cryptography.Pkcs.Pkcs9SigningTime))',
    '            $sc.ComputeSignature($sg, $false)',
    '            $cmsDer = $sc.Encode()',
    '            break',
    '          } catch {',
    '            $lastErr = $_.Exception.Message',
    '          }',
    '        }',
    '        if (-not $cmsDer -or $cmsDer.Length -eq 0) { throw $(if ($lastErr) { $lastErr } else { "USB token failed to produce PKCS#7 signature." }) }',
    '        Write-Json $ctx @{ ok = $true; cmsDerB64 = [Convert]::ToBase64String($cmsDer) }',
    '      } catch {',
    '        Write-Json $ctx @{ ok = $false; error = $_.Exception.Message } 500',
    '      } finally {',
    '        if ($openedStore) { try { $openedStore.Close() } catch {} }',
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
    '# Stop any older running bridge instance so updated scanner & USB token endpoints activate immediately',
    'try {',
    '  Get-CimInstance Win32_Process -Filter "Name=\'powershell.exe\'" -ErrorAction SilentlyContinue | Where-Object { $_.CommandLine -like "*docflow-usb-bridge.ps1*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }',
    '  Start-Sleep -Milliseconds 400',
    '} catch {}',
    '',
    '# Install & start lightweight Local Hardware Bridge (127.0.0.1:47219: USB/Wi-Fi/LAN Scanners + USB DSC Tokens)',
    '$BridgeScript = Join-Path $InstallDir "docflow-usb-bridge.ps1"',
    '$BridgeLauncher = Join-Path $InstallDir "start-usb-bridge.vbs"',
    `$BridgeB64 = "${bridgeB64}"`,
    '[IO.File]::WriteAllBytes($BridgeScript, [Convert]::FromBase64String($BridgeB64))',
    '',
    '# Verify bridge PowerShell syntax before starting in background',
    '[void][scriptblock]::Create([IO.File]::ReadAllText($BridgeScript, [Text.Encoding]::UTF8))',
    '',
    '$VbsContent = "Set sh = CreateObject(""WScript.Shell"")" + [Environment]::NewLine + "sh.Run ""powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File """"" + $BridgeScript + """"""", 0, False"',
    '[IO.File]::WriteAllText($BridgeLauncher, $VbsContent, [Text.Encoding]::ASCII)',
    '',
    '# Register auto-start on Windows sign-in (HKCU Run, no admin required)',
    '$RunKey = "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run"',
    'New-Item -Path $RunKey -Force | Out-Null',
    'Set-ItemProperty -Path $RunKey -Name "DocFlowUsbTokenBridge" -Value "wscript.exe `"$BridgeLauncher`""',
    '',
    '# Start bridge silently right now and verify loopback health with scanner API',
    'Start-Process -FilePath "wscript.exe" -ArgumentList "`"$BridgeLauncher`"" -WindowStyle Hidden',
    '$BridgeReadyPort = 0',
    'for ($w = 0; $w -lt 10; $w++) {',
    '  Start-Sleep -Milliseconds 350',
    '  foreach ($chkPort in @(47219, 47220)) {',
    '    foreach ($chkHost in @("127.0.0.1", "localhost")) {',
    '      try {',
    '        $st = Invoke-WebRequest -Uri ("http://" + $chkHost + ":" + $chkPort + "/status") -UseBasicParsing -TimeoutSec 2',
    '        if ($st.StatusCode -eq 200 -and $st.Content -match "scanners") { $BridgeReadyPort = $chkPort; break }',
    '      } catch {}',
    '    }',
    '    if ($BridgeReadyPort -gt 0) { break }',
    '  }',
    '  if ($BridgeReadyPort -gt 0) { break }',
    '}',
    'if ($BridgeReadyPort -gt 0) {',
    '  Write-Host ("123PDFWORLD Hardware Bridge (Scanners + USB DSC Tokens) is LIVE on http://127.0.0.1:" + $BridgeReadyPort + ".") -ForegroundColor Green',
    '  Write-Host ("Direct zero-CORS scanner page: http://127.0.0.1:" + $BridgeReadyPort + "/scanner") -ForegroundColor Cyan',
    '} else {',
    '  $ErrLog = Join-Path $InstallDir "bridge-error.log"',
    '  if (Test-Path $ErrLog) {',
    '    Write-Host ("Bridge startup error: " + (Get-Content -LiteralPath $ErrLog -Raw)) -ForegroundColor Red',
    '  } else {',
    '    Write-Host "123PDFWORLD Hardware Bridge installed. If Refresh Scanners does not connect, allow Local Network Access in your browser or open http://127.0.0.1:47219/scanner." -ForegroundColor Yellow',
    '  }',
    '}',
  ];
}

/**
 * Standalone Offline PDF Reader Installer for Windows (Reader-only, no full-app offline caching of other services).
 * Includes crisp .pdf file icons + automatic USB DSC Token & Scanner Bridge service.
 */
export function buildWindowsReaderInstallerScript(appUrl = getAppOrigin()): string {
  const safeUrl = appUrl.replace(/"/g, '').replace(/'/g, '');
  const lines = [
    '@echo off',
    'setlocal',
    'set "DOCFLOW_SELF=%~f0"',
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "$m = \'###DOCFLOW_\' + \'PS_START###\'; $raw = Get-Content -LiteralPath $env:DOCFLOW_SELF -Raw -Encoding UTF8; $code = $raw.Substring($raw.IndexOf($m) + $m.Length); & ([scriptblock]::Create($code))"',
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
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "$m = \'###DOCFLOW_\' + \'PS_START###\'; $raw = Get-Content -LiteralPath $env:DOCFLOW_SELF -Raw -Encoding UTF8; $code = $raw.Substring($raw.IndexOf($m) + $m.Length); & ([scriptblock]::Create($code))"',
    'pause',
    'exit /b %errorlevel%',
    '###DOCFLOW_PS_START###',
    '# 123PDFWORLD Local Hardware Bridge Installer for Windows (Scanners + USB DSC Tokens, No Admin Required)',
    '$ErrorActionPreference = "Stop"',
    '$InstallDir = Join-Path $env:LOCALAPPDATA "DocFlowReader"',
    'New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null',
    'Write-Host "Enabling 123PDFWORLD Scanner & USB Token Bridge (127.0.0.1:47219)..." -ForegroundColor Cyan',
    ...windowsInstallUsbBridgeBlock(),
    'Write-Host ""',
    'Write-Host "Done! Return to 123PDFWORLD and click Refresh Scanners to scan from USB, Network, or Wi-Fi printers (and auto-detect USB DSC tokens)." -ForegroundColor Green',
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
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "$m = \'###DOCFLOW_\' + \'PS_START###\'; $raw = Get-Content -LiteralPath $env:DOCFLOW_SELF -Raw -Encoding UTF8; $code = $raw.Substring($raw.IndexOf($m) + $m.Length); & ([scriptblock]::Create($code))"',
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
  const scannerHtmlB64 =
    typeof btoa === 'function'
      ? btoa(unescape(encodeURIComponent(localBridgeScannerHtml())))
      : '';
  return `#!/usr/bin/env python3
"""123PDFWORLD Local Hardware Bridge for Linux (127.0.0.1:47219 - Loopback Only).
Auto-detects connected PKCS#11 USB DSC tokens and USB/SANE/Network/Wi-Fi eSCL scanners.
"""
import base64
import hashlib
import ipaddress
import json
import os
import re
import shutil
import ssl
import subprocess
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

SCANNER_HTML_BYTES = base64.b64decode("${scannerHtmlB64}")

ALLOWED_ORIGIN_RE = re.compile(
    r"^https?://(127\\.0\\.0\\.1|localhost)(:\\d+)?$|^https://(www\\.)?(123pdfworld\\.com|docflowpdf\\.online)$|^https://[a-z0-9.-]+\\.(run\\.app|web\\.app|firebaseapp\\.com)$"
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

def classify_scanner_conn(text):
    low = (text or "").lower()
    if re.search(r"wifi|wi-fi|wireless|airscan|escl|mopria|bonjour|mdns", low):
        return "wifi"
    if re.search(r"wsd|network|net:|lan|tcp|http|192\\.168\\.|10\\.|172\\.|dnssd|ipp", low):
        return "network"
    return "usb"

def is_local_scanner_host(hostname):
    h = (hostname or "").strip().lower().strip("[]")
    if not h:
        return False
    if h in ("localhost", "127.0.0.1", "::1"):
        return True
    if h.endswith((".local", ".lan", ".home", ".localdomain")) or re.match(r"^[a-z0-9][a-z0-9-]{0,62}$", h):
        return True
    try:
        ip = ipaddress.ip_address(h)
        if str(ip).startswith("169.254."):
            return False
        return ip.is_private
    except ValueError:
        return False

def normalize_escl_url(raw):
    val = (raw or "").strip()
    if val.startswith("escl::"):
        val = val[6:]
    if not re.match(r"^https?://", val, re.I):
        val = "http://" + val
    p = urllib.parse.urlparse(val)
    if p.scheme not in ("http", "https") or not is_local_scanner_host(p.hostname):
        raise ValueError("Only local Wi-Fi/LAN scanner addresses (192.168.x.x, 10.x.x.x, 172.16-31.x.x, or .local) are allowed.")
    base_path = (p.path or "").rstrip("/")
    if not re.search(r"/eSCL$", base_path, re.I):
        base_path = base_path + "/eSCL"
    return f"{p.scheme}://{p.netloc}{base_path}"

def escl_http(url, method="GET", data=None, headers=None, timeout=45):
    ctx = ssl._create_unverified_context()
    hdrs = dict(headers or {})
    hdrs.setdefault("Connection", "close")
    opener = urllib.request.build_opener(
        urllib.request.ProxyHandler({}),
        urllib.request.HTTPSHandler(context=ctx),
    )
    req = urllib.request.Request(url, data=data, headers=hdrs, method=method)
    try:
        with opener.open(req, timeout=timeout) as resp:
            return resp.status, dict(resp.headers), resp.read(), resp.geturl()
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read(), url

def probe_escl_scanner(raw_addr):
    t = (raw_addr or "").strip()
    cands = []
    if re.match(r"^https?://", t, re.I) or t.startswith("escl::"):
        cands.append(normalize_escl_url(t))
    elif ":" in t:
        cands.extend([normalize_escl_url("http://" + t), normalize_escl_url("https://" + t)])
    else:
        cands.extend([
            normalize_escl_url("http://" + t),
            normalize_escl_url("https://" + t),
            normalize_escl_url(f"http://{t}:8080"),
            normalize_escl_url(f"https://{t}:8080"),
            normalize_escl_url(f"http://{t}:9095"),
        ])
    last_err = "Could not reach scanner eSCL endpoint."
    for base in cands:
        try:
            code, _hdrs, body, final_url = escl_http(base + "/ScannerCapabilities", timeout=5)
            xml = body.decode("utf-8", errors="ignore")
            if 200 <= code < 300 and "ScannerCapabilities" in xml:
                final_base = re.sub(r"/ScannerCapabilities.*$", "", final_url, flags=re.I).rstrip("/") or base
                m = re.search(r"<(?:[a-z0-9_-]+:)?MakeAndModel[^>]*>([^<]+)<", xml, re.I)
                model = m.group(1).strip() if m else "Wi-Fi / Network Scanner"
                return {
                    "ok": True,
                    "scanner": {
                        "id": "escl::" + final_base,
                        "name": model,
                        "manufacturer": model.split()[0] if model else "Network MFP",
                        "connection": "wifi",
                        "backend": "escl",
                        "endpointUrl": final_base,
                        "supportsFlatbed": ("Platen" in xml) or ("Adf" not in xml),
                        "supportsAdf": "Adf" in xml,
                        "supportsDuplex": "AdfDuplex" in xml,
                        "resolutions": [150, 200, 300],
                    },
                }
        except Exception as exc:
            last_err = str(exc)
    return {"ok": False, "error": last_err}

def scan_escl(device_id, payload):
    base = normalize_escl_url(device_id)
    dpi = int(payload.get("dpi") or 200)
    source = str(payload.get("source") or "flatbed").lower()
    is_feeder = source in ("adf", "duplex")
    in_src = "Feeder" if is_feeder else "Platen"
    cm_raw = str(payload.get("colorMode") or "color").lower()
    cm = "BlackAndWhite1" if cm_raw == "bw" else ("Grayscale8" if cm_raw == "grayscale" else "RGB24")
    ps = str(payload.get("paperSize") or "A4").upper()
    w, h = (2550, 3300) if ps == "LETTER" else ((2550, 4200) if ps == "LEGAL" else (2480, 3508))
    dup = f"<scan:Duplex>{'true' if source == 'duplex' else 'false'}</scan:Duplex>" if is_feeder else ""
    xml_body = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<scan:ScanSettings xmlns:scan="http://schemas.hp.com/imaging/escl/2011/05/03" xmlns:pwg="http://www.pwg.org/schemas/2010/12/sm">'
        f"<pwg:Version>2.6</pwg:Version><pwg:ScanRegions><pwg:ScanRegion><pwg:Height>{h}</pwg:Height>"
        f"<pwg:ContentRegionUnits>escl:ThreeHundredthsOfInches</pwg:ContentRegionUnits><pwg:Width>{w}</pwg:Width>"
        f"<pwg:XOffset>0</pwg:XOffset><pwg:YOffset>0</pwg:YOffset></pwg:ScanRegion></pwg:ScanRegions>"
        f"<pwg:InputSource>{in_src}</pwg:InputSource>{dup}<scan:ColorMode>{cm}</scan:ColorMode>"
        f"<pwg:DocumentFormat>image/jpeg</pwg:DocumentFormat><scan:XResolution>{dpi}</scan:XResolution><scan:YResolution>{dpi}</scan:YResolution>"
        "</scan:ScanSettings>"
    ).encode("utf-8")
    code, hdrs, _, _ = escl_http(base + "/ScanJobs", method="POST", data=xml_body, headers={"Content-Type": "text/xml; charset=utf-8"}, timeout=45)
    if code < 200 or code >= 300:
        fallback_xml = (
            '<?xml version="1.0" encoding="UTF-8"?>'
            '<scan:ScanSettings xmlns:scan="http://schemas.hp.com/imaging/escl/2011/05/03" xmlns:pwg="http://www.pwg.org/schemas/2010/12/sm">'
            f"<pwg:Version>2.0</pwg:Version><pwg:InputSource>{in_src}</pwg:InputSource><scan:ColorMode>{cm}</scan:ColorMode>"
            f"<pwg:DocumentFormat>image/jpeg</pwg:DocumentFormat><scan:XResolution>{dpi}</scan:XResolution><scan:YResolution>{dpi}</scan:YResolution>"
            "</scan:ScanSettings>"
        ).encode("utf-8")
        code, hdrs, _, _ = escl_http(base + "/ScanJobs", method="POST", data=fallback_xml, headers={"Content-Type": "text/xml; charset=utf-8"}, timeout=45)
    if code < 200 or code >= 300:
        raise RuntimeError(f"Scanner rejected scan job (HTTP {code}).")
    loc = hdrs.get("Location") or hdrs.get("location") or ""
    if not loc:
        raise RuntimeError("Scanner did not return a Job Location header.")
    job_url = loc.rstrip("/") if re.match(r"^https?://", loc, re.I) else urllib.parse.urljoin(base + "/", loc).rstrip("/")
    pages = []
    max_pages = 40 if is_feeder else 1
    try:
        for _ in range(max_pages):
            got = False
            for _try in range(10):
                c2, h2, b2, _ = escl_http(job_url + "/NextDocument", method="GET", timeout=120)
                if c2 == 503:
                    time.sleep(1.2)
                    continue
                if c2 == 404:
                    break
                if 200 <= c2 < 300 and b2:
                    ct = (h2.get("Content-Type") or "image/jpeg").split(";")[0].strip()
                    if not ct.startswith("image/"):
                        ct = "image/jpeg"
                    pages.append({"pageNumber": len(pages) + 1, "mimeType": ct, "imageDataUrl": f"data:{ct};base64,{base64.b64encode(b2).decode('ascii')}"})
                    got = True
                break
            if not got:
                break
    finally:
        try:
            escl_http(job_url, method="DELETE", timeout=3)
        except Exception:
            pass
    if not pages:
        raise RuntimeError("Scanner returned no pages. Load paper and try again.")
    return {"ok": True, "pages": pages}

def list_linux_scanners():
    scanners = []
    if shutil.which("scanimage"):
        try:
            out = subprocess.run(["scanimage", "-f", "%d|||%v|||%m|||%t%n"], capture_output=True, text=True, timeout=10).stdout
            for line in out.splitlines():
                if "|||" not in line:
                    continue
                parts = line.strip().split("|||")
                dev_id, vendor, model = parts[0], parts[1] if len(parts) > 1 else "", parts[2] if len(parts) > 2 else ""
                name = (f"{vendor} {model}").strip() or dev_id
                scanners.append({
                    "id": dev_id, "name": name, "manufacturer": vendor or "SANE",
                    "connection": classify_scanner_conn(f"{dev_id} {name}"), "backend": "sane",
                    "supportsFlatbed": True, "supportsAdf": True, "supportsDuplex": True, "resolutions": [150, 200, 300, 600],
                })
        except Exception:
            pass
    if shutil.which("avahi-browse"):
        for svc, proto in (("_uscan._tcp", "http"), ("_uscans._tcp", "https")):
            try:
                out = subprocess.run(["avahi-browse", "-t", "-r", "-p", svc], capture_output=True, text=True, timeout=4).stdout
                for line in out.splitlines():
                    if not line.startswith("="):
                        continue
                    cols = line.split(";")
                    if len(cols) < 9:
                        continue
                    ip, port = cols[7].strip(), cols[8].strip()
                    if not is_local_scanner_host(ip):
                        continue
                    name = cols[3].replace("\\\\032", " ").strip() or f"Wi-Fi Scanner ({ip})"
                    txt = ";".join(cols[9:])
                    rs = re.search(r"rs=([^\"\\s;]+)", txt, re.I)
                    rs_path = (rs.group(1).lstrip("/") if rs else "eSCL")
                    base = f"{proto}://{ip}:{port or (443 if proto == 'https' else 80)}/{rs_path}"
                    if not any(s.get("endpointUrl") == base for s in scanners):
                        scanners.append({
                            "id": "escl::" + base, "name": name, "manufacturer": name.split()[0],
                            "connection": "wifi", "backend": "escl", "endpointUrl": base,
                            "supportsFlatbed": True, "supportsAdf": "adf" in txt.lower(), "supportsDuplex": "duplex=t" in txt.lower(),
                            "resolutions": [150, 200, 300],
                        })
            except Exception:
                pass
    return {"ok": True, "platform": "linux", "scanners": scanners}

def scan_linux_sane(device_id, payload):
    dpi = str(int(payload.get("dpi") or 200))
    cm = {"color": "Color", "grayscale": "Gray", "bw": "Lineart"}.get(str(payload.get("colorMode") or "color").lower(), "Color")
    src = str(payload.get("source") or "flatbed").lower()
    is_feeder = src in ("adf", "duplex")
    tmp_dir = tempfile.mkdtemp(prefix="docflow-scan-")
    try:
        args = ["scanimage", "-d", device_id, "--resolution", dpi, "--mode", cm, "--format=jpeg"]
        if src == "adf":
            args += ["--source", "ADF"]
        elif src == "duplex":
            args += ["--source", "ADF Duplex"]
        pages = []
        if is_feeder:
            pattern = os.path.join(tmp_dir, "page_%03d.jpg")
            subprocess.run(args + [f"--batch={pattern}", "--batch-count=40"], capture_output=True, timeout=180)
            for fname in sorted(f for f in os.listdir(tmp_dir) if f.endswith(".jpg")):
                with open(os.path.join(tmp_dir, fname), "rb") as fh:
                    b = fh.read()
                if b:
                    pages.append({"pageNumber": len(pages) + 1, "mimeType": "image/jpeg", "imageDataUrl": "data:image/jpeg;base64," + base64.b64encode(b).decode("ascii")})
        else:
            out_p = os.path.join(tmp_dir, "page_001.jpg")
            res = subprocess.run(args + ["-o", out_p], capture_output=True, text=True, timeout=90)
            if res.returncode != 0 or not os.path.exists(out_p):
                subprocess.run(["scanimage", "-d", device_id, "--resolution", dpi, "--format=jpeg", "-o", out_p], capture_output=True, text=True, timeout=90)
            if os.path.exists(out_p):
                with open(out_p, "rb") as fh:
                    b = fh.read()
                if b:
                    pages.append({"pageNumber": 1, "mimeType": "image/jpeg", "imageDataUrl": "data:image/jpeg;base64," + base64.b64encode(b).decode("ascii")})
        if not pages:
            raise RuntimeError("Scanner returned no pages. Install sane-utils / sane-airscan and check paper feed.")
        return {"ok": True, "pages": pages}
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)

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
        req_hdrs = self.headers.get("Access-Control-Request-Headers") or "Content-Type, Access-Control-Request-Private-Network"
        self.send_header("Access-Control-Allow-Headers", req_hdrs)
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

    def _html(self, body_bytes):
        self.send_response(200)
        self._cors()
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body_bytes)))
        self.end_headers()
        self.wfile.write(body_bytes)

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self):
        clean_path = urllib.parse.urlparse(self.path).path
        if clean_path in ("/", "/scanner"):
            self._html(SCANNER_HTML_BYTES)
        elif clean_path == "/status":
            self._json({"ok": True, "service": "docflow-usb-bridge", "version": "1.3.0", "platform": "linux", "capabilities": ["usb-tokens", "scanners", "escl", "local-ui"]})
        elif clean_path == "/certificates":
            self._json(list_usb_tokens_and_certs())
        elif clean_path == "/scanners":
            self._json(list_linux_scanners())
        else:
            self._json({"ok": False, "error": "Not found"}, 404)

    def do_POST(self):
        try:
            clean_path = urllib.parse.urlparse(self.path).path
            length = int(self.headers.get("Content-Length", "0"))
            payload = json.loads(self.rfile.read(length).decode("utf-8") or "{}")
            if clean_path == "/scanners/probe":
                res = probe_escl_scanner(payload.get("address", ""))
                self._json(res, 200 if res.get("ok") else 400)
                return
            if clean_path == "/scanners/scan":
                dev_id = str(payload.get("deviceId") or "")
                if not dev_id:
                    self._json({"ok": False, "error": "Missing scanner deviceId."}, 400)
                    return
                res = scan_escl(dev_id, payload) if (dev_id.startswith("escl::") or re.match(r"^https?://", dev_id, re.I)) else scan_linux_sane(dev_id, payload)
                self._json(res, 200)
                return
            if clean_path != "/sign-raw":
                self._json({"ok": False, "error": "Not found"}, 404)
                return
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
    for _port in (47219, 47220):
        try:
            srv = ThreadingHTTPServer(("127.0.0.1", _port), Handler)
            srv.serve_forever()
            break
        except OSError:
            continue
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

# Install lightweight local Hardware Bridge (127.0.0.1:47219)
pkill -f "docflow-usb-bridge.py" 2>/dev/null || true
cat > "$BRIDGE_SCRIPT" <<'DOCFLOW_PY_EOF'
${pyBridge}
DOCFLOW_PY_EOF
chmod +x "$BRIDGE_SCRIPT"

cat > "$AUTOSTART_DIR/docflow-usb-bridge.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=123PDFWORLD Hardware Bridge
Exec=python3 $BRIDGE_SCRIPT
Hidden=false
NoDisplay=true
X-GNOME-Autostart-enabled=true
EOF

if command -v python3 >/dev/null 2>&1; then
  nohup python3 "$BRIDGE_SCRIPT" >/dev/null 2>&1 &
  echo "123PDFWORLD Hardware Bridge started on http://127.0.0.1:47219 (direct scanner page: http://127.0.0.1:47219/scanner)."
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
# 123PDFWORLD Hardware Bridge Installer for Linux (Scanners + USB DSC Tokens)
set -euo pipefail
DATA_DIR="$HOME/.local/share/docflow-reader"
BRIDGE_SCRIPT="$DATA_DIR/docflow-usb-bridge.py"
AUTOSTART_DIR="$HOME/.config/autostart"
mkdir -p "$DATA_DIR" "$AUTOSTART_DIR"

pkill -f "docflow-usb-bridge.py" 2>/dev/null || true
cat > "$BRIDGE_SCRIPT" <<'DOCFLOW_PY_EOF'
${pyBridge}
DOCFLOW_PY_EOF
chmod +x "$BRIDGE_SCRIPT"

cat > "$AUTOSTART_DIR/docflow-usb-bridge.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=123PDFWORLD Hardware Bridge
Exec=python3 $BRIDGE_SCRIPT
Hidden=false
NoDisplay=true
X-GNOME-Autostart-enabled=true
EOF

nohup python3 "$BRIDGE_SCRIPT" >/dev/null 2>&1 &
echo "123PDFWORLD Hardware Bridge started on http://127.0.0.1:47219!"
echo "Direct zero-CORS scanner page: http://127.0.0.1:47219/scanner"
echo "Tip: Install sane-utils & sane-airscan for USB/Wi-Fi scanners, and opensc & pcscd for USB smart card tokens."
`;
}

// Backward-compatible aliases & hardware bridge helpers
export const buildWindowsInstallerScript = buildWindowsReaderInstallerScript;
export const buildLinuxInstallerScript = buildLinuxReaderInstallerScript;
export const buildWindowsScannerBridgeScript = buildWindowsUsbBridgeScript;
export const buildLinuxScannerBridgeScript = buildLinuxUsbBridgeScript;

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
