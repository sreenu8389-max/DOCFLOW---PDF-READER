import React from 'react';
import { HardDrive, ShieldCheck, X } from 'lucide-react';
import { GoogleSignInButton } from './GoogleSignInButton';

interface DriveConnectModalProps {
  open: boolean;
  isReconnect: boolean;
  accountEmail?: string | null;
  keepLoggedIn: boolean;
  busy: boolean;
  onToggleKeepLoggedIn: (next: boolean) => void;
  onContinue: (forceAccountChooser?: boolean) => void;
  onClose: () => void;
}

export const DriveConnectModal: React.FC<DriveConnectModalProps> = ({
  open,
  isReconnect,
  accountEmail = null,
  keepLoggedIn,
  busy,
  onToggleKeepLoggedIn,
  onContinue,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="drive-connect-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center shrink-0">
              <HardDrive className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3
                id="drive-connect-modal-title"
                className="font-display text-base font-bold text-slate-900 truncate"
              >
                {isReconnect ? 'Reconnect Google Drive' : 'Connect Google Drive'}
              </h3>
              {accountEmail && (
                <p className="text-xs text-slate-500 truncate">{accountEmail}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Google Drive sign-in dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            {isReconnect
              ? 'Restore your Google Drive sync session to access and save PDFs directly inside your "My Drive / DocFlow" folder across devices.'
              : 'Sign in with Google to sync your PDFs and workspace folders directly with your own "My Drive / DocFlow" folder.'}
          </p>

          {/* Keep Logged In Option */}
          <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-blue-300 cursor-pointer transition-colors select-none">
            <input
              type="checkbox"
              checked={keepLoggedIn}
              onChange={(e) => onToggleKeepLoggedIn(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0"
            />
            <div className="space-y-0.5 min-w-0">
              <div className="text-xs font-semibold text-slate-900">
                Keep me logged in to Google Drive until I sign out
              </div>
              <div className="text-[11px] text-slate-500 leading-relaxed">
                Remembers your Google account across browser restarts and automatically refreshes your Drive connection in the background until you click Sign out.
              </div>
            </div>
          </label>

          <div className="flex flex-col gap-2.5 pt-1">
            <GoogleSignInButton
              onClick={() => onContinue(false)}
              disabled={busy}
              icon="drive"
              className="w-full"
              label={
                busy
                  ? 'Connecting to Google Drive...'
                  : isReconnect
                    ? 'Reconnect Google Drive'
                    : 'Continue with Google Drive'
              }
            />

            {isReconnect && (
              <button
                type="button"
                onClick={() => onContinue(true)}
                disabled={busy}
                className="text-xs font-medium text-slate-500 hover:text-blue-600 hover:underline underline-offset-2 py-1"
              >
                Use a different Google account
              </button>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center gap-2 text-[11px] text-slate-500">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Uses limited drive.file scope · Only accesses PDFs created or opened in 123PDFWORLD.</span>
          </div>
        </div>
      </div>
    </div>
  );
};
