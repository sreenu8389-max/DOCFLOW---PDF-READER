import React, { useState } from 'react';
import { Check, Eye, EyeOff, Lock, ShieldCheck, X } from 'lucide-react';
import { encryptPdfOffline, type PdfLockOptions } from '../lib/pdfSecurity';

interface LockPdfModalProps {
  open: boolean;
  docTitle: string;
  existingPassword?: string;
  onClose: () => void;
  /** Returns latest flattened/signed PDF bytes before encryption is applied */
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
  const [userPassword, setUserPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [useSeparateOwner, setUseSeparateOwner] = useState(false);
  const [showPwd, setShowPwd] = useState(false);

  const [allowPrint, setAllowPrint] = useState(true);
  const [allowCopy, setAllowCopy] = useState(false);
  const [allowModify, setAllowModify] = useState(false);
  const [allowAnnotate, setAllowAnnotate] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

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

  const buildEncryptedBytes = async (): Promise<Uint8Array | null> => {
    setError('');
    if (!userPassword.trim() && !(useSeparateOwner && ownerPassword.trim())) {
      setError('Enter an open password (or permissions password) to lock this PDF.');
      return null;
    }
    if (userPassword && userPassword !== confirmPassword) {
      setError('Passwords do not match. Please re-enter to confirm.');
      return null;
    }

    setBusy(true);
    try {
      const baseBytes = await getLatestPdfBytes();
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
      return await encryptPdfOffline(baseBytes, opts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to encrypt this PDF.');
      return null;
    } finally {
      setBusy(false);
    }
  };

  const handleLockAndDownload = async () => {
    const locked = await buildEncryptedBytes();
    if (!locked) return;
    const base = docTitle.replace(/\.pdf$/i, '') || 'document';
    onLockedDownload(locked, `${base}-locked.pdf`);
    onClose();
  };

  const handleLockAndSave = async () => {
    const locked = await buildEncryptedBytes();
    if (!locked) return;
    setBusy(true);
    try {
      await onLockedSave(locked);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save locked PDF.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Lock PDF with Password</h3>
              <p className="text-xs text-slate-500">
                128-bit offline encryption · Works in Adobe Reader, Chrome &amp; 123PDFWORLD
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70"
            aria-label="Close Lock PDF modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Document Open Password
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

          <div className="flex items-start gap-2 rounded-xl bg-blue-50 border border-blue-100 px-3 py-2.5 text-xs text-blue-900">
            <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <span>
              Encryption runs 100% locally on your device. Remember your password — 123PDFWORLD
              never stores or transmits passwords.
            </span>
          </div>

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
            Cancel
          </button>
          <button
            type="button"
            onClick={handleLockAndSave}
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl disabled:opacity-50"
          >
            <Check className="w-3.5 h-3.5 text-emerald-600" />
            {busy ? 'Encrypting...' : 'Lock & Save Here'}
          </button>
          <button
            type="button"
            onClick={handleLockAndDownload}
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-xl shadow-xs disabled:opacity-50"
          >
            <Lock className="w-3.5 h-3.5" />
            {busy ? 'Encrypting...' : 'Lock & Download PDF'}
          </button>
        </div>
      </div>
    </div>
  );
};
