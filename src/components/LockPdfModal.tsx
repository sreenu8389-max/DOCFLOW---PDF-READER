import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  Link2,
  Lock,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { encryptPdfOffline, type PdfLockOptions } from '../lib/pdfSecurity';
import {
  sealPdfWithBlockchain,
  verifyPdfBlockchainSeal,
  type BlockchainVerificationResult,
  type PdfBlockchainBlock,
} from '../lib/pdfBlockchain';

interface LockPdfModalProps {
  open: boolean;
  docTitle: string;
  existingPassword?: string;
  onClose: () => void;
  /** Returns latest flattened/signed PDF bytes before encryption / blockchain sealing is applied */
  getLatestPdfBytes: () => Promise<Uint8Array>;
  onLockedSave: (lockedBytes: Uint8Array) => Promise<void>;
  onLockedDownload: (lockedBytes: Uint8Array, suggestedFilename: string) => void;
}

export const LockPdfModal: React.FC<LockPdfModalProps> = ({
  open,
  docTitle,
  existingPassword,
  onClose,
  getLatestPdfBytes,
  onLockedSave,
  onLockedDownload,
}) => {
  const [tab, setTab] = useState<'protect' | 'verify'>('protect');
  const [userPassword, setUserPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [useSeparateOwner, setUseSeparateOwner] = useState(false);
  const [showPwd, setShowPwd] = useState(false);

  const [allowPrint, setAllowPrint] = useState(true);
  const [allowCopy, setAllowCopy] = useState(false);
  const [allowModify, setAllowModify] = useState(false);
  const [allowAnnotate, setAllowAnnotate] = useState(false);

  // Blockchain Integrity Seal options
  const [enableBlockchainSeal, setEnableBlockchainSeal] = useState(true);
  const [blockchainIssuer, setBlockchainIssuer] = useState('');
  const [blockchainNote, setBlockchainNote] = useState('');
  const [lastSealedBlock, setLastSealedBlock] = useState<PdfBlockchainBlock | null>(null);
  const [lastProofJson, setLastProofJson] = useState('');

  // Verification state
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<BlockchainVerificationResult | null>(null);
  const [copiedHash, setCopiedHash] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const runVerification = async (externalProofJson?: string) => {
    setVerifying(true);
    setError('');
    try {
      const latest = await getLatestPdfBytes();
      const res = await verifyPdfBlockchainSeal(latest, externalProofJson);
      setVerifyResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to verify PDF blockchain seal.');
    } finally {
      setVerifying(false);
    }
  };

  useEffect(() => {
    if (open && tab === 'verify') {
      void runVerification();
    }
  }, [open, tab]);

  if (!open) return null;

  const strengthScore = (() => {
    const p = userPassword;
    if (!p) return 0;
    let s = 1;
    if (p.length >= 8) s++;
    if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
    if (/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) s++;
    return s;
  })();

  const strengthLabel =
    strengthScore === 0
      ? ''
      : strengthScore === 1
        ? 'Weak'
        : strengthScore === 2
          ? 'Fair'
          : strengthScore === 3
            ? 'Good'
            : 'Strong';

  const hasPasswordInput = Boolean(
    userPassword.trim() || (useSeparateOwner && ownerPassword.trim()),
  );

  const buildProtectedBytes = async (): Promise<{
    bytes: Uint8Array;
    block?: PdfBlockchainBlock;
    proofJson?: string;
  } | null> => {
    setError('');
    if (!hasPasswordInput && !enableBlockchainSeal) {
      setError('Enter a password or enable the Blockchain Integrity Seal to protect this PDF.');
      return null;
    }
    if (userPassword && userPassword !== confirmPassword) {
      setError('Passwords do not match. Please re-enter to confirm.');
      return null;
    }

    setBusy(true);
    try {
      let workingBytes = await getLatestPdfBytes();
      let protectionLevel = 'Blockchain SHA-256 Merkle Seal';

      if (hasPasswordInput) {
        const opts: PdfLockOptions = {
          userPassword,
          ownerPassword: useSeparateOwner ? ownerPassword : userPassword,
          existingPassword,
          permissions: {
            allowPrint,
            allowCopy,
            allowModify,
            allowAnnotate,
          },
        };
        workingBytes = await encryptPdfOffline(workingBytes, opts);
        protectionLevel = enableBlockchainSeal
          ? '128-bit Encryption + Blockchain SHA-256 Merkle Seal'
          : '128-bit Password Encryption';
      }

      if (enableBlockchainSeal) {
        const sealed = await sealPdfWithBlockchain(workingBytes, {
          fileName: docTitle || 'document.pdf',
          issuer: blockchainIssuer.trim() || '123PDFWORLD Local Vault',
          note: blockchainNote.trim(),
          protectionLevel,
        });
        setLastSealedBlock(sealed.block);
        setLastProofJson(sealed.proofJson);
        return {
          bytes: sealed.sealedBytes,
          block: sealed.block,
          proofJson: sealed.proofJson,
        };
      }

      return { bytes: workingBytes };
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to protect this PDF.');
      return null;
    } finally {
      setBusy(false);
    }
  };

  const downloadProofReceipt = (jsonText: string, fileBase: string) => {
    const blob = new Blob([jsonText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileBase}.bcproof.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleLockAndDownload = async () => {
    const res = await buildProtectedBytes();
    if (!res) return;
    const base = docTitle.replace(/\.pdf$/i, '') || 'document';
    const suffix = hasPasswordInput && enableBlockchainSeal
      ? '-locked-blockchain'
      : enableBlockchainSeal
        ? '-blockchain-sealed'
        : '-locked';
    onLockedDownload(res.bytes, `${base}${suffix}.pdf`);
    if (!res.block) {
      onClose();
    }
  };

  const handleLockAndSave = async () => {
    const res = await buildProtectedBytes();
    if (!res) return;
    setBusy(true);
    try {
      await onLockedSave(res.bytes);
      if (!res.block) {
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save protected PDF.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-slate-900 truncate">
                PDF Protection &amp; Blockchain Seal
              </h3>
              <p className="text-xs text-slate-500 truncate">
                128-bit password lock + SHA-256 Merkle Blockchain tamper proof
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 shrink-0"
            aria-label="Close Protect PDF modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-5 pt-3 pb-0 bg-white">
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setTab('protect');
                setError('');
              }}
              className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                tab === 'protect'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              Protect &amp; Seal
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('verify');
                setError('');
              }}
              className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                tab === 'verify'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              Verify Blockchain Seal
            </button>
          </div>
        </div>

        {tab === 'protect' ? (
          <>
            <div className="p-5 space-y-4 max-h-[68vh] overflow-y-auto">
              {/* Blockchain Integrity Protection Card */}
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5 space-y-3">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableBlockchainSeal}
                    onChange={(e) => setEnableBlockchainSeal(e.target.checked)}
                    className="mt-0.5 rounded border-indigo-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                      <Link2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      <span>Blockchain Tamper-Proof Seal (SHA-256 Merkle Chain)</span>
                    </div>
                    <p className="text-[11px] text-indigo-900/80 mt-0.5 leading-relaxed">
                      Mines a verified Proof-of-Work hash block linked to your immutable local ledger
                      and embeds a tamper-evident Merkle proof after %%EOF. Even a 1-byte edit is
                      detected immediately.
                    </p>
                  </div>
                </label>

                {enableBlockchainSeal && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <input
                      type="text"
                      value={blockchainIssuer}
                      onChange={(e) => setBlockchainIssuer(e.target.value)}
                      placeholder="Issuer / Organization (optional)"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-indigo-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <input
                      type="text"
                      value={blockchainNote}
                      onChange={(e) => setBlockchainNote(e.target.value)}
                      placeholder="Audit note / Doc ID (optional)"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-indigo-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                )}
              </div>

              {/* Password Encryption Section */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Document Open Password{' '}
                  <span className="font-normal text-slate-400">
                    {enableBlockchainSeal ? '(optional if sealing with Blockchain only)' : '(required)'}
                  </span>
                </label>
                <div className="relative">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={userPassword}
                    onChange={(e) => setUserPassword(e.target.value)}
                    placeholder="Required to open & view this PDF"
                    autoComplete="new-password"
                    className="w-full px-3 py-2 pr-10 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800"
                    title={showPwd ? 'Hide password' : 'Show password'}
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {userPassword && (
                  <div className="flex items-center gap-2">
                    <div className="flex-1 flex gap-1 h-1.5">
                      {[1, 2, 3, 4].map((lvl) => (
                        <div
                          key={lvl}
                          className={`flex-1 rounded-full transition-colors ${
                            lvl <= strengthScore
                              ? strengthScore <= 1
                                ? 'bg-red-500'
                                : strengthScore === 2
                                  ? 'bg-amber-500'
                                  : strengthScore === 3
                                    ? 'bg-blue-500'
                                    : 'bg-emerald-500'
                              : 'bg-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] font-medium text-slate-600">{strengthLabel}</span>
                  </div>
                )}
              </div>

              {userPassword && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Confirm Open Password
                  </label>
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter open password"
                    autoComplete="new-password"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-800">Document Restrictions</span>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useSeparateOwner}
                      onChange={(e) => setUseSeparateOwner(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    Separate owner password
                  </label>
                </div>

                {useSeparateOwner && (
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={ownerPassword}
                    onChange={(e) => setOwnerPassword(e.target.value)}
                    placeholder="Permissions / owner password (optional)"
                    autoComplete="new-password"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                )}

                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'Allow Printing', checked: allowPrint, onChange: setAllowPrint },
                    { label: 'Allow Copying Text', checked: allowCopy, onChange: setAllowCopy },
                    { label: 'Allow Editing', checked: allowModify, onChange: setAllowModify },
                    { label: 'Allow Annotations', checked: allowAnnotate, onChange: setAllowAnnotate },
                  ].map((perm) => (
                    <label
                      key={perm.label}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-700 cursor-pointer hover:bg-slate-100/70"
                    >
                      <input
                        type="checkbox"
                        checked={perm.checked}
                        onChange={(e) => perm.onChange(e.target.checked)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      {perm.label}
                    </label>
                  ))}
                </div>
              </div>

              {lastSealedBlock && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 space-y-2 text-xs text-emerald-950">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Sealed on Block #{lastSealedBlock.blockIndex}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        downloadProofReceipt(
                          lastProofJson,
                          docTitle.replace(/\.pdf$/i, '') || 'document',
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 text-white text-[11px] font-semibold hover:bg-emerald-800"
                    >
                      <Download className="w-3 h-3" />
                      Receipt (.bcproof.json)
                    </button>
                  </div>
                  <div className="font-mono text-[10px] break-all bg-white/80 rounded-lg p-2 border border-emerald-200/80 space-y-1">
                    <div>
                      <span className="text-slate-500">Block Hash: </span>
                      {lastSealedBlock.blockHash}
                    </div>
                    <div>
                      <span className="text-slate-500">Merkle Root: </span>
                      {lastSealedBlock.merkleRoot}
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 font-medium">
                  {error}
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200/70 rounded-xl"
              >
                {lastSealedBlock ? 'Done' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleLockAndSave}
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                {busy ? 'Sealing...' : 'Protect & Save Here'}
              </button>
              <button
                type="button"
                onClick={handleLockAndDownload}
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs disabled:opacity-50"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                {busy ? 'Sealing...' : 'Protect & Download PDF'}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="p-5 space-y-4 max-h-[68vh] overflow-y-auto">
              {verifying ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  Computing SHA-256 Merkle Tree &amp; verifying Blockchain Block...
                </div>
              ) : verifyResult ? (
                <div className="space-y-3">
                  <div
                    className={`rounded-xl border p-3.5 flex items-start gap-2.5 ${
                      verifyResult.status === 'verified'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                        : verifyResult.status === 'tampered'
                          ? 'bg-rose-50 border-rose-200 text-rose-950'
                          : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                  >
                    {verifyResult.status === 'verified' ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : verifyResult.status === 'tampered' ? (
                      <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    ) : (
                      <Link2 className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold">
                        {verifyResult.status === 'verified'
                          ? 'Blockchain Integrity Verified'
                          : verifyResult.status === 'tampered'
                            ? 'Tampering Detected'
                            : 'Not Yet Blockchain-Sealed'}
                      </div>
                      <p className="text-[11px] mt-0.5 leading-relaxed">{verifyResult.summary}</p>
                    </div>
                  </div>

                  {verifyResult.block && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5 text-[11px]">
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Block Index</span>
                        <span className="font-mono font-semibold text-slate-900">
                          #{verifyResult.block.blockIndex} (Nonce {verifyResult.block.nonce})
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Sealed At</span>
                        <span className="font-mono text-slate-800">
                          {new Date(verifyResult.block.timestampIso).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Issuer</span>
                        <span className="font-medium text-slate-900 truncate">
                          {verifyResult.block.issuer}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Protection</span>
                        <span className="font-medium text-slate-900 truncate">
                          {verifyResult.block.protectionLevel}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Local Ledger Chain</span>
                        <span
                          className={`font-semibold ${
                            verifyResult.recordedInLocalLedger && verifyResult.localChainValid
                              ? 'text-emerald-700'
                              : 'text-slate-600'
                          }`}
                        >
                          {verifyResult.recordedInLocalLedger
                            ? verifyResult.localChainValid
                              ? 'Recorded & Chain Intact'
                              : 'Chain Mismatch'
                            : 'External / Portable Proof'}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1.5 font-mono text-[10px]">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 font-sans text-[11px] font-semibold">
                        SHA-256 Document Digest
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(verifyResult.computedDocumentHash);
                            setCopiedHash(true);
                            setTimeout(() => setCopiedHash(false), 1600);
                          } catch {
                            // ignore
                          }
                        }}
                        className="inline-flex items-center gap-1 text-[10px] font-sans font-semibold text-blue-600 hover:underline"
                      >
                        <Copy className="w-3 h-3" />
                        {copiedHash ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <div className="break-all text-slate-800">{verifyResult.computedDocumentHash}</div>
                    <div className="text-slate-500 font-sans text-[11px] font-semibold pt-1">
                      SHA-256 Merkle Root
                    </div>
                    <div className="break-all text-slate-800">{verifyResult.computedMerkleRoot}</div>
                  </div>

                  <label className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-blue-600" />
                    <span>Verify Against External .bcproof.json Receipt</span>
                    <input
                      type="file"
                      accept=".json,.bcproof.json"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const text = await file.text();
                        void runVerification(text);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              ) : null}

              {error && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 font-medium">
                  {error}
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => void runVerification()}
                disabled={verifying}
                className="px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl"
              >
                Re-Verify
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl"
              >
                Close
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
