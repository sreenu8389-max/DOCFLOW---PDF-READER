import React from 'react';
import { Cloud, Cpu, LogIn } from 'lucide-react';
import type { AiScannerEngine } from '../lib/userAiScanner';

interface AiScannerToggleProps {
  engine: AiScannerEngine;
  onChangeEngine: (next: AiScannerEngine) => void;
  userEmail: string | null;
  googleConnected: boolean;
  isOnline?: boolean;
  onConnectGoogle?: () => void;
  compact?: boolean;
}

export const AiScannerToggle: React.FC<AiScannerToggleProps> = ({
  engine,
  onChangeEngine,
  userEmail,
  googleConnected,
  isOnline = true,
  onConnectGoogle,
  compact = false,
}) => {
  const isGoogle = engine === 'google-account';

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      <div
        role="group"
        aria-label="OCR and AI Scanner Engine"
        className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200"
      >
        <button
          type="button"
          onClick={() => onChangeEngine('offline')}
          title={
            isOnline
              ? 'All Indian Languages offline + Gemini AI for all World & Indian languages when online'
              : 'Free 100% offline OCR bundled in your browser for English + all 22 Indian languages'
          }
          className={`inline-flex items-center gap-1 rounded-md font-semibold transition-all whitespace-nowrap ${
            compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1 text-xs'
          } ${
            !isGoogle
              ? 'bg-white text-slate-900 shadow-2xs border border-slate-200'
              : 'text-slate-600 hover:text-slate-900 border border-transparent'
          }`}
        >
          <Cpu className="w-3 h-3 text-slate-600 shrink-0" />
          {isOnline ? 'Built-in / AI' : 'Offline'}
        </button>
        <button
          type="button"
          onClick={() => onChangeEngine('google-account')}
          title="Optional Google Drive AI scanner & Word converter running on your own signed-in Google account"
          className={`inline-flex items-center gap-1 rounded-md font-semibold transition-all whitespace-nowrap ${
            compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1 text-xs'
          } ${
            isGoogle
              ? 'bg-indigo-600 text-white shadow-2xs border border-indigo-600'
              : 'text-slate-600 hover:text-indigo-700 border border-transparent'
          }`}
        >
          <Cloud className={`w-3 h-3 shrink-0 ${isGoogle ? 'text-white' : 'text-indigo-600'}`} />
          My Google AI
        </button>
      </div>

      {isGoogle && !isOnline && (
        <span className="text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md whitespace-nowrap">
          Offline — will use local OCR
        </span>
      )}

      {isGoogle && isOnline && !googleConnected && onConnectGoogle && (
        <button
          type="button"
          onClick={onConnectGoogle}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 transition-colors whitespace-nowrap"
        >
          <LogIn className="w-3 h-3 shrink-0" />
          {userEmail ? `Reconnect ${userEmail.split('@')[0]}` : 'Sign in with Google'}
        </button>
      )}

      {isGoogle && isOnline && googleConnected && userEmail && !compact && (
        <span
          title={`Runs under your own Google account (${userEmail}) — $0 billed to developer`}
          className="text-[11px] font-medium text-indigo-700 bg-indigo-50/80 border border-indigo-200 px-2 py-0.5 rounded-md max-w-[180px] truncate"
        >
          {userEmail}
        </span>
      )}
    </div>
  );
};
