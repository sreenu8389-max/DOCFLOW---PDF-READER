import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Download,
  ExternalLink,
  Loader2,
  Network,
  Plus,
  Printer,
  RefreshCw,
  ScanLine,
  Trash2,
  Usb,
  Wifi,
  X,
} from 'lucide-react';
import {
  ALLOWED_LOCAL_BRIDGE_ORIGIN_RE,
  buildLocalBridgeScannerWindowUrl,
  discoverPhysicalScanners,
  getActiveScannerBridgeBaseUrl,
  isEmbeddedInIframe,
  isWebUsbScannerSupported,
  probeAndSaveNetworkScanner,
  removeSavedNetworkScanner,
  requestWebUsbScannerPermission,
  scanPagesFromPhysicalScanner,
  type PhysicalScannerDevice,
  type ScannedHardwarePage,
  type ScannerColorMode,
  type ScannerPaperSize,
  type ScannerSourceMode,
} from '../lib/scannerBridge';
import {
  buildLinuxScannerBridgeScript,
  buildWindowsScannerBridgeScript,
  downloadTextFile,
} from '../lib/desktopInstallers';

interface HardwareScannerPanelProps {
  onPagesScanned: (
    pages: ScannedHardwarePage[],
    meta: { scannerName: string; autoDetectCorners: boolean },
  ) => Promise<void>;
  onClose?: () => void;
  existingPageCount: number;
}

function connectionLabel(dev: PhysicalScannerDevice): string {
  const connText =
    dev.connection === 'wifi'
      ? 'Wi-Fi'
      : dev.connection === 'network'
        ? 'Network LAN'
        : 'USB';
  const backendText =
    dev.backend === 'wia'
      ? 'Windows WIA'
      : dev.backend === 'sane'
        ? 'Linux SANE'
        : dev.backend === 'escl'
          ? 'AirScan / Mopria'
          : 'WebUSB Detected';
  return `${connText} · ${backendText}`;
}

export const HardwareScannerPanel: React.FC<HardwareScannerPanelProps> = ({
  onPagesScanned,
  onClose,
  existingPageCount,
}) => {
  const [bridgeConnected, setBridgeConnected] = useState(false);
  const [bridgeHasScannerApi, setBridgeHasScannerApi] = useState(false);
  const [bridgePlatform, setBridgePlatform] = useState('');
  const [scanners, setScanners] = useState<PhysicalScannerDevice[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [discovering, setDiscovering] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  // Network / Wi-Fi scanner addition form
  const [networkAddress, setNetworkAddress] = useState('');
  const [networkLabel, setNetworkLabel] = useState('');
  const [probingNetwork, setProbingNetwork] = useState(false);

  // Scan parameters
  const [source, setSource] = useState<ScannerSourceMode>('flatbed');
  const [dpi, setDpi] = useState<number>(200);
  const [colorMode, setColorMode] = useState<ScannerColorMode>('color');
  const [paperSize, setPaperSize] = useState<ScannerPaperSize>('A4');
  const [autoDetectCorners, setAutoDetectCorners] = useState(false);

  const webUsbSupported = isWebUsbScannerSupported();
  const inIframe = isEmbeddedInIframe();

  const refreshScanners = useCallback(async (quiet = false) => {
    if (!quiet) {
      setDiscovering(true);
      setErrorMsg('');
    }
    try {
      const snap = await discoverPhysicalScanners();
      setBridgeConnected(snap.bridgeConnected);
      setBridgeHasScannerApi(snap.bridgeHasScannerApi);
      setBridgePlatform(snap.bridgePlatform);
      setScanners(snap.scanners);
      setSelectedId((prev) => {
        if (prev && snap.scanners.some((s) => s.id === prev)) return prev;
        const preferred = snap.scanners.find((s) => s.backend !== 'webusb') || snap.scanners[0];
        return preferred ? preferred.id : '';
      });
    } finally {
      setDiscovering(false);
    }
  }, []);

  useEffect(() => {
    void refreshScanners(false);
  }, [refreshScanners]);

  useEffect(() => {
    const handleBridgeMessage = async (event: MessageEvent) => {
      if (!ALLOWED_LOCAL_BRIDGE_ORIGIN_RE.test(event.origin)) return;
      const data = event.data as {
        type?: string;
        pages?: ScannedHardwarePage[];
        scannerName?: string;
      } | null;
      if (!data || data.type !== 'DOCFLOW_BRIDGE_SCANNED_PAGES' || !Array.isArray(data.pages)) {
        return;
      }
      const validPages = data.pages.filter(
        (p) =>
          p &&
          typeof p.imageDataUrl === 'string' &&
          p.imageDataUrl.startsWith('data:image/'),
      );
      if (validPages.length === 0) return;
      const name = String(data.scannerName || 'Local Hardware Scanner');
      setErrorMsg('');
      setInfoMsg(`Importing ${validPages.length} scanned ${validPages.length === 1 ? 'page' : 'pages'} from ${name}...`);
      try {
        await onPagesScanned(validPages, {
          scannerName: name,
          autoDetectCorners,
        });
        setInfoMsg(
          `Added ${validPages.length} scanned ${validPages.length === 1 ? 'page' : 'pages'} from ${name}.`,
        );
      } catch (err) {
        setInfoMsg('');
        setErrorMsg(err instanceof Error ? err.message : 'Failed to import scanned pages.');
      }
    };
    window.addEventListener('message', handleBridgeMessage);
    return () => window.removeEventListener('message', handleBridgeMessage);
  }, [onPagesScanned, autoDetectCorners]);

  const selectedScanner = scanners.find((s) => s.id === selectedId) || scanners[0] || null;

  const localBridgeWindowUrl = buildLocalBridgeScannerWindowUrl({
    deviceId: selectedScanner?.id,
    scannerName: selectedScanner?.name,
    address: networkAddress.trim() || undefined,
    dpi,
    colorMode,
    source,
    paperSize,
  });
  const bridgeStatusUrl = `${getActiveScannerBridgeBaseUrl().replace(/\/+$/, '')}/status`;

  const handleAddNetworkScanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!networkAddress.trim()) return;
    setProbingNetwork(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      const res = await probeAndSaveNetworkScanner(networkAddress, networkLabel);
      setNetworkAddress('');
      setNetworkLabel('');
      await refreshScanners(true);
      setSelectedId(res.scanner.id);
      if (res.verifiedOnline) {
        setInfoMsg(`Connected to ${res.scanner.name} over Wi-Fi / LAN.`);
      } else {
        setInfoMsg(
          res.note ||
            `Saved ${res.scanner.name}. Start the 123PDFWORLD Hardware Bridge for direct LAN scanning.`,
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to connect to network scanner.');
    } finally {
      setProbingNetwork(false);
    }
  };

  const handleDetectWebUsb = async () => {
    setErrorMsg('');
    setInfoMsg('');
    try {
      const dev = await requestWebUsbScannerPermission();
      await refreshScanners(true);
      setSelectedId(dev.id);
      setInfoMsg(
        bridgeHasScannerApi
          ? `USB device "${dev.name}" detected. Click Refresh to bind via OS scanner driver.`
          : `USB device "${dev.name}" detected by browser. Run the Hardware Bridge below to scan directly through its WIA/SANE driver.`,
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'NotFoundError') return;
      setErrorMsg(err instanceof Error ? err.message : 'Could not access USB scanner.');
    }
  };

  const handleRemoveSaved = async (scannerId: string) => {
    removeSavedNetworkScanner(scannerId);
    await refreshScanners(true);
  };

  const handleStartHardwareScan = async () => {
    if (!selectedScanner || scanning) return;
    setScanning(true);
    setErrorMsg('');
    setInfoMsg(
      source === 'flatbed'
        ? `Scanning page from ${selectedScanner.name} (${dpi} DPI)...`
        : `Scanning feeder pages from ${selectedScanner.name} (${dpi} DPI)...`,
    );
    try {
      const scannedPages = await scanPagesFromPhysicalScanner(selectedScanner, {
        dpi,
        colorMode,
        source,
        paperSize,
      });
      await onPagesScanned(scannedPages, {
        scannerName: selectedScanner.name,
        autoDetectCorners,
      });
      setInfoMsg(
        `Added ${scannedPages.length} scanned ${scannedPages.length === 1 ? 'page' : 'pages'} from ${selectedScanner.name}.`,
      );
    } catch (err) {
      setInfoMsg('');
      setErrorMsg(err instanceof Error ? err.message : 'Direct scan failed.');
    } finally {
      setScanning(false);
    }
  };

  const handleDownloadWindowsBridge = () => {
    downloadTextFile(
      '123PDFWORLD-Scanner-USB-Bridge-Windows.bat',
      buildWindowsScannerBridgeScript(),
      'application/bat;charset=utf-8',
    );
    setInfoMsg(
      'Downloaded Windows Bridge. Double-click the .bat file once, then click Refresh Scanners.',
    );
  };

  const handleDownloadLinuxBridge = () => {
    downloadTextFile(
      '123pdfworld-scanner-usb-bridge-linux.sh',
      buildLinuxScannerBridgeScript(),
      'text/x-shellscript;charset=utf-8',
    );
    setInfoMsg(
      'Downloaded Linux Bridge. Run chmod +x 123pdfworld-scanner-usb-bridge-linux.sh && ./123pdfworld-scanner-usb-bridge-linux.sh, then click Refresh.',
    );
  };

  const renderConnIcon = (conn: PhysicalScannerDevice['connection']) => {
    if (conn === 'wifi') return <Wifi className="w-4 h-4 text-blue-600 shrink-0" />;
    if (conn === 'network') return <Network className="w-4 h-4 text-indigo-600 shrink-0" />;
    return <Usb className="w-4 h-4 text-emerald-600 shrink-0" />;
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 lg:p-8">
      <div className="max-w-5xl mx-auto space-y-5">
        {/* Top Studio Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <Printer className="w-5 h-5 text-blue-600 shrink-0" />
              <h3 className="font-display text-lg font-bold tracking-tight text-slate-900">
                Direct USB, Network &amp; Wi-Fi Scanner
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
              {bridgeConnected && bridgeHasScannerApi ? (
                <span className="font-semibold text-emerald-700">
                  Hardware Bridge Connected ({bridgePlatform || 'Desktop'})
                </span>
              ) : bridgeConnected ? (
                <span className="font-semibold text-amber-700">
                  Bridge Needs Update for Physical Scanners
                </span>
              ) : (
                <span className="font-medium text-slate-600">
                  Browser Mode (Wi-Fi AirScan / WebUSB)
                </span>
              )}
              <span aria-hidden="true">·</span>
              <span>
                {scanners.length} {scanners.length === 1 ? 'device' : 'devices'} ready
              </span>
              {existingPageCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{existingPageCount} pages in queue</span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void refreshScanners(false)}
              disabled={discovering || scanning}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-blue-300 hover:text-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${discovering ? 'animate-spin' : ''}`} />
              Refresh Scanners
            </button>
            {webUsbSupported && (
              <button
                type="button"
                onClick={() => void handleDetectWebUsb()}
                disabled={scanning}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <Usb className="w-3.5 h-3.5 text-emerald-600" />
                Detect USB
              </button>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                <X className="w-4 h-4" />
                Close
              </button>
            )}
          </div>
        </div>

        {/* Embedded Iframe Notice (Chrome blocks fetch to 127.0.0.1 inside cross-origin preview frames) */}
        {inIframe && !bridgeConnected && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 max-w-2xl">
              <p className="font-semibold">
                Embedded preview frames block direct background connections to local printers and 127.0.0.1.
              </p>
              <p className="text-amber-900/90">
                Open 123PDFWORLD in a normal browser tab, or launch the Local Bridge Scanner directly after running the .bat/.sh bridge.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={typeof window !== 'undefined' ? window.location.href : 'https://123pdfworld.com/'}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open in Full Browser Tab
              </a>
              <a
                href={localBridgeWindowUrl}
                target="_blank"
                rel="opener"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-blue-700 bg-white border border-blue-200 hover:border-blue-400 transition-colors whitespace-nowrap"
              >
                <ScanLine className="w-3.5 h-3.5" />
                Open Local Bridge Scanner
              </a>
            </div>
          </div>
        )}

        {/* Status / Error Feedback */}
        {errorMsg && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start justify-between gap-3"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMsg('')}
              className="text-rose-700 hover:text-rose-900 font-semibold shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {infoMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2.5">
            {scanning ? (
              <Loader2 className="w-4 h-4 text-emerald-700 animate-spin shrink-0" />
            ) : (
              <Check className="w-4 h-4 text-emerald-700 shrink-0" />
            )}
            <span>{infoMsg}</span>
          </div>
        )}

        {/* Main 2-Column Workspace: Devices & Network Setup (Left) + Scan Settings & Action (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Device List + Add Wi-Fi/LAN MFP */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-sm font-bold text-slate-900">
                  Connected Scanners &amp; Multi-Function Printers
                </h4>
                <span className="text-xs text-slate-500 tabular-nums">
                  {discovering ? 'Searching...' : `${scanners.length} found`}
                </span>
              </div>

              {discovering ? (
                <div className="py-8 flex items-center justify-center gap-2.5 text-xs text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                  <span>Scanning USB, Network LAN, and Wi-Fi devices...</span>
                </div>
              ) : scanners.length === 0 ? (
                <div className="py-6 px-4 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-2.5">
                  <Printer className="w-7 h-7 text-slate-400 mx-auto" />
                  <p className="text-sm font-semibold text-slate-800">
                    No scanners detected yet
                  </p>
                  <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                    Add your Wi-Fi or LAN printer IP address below, or start the lightweight 123PDFWORLD Hardware Bridge to auto-detect USB &amp; installed OS scanners (HP, Canon, Epson, Brother, Xerox, Ricoh).
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {scanners.map((dev) => {
                    const isSelected = selectedScanner?.id === dev.id;
                    return (
                      <div
                        key={dev.id}
                        onClick={() => setSelectedId(dev.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedId(dev.id);
                          }
                        }}
                        className={`px-4 py-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-blue-50/70'
                            : 'bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              isSelected ? 'border-blue-600 bg-blue-600' : 'border-slate-300'
                            }`}
                          >
                            {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                          </span>
                          {renderConnIcon(dev.connection)}
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {dev.name}
                            </p>
                            <p className="text-xs text-slate-500 truncate">
                              {connectionLabel(dev)}
                              {dev.endpointUrl ? ` · ${dev.endpointUrl.replace(/^https?:\/\//i, '')}` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {dev.savedLocally && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleRemoveSaved(dev.id);
                              }}
                              title="Remove saved network scanner"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Add Wi-Fi / Network MFP by IP or Hostname */}
              <form
                onSubmit={handleAddNetworkScanner}
                className="pt-4 border-t border-slate-200 space-y-3"
              >
                <div>
                  <h5 className="text-xs font-bold text-slate-800">
                    Connect Wi-Fi or Network Printer by IP / Hostname (AirScan &amp; Mopria eSCL)
                  </h5>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Works with modern Wi-Fi &amp; Ethernet MFPs (HP, Canon, Epson, Brother, Xerox, Kyocera, Pantum).
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <input
                    type="text"
                    value={networkAddress}
                    onChange={(e) => setNetworkAddress(e.target.value)}
                    placeholder="IP or Hostname (e.g. 192.168.1.50)"
                    className="sm:col-span-6 px-3 py-2 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:bg-white focus:border-blue-500"
                  />
                  <input
                    type="text"
                    value={networkLabel}
                    onChange={(e) => setNetworkLabel(e.target.value)}
                    placeholder="Label (optional)"
                    className="sm:col-span-3 px-3 py-2 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:bg-white focus:border-blue-500"
                  />
                  <button
                    type="submit"
                    disabled={!networkAddress.trim() || probingNetwork}
                    className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap"
                  >
                    {probingNetwork ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                    {probingNetwork ? 'Testing...' : 'Connect'}
                  </button>
                </div>
              </form>
            </div>

            {/* Hardware Bridge Setup Strip (shown when local bridge isn't active or needs upgrade) */}
            {(!bridgeConnected || !bridgeHasScannerApi) && (
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5">
                <div className="space-y-1">
                  <h4 className="font-display text-sm font-bold text-slate-900">
                    Enable Automatic USB, WIA/SANE &amp; Local Wi-Fi Scanning
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Run our lightweight local Hardware Bridge once (no admin required). If Chrome still blocks background connections to 127.0.0.1 due to Local Network Access or preview-frame restrictions, click <strong>Open Local Bridge Scanner</strong> to scan directly with zero CORS blocks and auto-send pages back here.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleDownloadWindowsBridge}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 hover:border-blue-300 hover:text-blue-700 transition-colors whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5 text-blue-600" />
                    Windows Scanner Bridge (.bat)
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadLinuxBridge}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 hover:border-emerald-300 hover:text-emerald-700 transition-colors whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-600" />
                    Linux Scanner Bridge (.sh)
                  </button>
                  <a
                    href={localBridgeWindowUrl}
                    target="_blank"
                    rel="opener"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open Local Bridge Scanner
                  </a>
                  <a
                    href={bridgeStatusUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors whitespace-nowrap"
                  >
                    Verify Bridge Running
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Right: Scan Settings & Direct Scan Trigger */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
            <div className="space-y-1 pb-3 border-b border-slate-100">
              <h4 className="font-display text-sm font-bold text-slate-900">
                Scan Settings
              </h4>
              <p className="text-xs text-slate-500 truncate">
                {selectedScanner
                  ? `${selectedScanner.name} · ${connectionLabel(selectedScanner)}`
                  : 'Select or connect a scanner to configure'}
              </p>
            </div>

            {/* Paper Source */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 block">
                Paper Source
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
                {(
                  [
                    { id: 'flatbed', label: 'Flatbed' },
                    { id: 'adf', label: 'Feeder (ADF)' },
                    { id: 'duplex', label: 'Duplex' },
                  ] as Array<{ id: ScannerSourceMode; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSource(opt.id)}
                    className={`px-2 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      source === opt.id
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Resolution (DPI) */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 block">
                Resolution (DPI)
              </label>
              <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-xl">
                {[150, 200, 300, 600].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setDpi(val)}
                    className={`px-2 py-2 rounded-lg text-xs font-semibold tabular-nums transition-colors whitespace-nowrap ${
                      dpi === val
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>
            </div>

            {/* Color Mode */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 block">
                Color Mode
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
                {(
                  [
                    { id: 'color', label: 'Color' },
                    { id: 'grayscale', label: 'Grayscale' },
                    { id: 'bw', label: 'B&W' },
                  ] as Array<{ id: ScannerColorMode; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setColorMode(opt.id)}
                    className={`px-2 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      colorMode === opt.id
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Paper Size */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 block">
                Paper Size
              </label>
              <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-xl">
                {(['A4', 'Letter', 'Legal', 'Auto'] as ScannerPaperSize[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setPaperSize(sz)}
                    className={`px-2 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      paperSize === sz
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            {/* Auto-Crop Option */}
            <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoDetectCorners}
                onChange={(e) => setAutoDetectCorners(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-xs text-slate-600 leading-snug">
                Auto-detect page corners (enable for small receipts or ID cards placed on flatbed glass)
              </span>
            </label>

            {/* Primary Direct Scan Button */}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => void handleStartHardwareScan()}
                disabled={!selectedScanner || scanning}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-xs disabled:opacity-50 transition-colors"
              >
                {scanning ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {source === 'flatbed' ? 'Scanning Page...' : 'Scanning Feeder Batch...'}
                  </>
                ) : (
                  <>
                    <ScanLine className="w-4 h-4" />
                    {source === 'flatbed'
                      ? 'Scan Page Now'
                      : source === 'duplex'
                        ? 'Scan Duplex Batch'
                        : 'Scan Feeder Pages'}
                  </>
                )}
              </button>

              {!bridgeConnected && (
                <a
                  href={localBridgeWindowUrl}
                  target="_blank"
                  rel="opener"
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 hover:border-blue-300 hover:text-blue-700 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-blue-600" />
                  Scan via Local Bridge Window (Zero-CORS)
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
