import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  Eraser,
  FileKey2,
  KeyRound,
  PenTool,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Type,
  Upload,
  Usb,
  X,
} from 'lucide-react';
import {
  createLocalDigitalIdentity,
  deleteDigitalIdentity,
  exportIdentityCertPem,
  importPemDigitalIdentity,
  importPkcs12DigitalIdentity,
  listDigitalIdentities,
  renderCertificateStampDataUrl,
  type CertificateSigningRequest,
  type StoredDigitalIdentity,
} from '../lib/pdfCertSign';
import {
  isWebUsbSupported,
  usbCertToDigitalIdentity,
  useUsbTokenAutoDetect,
  type UsbTokenAutoDetectState,
} from '../lib/usbTokenBridge';
import {
  buildLinuxUsbBridgeScript,
  buildWindowsUsbBridgeScript,
  downloadTextFile,
} from '../lib/desktopInstallers';

interface SignatureModalProps {
  open: boolean;
  onClose: () => void;
  onApply: (dataUrl: string, certRequest?: CertificateSigningRequest) => void;
  defaultSignerName?: string;
  defaultSignerEmail?: string;
  initialMode?: SigMode;
  usbTokens?: UsbTokenAutoDetectState;
}

export type SigMode = 'draw' | 'type' | 'upload' | 'certificate';

export const SignatureModal: React.FC<SignatureModalProps> = ({
  open,
  onClose,
  onApply,
  defaultSignerName,
  defaultSignerEmail,
  initialMode,
  usbTokens: externalUsbTokens,
}) => {
  const [mode, setMode] = useState<SigMode>(initialMode || 'draw');
  const [inkColor, setInkColor] = useState('#0F172A');
  const [typedName, setTypedName] = useState(defaultSignerName || 'Alex Rivera');
  const [typedStyle, setTypedStyle] = useState<'cursive' | 'serif'>('cursive');
  const [uploadedUrl, setUploadedUrl] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  // Live USB Token Auto-Detection (reuses viewer state if passed in, else polls while modal is open)
  const internalUsbTokens = useUsbTokenAutoDetect(open && mode === 'certificate' && !externalUsbTokens);
  const usbTokens = externalUsbTokens || internalUsbTokens;

  // Digital Certificate state
  const [identities, setIdentities] = useState<StoredDigitalIdentity[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [selectedUsbThumbprint, setSelectedUsbThumbprint] = useState<string>('');
  const [usbPin, setUsbPin] = useState<string>('');
  const [certSubView, setCertSubView] = useState<'usb' | 'select' | 'create' | 'import'>('usb');
  const [certBusy, setCertBusy] = useState(false);
  const [certError, setCertError] = useState('');

  // Create Digital ID fields
  const [newCn, setNewCn] = useState(defaultSignerName || '');
  const [newEmail, setNewEmail] = useState(defaultSignerEmail || '');
  const [newOrg, setNewOrg] = useState('');
  const [newCountry, setNewCountry] = useState('IN');

  // Import Certificate fields (.p12/.pfx or .pem)
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importKeyFile, setImportKeyFile] = useState<File | null>(null);
  const [importPassword, setImportPassword] = useState('');

  // Signing metadata
  const [signReason, setSignReason] = useState('I approve this document');
  const [signLocation, setSignLocation] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialMode) setMode(initialMode);
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    void listDigitalIdentities().then((list) => {
      if (!active) return;
      setIdentities(list);
      if (list.length > 0 && !selectedId) {
        setSelectedId(list[0].id);
      }
      // Prefer USB Token view when any USB token/cert is detected; else local IDs if present
      if (usbTokens.certificates.length > 0 || usbTokens.usbDevices.length > 0) {
        setCertSubView('usb');
      } else if (list.length > 0 && certSubView !== 'usb') {
        setCertSubView('select');
      }
    });
    return () => {
      active = false;
    };
  }, [open, selectedId, usbTokens.certificates.length, usbTokens.usbDevices.length]);

  useEffect(() => {
    if (usbTokens.certificates.length > 0) {
      if (!selectedUsbThumbprint || !usbTokens.certificates.some((c) => c.thumbprint === selectedUsbThumbprint)) {
        setSelectedUsbThumbprint(usbTokens.certificates[0].thumbprint);
      }
    }
  }, [usbTokens.certificates, selectedUsbThumbprint]);

  useEffect(() => {
    if (!open || mode !== 'draw') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [open, mode]);

  const selectedIdentity = useMemo(
    () => identities.find((i) => i.id === selectedId) || identities[0] || null,
    [identities, selectedId],
  );

  const selectedUsbCert = useMemo(
    () => usbTokens.certificates.find((c) => c.thumbprint === selectedUsbThumbprint) || usbTokens.certificates[0] || null,
    [usbTokens.certificates, selectedUsbThumbprint],
  );

  const activeCertIdentity = useMemo(() => {
    if (certSubView === 'usb' && selectedUsbCert) {
      return usbCertToDigitalIdentity(selectedUsbCert);
    }
    if (certSubView === 'select' && selectedIdentity) {
      return selectedIdentity;
    }
    return null;
  }, [certSubView, selectedUsbCert, selectedIdentity]);

  const certPreviewUrl = useMemo(() => {
    if (mode !== 'certificate' || !activeCertIdentity) return '';
    return renderCertificateStampDataUrl({
      identity: activeCertIdentity,
      reason: signReason,
      location: signLocation || 'Local Device',
      signedAtIso: new Date().toISOString(),
      usbTokenMeta:
        certSubView === 'usb' && selectedUsbCert
          ? {
              thumbprint: selectedUsbCert.thumbprint,
              tokenLabel: selectedUsbCert.tokenLabel,
              providerName: selectedUsbCert.providerName,
              isHardwareToken: selectedUsbCert.isHardwareToken,
              slotId: selectedUsbCert.slotId,
              keyId: selectedUsbCert.keyId,
            }
          : undefined,
    });
  }, [mode, activeCertIdentity, certSubView, selectedUsbCert, signReason, signLocation]);

  if (!open) return null;

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPointerPos(e);
    drawingRef.current = true;
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPointerPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  };

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateDigitalId = async () => {
    setCertError('');
    if (!newCn.trim()) {
      setCertError('Enter your full name for the Digital ID certificate.');
      return;
    }
    setCertBusy(true);
    try {
      const created = await createLocalDigitalIdentity({
        commonName: newCn,
        email: newEmail,
        organization: newOrg,
        country: newCountry,
      });
      const updated = await listDigitalIdentities();
      setIdentities(updated);
      setSelectedId(created.id);
      setCertSubView('select');
    } catch (err) {
      setCertError(err instanceof Error ? err.message : 'Failed to generate Digital ID.');
    } finally {
      setCertBusy(false);
    }
  };

  const handleImportCertificate = async () => {
    setCertError('');
    if (!importFile) {
      setCertError('Choose a .p12 / .pfx certificate or .pem / .crt file.');
      return;
    }
    setCertBusy(true);
    try {
      const lower = importFile.name.toLowerCase();
      let imported: StoredDigitalIdentity;
      if (lower.endsWith('.p12') || lower.endsWith('.pfx')) {
        const bytes = new Uint8Array(await importFile.arrayBuffer());
        imported = await importPkcs12DigitalIdentity(bytes, importPassword);
      } else {
        const certText = await importFile.text();
        const keyText = importKeyFile ? await importKeyFile.text() : undefined;
        imported = await importPemDigitalIdentity(certText, keyText);
      }
      const updated = await listDigitalIdentities();
      setIdentities(updated);
      setSelectedId(imported.id);
      setImportFile(null);
      setImportKeyFile(null);
      setImportPassword('');
      setCertSubView('select');
    } catch (err) {
      setCertError(err instanceof Error ? err.message : 'Failed to import certificate.');
    } finally {
      setCertBusy(false);
    }
  };

  const handleDeleteIdentity = async (id: string) => {
    await deleteDigitalIdentity(id);
    const updated = await listDigitalIdentities();
    setIdentities(updated);
    if (selectedId === id) {
      setSelectedId(updated[0]?.id || '');
    }
    if (updated.length === 0) {
      setCertSubView('create');
    }
  };

  const handleExportPublicCert = (identity: StoredDigitalIdentity) => {
    const pem = exportIdentityCertPem(identity);
    const blob = new Blob([pem], { type: 'application/x-pem-file' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${identity.commonName.replace(/[^A-Za-z0-9_-]+/g, '_')}.crt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleConfirm = () => {
    if (mode === 'draw' && canvasRef.current) {
      onApply(canvasRef.current.toDataURL('image/png'));
      onClose();
      return;
    }
    if (mode === 'type') {
      const c = document.createElement('canvas');
      c.width = 520;
      c.height = 160;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.fillStyle = inkColor;
        ctx.font =
          typedStyle === 'cursive'
            ? 'italic 54px "Brush Script MT", "Segoe Script", Georgia, cursive'
            : 'italic 48px Georgia, "Times New Roman", serif';
        ctx.textBaseline = 'middle';
        ctx.fillText(typedName.trim() || 'Signature', 24, 82);
      }
      onApply(c.toDataURL('image/png'));
      onClose();
      return;
    }
    if (mode === 'upload' && uploadedUrl) {
      onApply(uploadedUrl);
      onClose();
      return;
    }
    if (mode === 'certificate' && activeCertIdentity) {
      const certRequest: CertificateSigningRequest = {
        identity: activeCertIdentity,
        reason: signReason.trim() || 'I approve this document',
        location: signLocation.trim() || 'Local Device',
        signedAtIso: new Date().toISOString(),
        usbTokenMeta:
          certSubView === 'usb' && selectedUsbCert
            ? {
                thumbprint: selectedUsbCert.thumbprint,
                tokenLabel: selectedUsbCert.tokenLabel,
                providerName: selectedUsbCert.providerName,
                isHardwareToken: selectedUsbCert.isHardwareToken,
                pin: usbPin.trim() || undefined,
                slotId: selectedUsbCert.slotId,
                keyId: selectedUsbCert.keyId,
              }
            : undefined,
      };
      const stampUrl = renderCertificateStampDataUrl(certRequest);
      onApply(stampUrl, certRequest);
      onClose();
    }
  };

  const canConfirm =
    mode === 'draw' ||
    mode === 'type' ||
    (mode === 'upload' && Boolean(uploadedUrl)) ||
    (mode === 'certificate' &&
      ((certSubView === 'usb' && Boolean(selectedUsbCert)) ||
        (certSubView === 'select' && Boolean(selectedIdentity))));

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50/70">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Sign Document (eSign &amp; Certificate)</h3>
            <p className="text-[11px] text-slate-500">
              Place a handwritten eSignature or cryptographically sign with an X.509 Digital ID offline
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setMode('draw')}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                mode === 'draw' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <PenTool className="w-3.5 h-3.5" />
              Draw
            </button>
            <button
              type="button"
              onClick={() => setMode('type')}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                mode === 'type' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Type className="w-3.5 h-3.5" />
              Type
            </button>
            <button
              type="button"
              onClick={() => setMode('upload')}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                mode === 'upload' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              Upload
            </button>
            <button
              type="button"
              onClick={() => setMode('certificate')}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                mode === 'certificate'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-blue-700 hover:bg-blue-50'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              Certificate
            </button>
          </div>

          {(mode === 'draw' || mode === 'type') && (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-600">Ink color</span>
                {['#0F172A', '#1D4ED8', '#B91C1C'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setInkColor(c)}
                    className={`w-6 h-6 rounded-full border-2 ${
                      inkColor === c ? 'border-blue-600 scale-110' : 'border-slate-200'
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Ink color ${c}`}
                  />
                ))}
              </div>
              {mode === 'draw' && (
                <button
                  type="button"
                  onClick={clearCanvas}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  Clear
                </button>
              )}
            </div>
          )}

          {mode === 'draw' && (
            <div className="border border-slate-200 rounded-xl bg-slate-50 relative">
              <canvas
                ref={canvasRef}
                width={520}
                height={180}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="w-full h-44 touch-none cursor-crosshair"
              />
              <div className="absolute bottom-2 left-4 right-4 border-b border-dashed border-slate-300 pointer-events-none" />
            </div>
          )}

          {mode === 'type' && (
            <div className="space-y-3">
              <input
                type="text"
                value={typedName}
                onChange={(e) => setTypedName(e.target.value)}
                placeholder="Type your signature..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTypedStyle('cursive')}
                  className={`flex-1 py-2 text-xs font-medium border rounded-xl ${
                    typedStyle === 'cursive'
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  Script Style
                </button>
                <button
                  type="button"
                  onClick={() => setTypedStyle('serif')}
                  className={`flex-1 py-2 text-xs font-medium border rounded-xl ${
                    typedStyle === 'serif'
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  Formal Serif
                </button>
              </div>
              <div className="h-28 border border-slate-200 rounded-xl bg-slate-50 flex items-center justify-center px-4 overflow-hidden">
                <span
                  style={{
                    color: inkColor,
                    fontFamily: typedStyle === 'cursive' ? '"Brush Script MT", cursive' : 'Georgia, serif',
                    fontStyle: 'italic',
                    fontSize: '2.25rem',
                  }}
                >
                  {typedName || 'Signature'}
                </span>
              </div>
            </div>
          )}

          {mode === 'upload' && (
            <div className="space-y-3">
              <label className="flex flex-col items-center justify-center h-36 border border-dashed border-slate-300 rounded-xl bg-slate-50 hover:bg-slate-100 cursor-pointer transition-colors">
                <Upload className="w-5 h-5 text-slate-500 mb-2" />
                <span className="text-xs font-medium text-slate-700">Choose transparent PNG or signature photo</span>
                <input type="file" accept="image/*" onChange={handleUploadImage} className="hidden" />
              </label>
              {uploadedUrl && (
                <div className="p-2 border border-slate-200 rounded-xl bg-white flex justify-center">
                  <img src={uploadedUrl} alt="Uploaded signature preview" className="max-h-24 object-contain" />
                </div>
              )}
            </div>
          )}

          {mode === 'certificate' && (
            <div className="space-y-3.5">
              {/* Sub-navigation: USB Token Auto-Detect / Saved ID / New ID / Import .p12/.pem */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setCertSubView('usb');
                    setCertError('');
                    void usbTokens.refreshNow();
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                    certSubView === 'usb'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Usb className="w-3.5 h-3.5" />
                  USB Token
                  {usbTokens.certificates.length > 0 && (
                    <span className="px-1.5 py-0.2 rounded bg-emerald-600 text-white text-[10px] font-mono">
                      {usbTokens.certificates.length}
                    </span>
                  )}
                </button>
                {identities.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setCertSubView('select');
                      setCertError('');
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                      certSubView === 'select'
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Local IDs ({identities.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setCertSubView('create');
                    setCertError('');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                    certSubView === 'create'
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Create ID
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCertSubView('import');
                    setCertError('');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                    certSubView === 'import'
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <FileKey2 className="w-3.5 h-3.5" />
                  Import .p12/.pem
                </button>
              </div>

              {certSubView === 'usb' && (
                <div className="space-y-3">
                  {/* Live Auto-Detect Status Bar */}
                  <div
                    className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-2 ${
                      usbTokens.certificates.length > 0
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                        : usbTokens.bridgeConnected
                          ? 'bg-blue-50 border-blue-200 text-blue-950'
                          : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs min-w-0">
                      {usbTokens.certificates.length > 0 ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <Usb className="w-4 h-4 text-blue-600 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="font-semibold truncate">
                          {usbTokens.certificates.length > 0
                            ? `${usbTokens.certificates.length} Digital Certificate${usbTokens.certificates.length > 1 ? 's' : ''} Auto-Detected`
                            : usbTokens.bridgeConnected
                              ? 'USB Token Service Active — Plug in your USB DSC Token'
                              : usbTokens.usbDevices.length > 0
                                ? `USB Hardware Detected: ${usbTokens.usbDevices[0].productName}`
                                : 'Auto-Detect USB DSC Tokens (ePass2003, ProxKey, SafeNet, YubiKey)'}
                        </div>
                        <div className="text-[11px] opacity-80">
                          {usbTokens.bridgeConnected
                            ? 'Automatically refreshes when USB tokens are connected or removed.'
                            : 'Install the Standalone Reader (includes USB Token Service) to read certificates directly from connected USB tokens.'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void usbTokens.refreshNow()}
                      disabled={usbTokens.scanning}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg shrink-0"
                    >
                      <RefreshCw className={`w-3 h-3 ${usbTokens.scanning ? 'animate-spin' : ''}`} />
                      Rescan
                    </button>
                  </div>

                  {/* Detected USB Hardware Readers */}
                  {usbTokens.usbDevices.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {usbTokens.usbDevices.map((dev) => (
                        <span
                          key={dev.id}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-medium text-slate-700"
                        >
                          <Usb className="w-3 h-3 text-emerald-600" />
                          {dev.productName}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Auto-Detected Certificates List */}
                  {usbTokens.certificates.length > 0 ? (
                    <>
                      <div className="space-y-1.5 max-h-44 overflow-y-auto">
                        {usbTokens.certificates.map((cert) => {
                          const active = cert.thumbprint === selectedUsbCert?.thumbprint;
                          return (
                            <div
                              key={cert.thumbprint}
                              onClick={() => setSelectedUsbThumbprint(cert.thumbprint)}
                              className={`p-3 rounded-xl border cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                                active
                                  ? 'border-emerald-600 bg-emerald-50/70'
                                  : 'border-slate-200 bg-white hover:bg-slate-50'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                                  <span className="text-xs font-semibold text-slate-900 truncate">
                                    {cert.commonName}
                                  </span>
                                  <span
                                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                                      cert.isHardwareToken
                                        ? 'bg-emerald-100 text-emerald-800 font-semibold'
                                        : 'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    {cert.isHardwareToken ? 'USB TOKEN' : 'SYSTEM CERT'}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                  Issuer: {cert.issuerName} · {cert.tokenLabel || cert.providerName}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Token PIN {usbTokens.bridgePlatform === 'linux' ? '*' : '(Optional)'}
                          </label>
                          <div className="relative">
                            <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="password"
                              value={usbPin}
                              onChange={(e) => setUsbPin(e.target.value)}
                              placeholder={
                                usbTokens.bridgePlatform === 'linux'
                                  ? 'Enter token PIN'
                                  : 'Native prompt if blank'
                              }
                              autoComplete="off"
                              className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Signing Reason
                          </label>
                          <input
                            type="text"
                            value={signReason}
                            onChange={(e) => setSignReason(e.target.value)}
                            placeholder="I approve this document"
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Location
                          </label>
                          <input
                            type="text"
                            value={signLocation}
                            onChange={(e) => setSignLocation(e.target.value)}
                            placeholder="e.g., Hyderabad, IN"
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>

                      {certPreviewUrl && (
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-2.5">
                          <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 block mb-1.5">
                            Hardware USB Token DSC Stamp Preview + PKCS#7 Seal
                          </span>
                          <img
                            src={certPreviewUrl}
                            alt="USB Token Certificate Stamp Preview"
                            className="w-full max-h-32 object-contain mx-auto"
                          />
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 text-xs text-slate-600">
                      {!usbTokens.bridgeConnected ? (
                        <>
                          <p className="leading-relaxed">
                            Browsers sandbox USB smart-card private keys. To auto-detect{' '}
                            <strong>ePass2003, ProxKey, Watchdata, SafeNet &amp; YubiKey</strong>{' '}
                            tokens directly on <span className="font-mono text-[11px]">123pdfworld.com</span>,
                            either keep the <strong>123PDFWORLD Reader</strong> desktop app open or run the
                            lightweight <strong>USB Token Service</strong> (loopback{' '}
                            <span className="font-mono text-[11px]">127.0.0.1:47219</span>) below:
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                downloadTextFile(
                                  'Enable-123PDFWORLD-USB-Token-Windows.cmd',
                                  buildWindowsUsbBridgeScript(),
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Windows USB Token Service (.cmd)
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                downloadTextFile(
                                  'enable-123pdfworld-usb-token-linux.sh',
                                  buildLinuxUsbBridgeScript(),
                                  'application/x-sh;charset=utf-8',
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Linux USB Token Service (.sh)
                            </button>
                            {isWebUsbSupported() && (
                              <button
                                type="button"
                                onClick={async () => {
                                  setCertError('');
                                  try {
                                    await usbTokens.grantWebUsbAccess();
                                  } catch (err) {
                                    if (err instanceof Error && !err.message.includes('No device selected')) {
                                      setCertError(err.message);
                                    }
                                  }
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg"
                              >
                                <Usb className="w-3.5 h-3.5" />
                                Detect USB Hardware
                              </button>
                            )}
                          </div>
                        </>
                      ) : (
                        <p className="leading-relaxed">
                          USB Token Service is running. Insert your USB DSC token (and make sure its driver/middleware such as ePass2003, ProxKey, SafeNet, or OpenSC is installed) — your signing certificates will appear here automatically.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {certSubView === 'select' && selectedIdentity && (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    {identities.map((id) => {
                      const active = id.id === selectedIdentity.id;
                      return (
                        <div
                          key={id.id}
                          onClick={() => setSelectedId(id.id)}
                          className={`p-3 rounded-xl border cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                            active
                              ? 'border-blue-600 bg-blue-50/70'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                              <span className="text-xs font-semibold text-slate-900 truncate">
                                {id.commonName}
                              </span>
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                {id.source === 'self-signed' ? 'X.509 RSA-2048' : id.source.toUpperCase()}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              {[id.organization, id.email].filter(Boolean).join(' · ') || id.issuerName}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleExportPublicCert(id);
                              }}
                              title="Export public .crt certificate"
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-white hover:text-blue-600"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleDeleteIdentity(id.id);
                              }}
                              title="Delete Digital ID from this device"
                              className="p-1.5 rounded-lg text-slate-400 hover:bg-white hover:text-red-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Signing Reason
                      </label>
                      <input
                        type="text"
                        value={signReason}
                        onChange={(e) => setSignReason(e.target.value)}
                        placeholder="I approve this document"
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Location (Optional)
                      </label>
                      <input
                        type="text"
                        value={signLocation}
                        onChange={(e) => setSignLocation(e.target.value)}
                        placeholder="e.g., Hyderabad, IN"
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  {certPreviewUrl && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 block mb-1.5">
                        Certificate Stamp Preview + Embedded PKCS#7 Seal
                      </span>
                      <img
                        src={certPreviewUrl}
                        alt="Digital Certificate Stamp Preview"
                        className="w-full max-h-32 object-contain mx-auto"
                      />
                    </div>
                  )}
                </div>
              )}

              {certSubView === 'create' && (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <p className="text-xs text-slate-600">
                    Generate an offline RSA-2048 X.509 v3 Digital ID stored securely on this device
                    (like Adobe Acrobat Digital ID).
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Full Name (CN) *
                      </label>
                      <input
                        type="text"
                        value={newCn}
                        onChange={(e) => setNewCn(e.target.value)}
                        placeholder="e.g., Sreenu Kumar"
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Email Address
                      </label>
                      <input
                        type="email"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Organization (O)
                      </label>
                      <input
                        type="text"
                        value={newOrg}
                        onChange={(e) => setNewOrg(e.target.value)}
                        placeholder="Company or Individual"
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Country Code (C)
                      </label>
                      <input
                        type="text"
                        maxLength={2}
                        value={newCountry}
                        onChange={(e) => setNewCountry(e.target.value.toUpperCase())}
                        placeholder="IN / US"
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCreateDigitalId}
                    disabled={certBusy}
                    className="w-full py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl disabled:opacity-50"
                  >
                    {certBusy ? 'Generating RSA-2048 X.509 Certificate...' : 'Generate & Save Offline Digital ID'}
                  </button>
                </div>
              )}

              {certSubView === 'import' && (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <p className="text-xs text-slate-600">
                    Import an existing Digital Certificate (.p12 / .pfx with AES/PBES2, or PEM X.509
                    certificate + PKCS#8 private key). Private keys never leave your device.
                  </p>
                  <div className="space-y-2">
                    <label className="block text-[11px] font-semibold text-slate-700">
                      Certificate File (.p12, .pfx, .pem, .crt)
                    </label>
                    <input
                      type="file"
                      accept=".p12,.pfx,.pem,.crt,.cer"
                      onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                      className="block w-full text-xs text-slate-700 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                  </div>
                  {importFile && (importFile.name.toLowerCase().endsWith('.p12') || importFile.name.toLowerCase().endsWith('.pfx')) ? (
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Certificate Passphrase
                      </label>
                      <input
                        type="password"
                        value={importPassword}
                        onChange={(e) => setImportPassword(e.target.value)}
                        placeholder="Enter .p12 / .pfx password"
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Separate Private Key (.key / .pem) — if not bundled in file above
                      </label>
                      <input
                        type="file"
                        accept=".key,.pem"
                        onChange={(e) => setImportKeyFile(e.target.files?.[0] || null)}
                        className="block w-full text-xs text-slate-700 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200"
                      />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={handleImportCertificate}
                    disabled={certBusy || !importFile}
                    className="w-full py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl disabled:opacity-50"
                  >
                    {certBusy ? 'Importing Certificate...' : 'Import Digital Certificate'}
                  </button>
                </div>
              )}

              {certError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {certError}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-t border-slate-200 bg-slate-50">
          <span className="text-[11px] text-slate-500">
            {mode === 'certificate'
              ? 'Embeds real PKCS#7 /ByteRange signature on Save or Download'
              : 'Click anywhere on the PDF page to place your eSignature'}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200/70 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={!canConfirm}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 rounded-xl"
            >
              {mode === 'certificate' ? 'Place Certificate Seal' : 'Place Signature'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
