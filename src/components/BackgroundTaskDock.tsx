import React, { useCallback, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BellOff,
  CheckCircle2,
  Loader2,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { WorkspaceSection } from '../types/docflow';
import {
  clearCompletedBackgroundTasks,
  dismissBackgroundTask,
  requestBrowserNotificationPermission,
  sendTestNotification,
  updateNotificationPrefs,
  useBackgroundTasks,
} from '../lib/backgroundTasks';
import { PortalPopover } from './PortalPopover';

interface BackgroundTaskHeaderButtonProps {
  onNavigateSection: (section: WorkspaceSection) => void;
  onShowToast?: (msg: string) => void;
}

export const BackgroundTaskHeaderButton: React.FC<BackgroundTaskHeaderButtonProps> = ({
  onNavigateSection,
  onShowToast,
}) => {
  const { tasks, runningCount, completedCount, prefs, permission } = useBackgroundTasks();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const handleClose = useCallback(() => setOpen(false), []);

  const handleToggleDesktopNotifications = async () => {
    if (permission === 'unsupported') {
      updateNotificationPrefs({ soundEnabled: true });
      onShowToast?.('Desktop push notifications are unsupported here — in-app alerts & completion chime are active.');
      return;
    }
    if (permission === 'denied') {
      updateNotificationPrefs({ soundEnabled: true });
      onShowToast?.('Browser blocked desktop alerts for this site (or embedded frame). In-app alerts & chime are active — allow notifications in site settings for tab alerts.');
      return;
    }
    if (permission !== 'granted') {
      const nextPerm = await requestBrowserNotificationPermission();
      if (nextPerm === 'granted') {
        updateNotificationPrefs({ desktopEnabled: true, soundEnabled: true });
        onShowToast?.('Completion notifications enabled — work continues even if you switch tabs.');
        void sendTestNotification();
      } else if (nextPerm === 'denied') {
        updateNotificationPrefs({ soundEnabled: true });
        onShowToast?.('Browser blocked desktop alerts here — in-app alerts & chime remain active.');
      } else {
        onShowToast?.('Notification permission was dismissed. Click Allow again anytime.');
      }
      return;
    }
    const nextEnabled = !prefs.desktopEnabled;
    updateNotificationPrefs({ desktopEnabled: nextEnabled });
    onShowToast?.(
      nextEnabled
        ? 'Desktop completion notifications enabled.'
        : 'Desktop completion notifications paused.',
    );
  };

  const notificationsActive = permission === 'granted' && prefs.desktopEnabled;

  return (
    <div className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Background tasks and completion notifications"
        title={
          runningCount > 0
            ? `${runningCount} background task${runningCount > 1 ? 's' : ''} running`
            : notificationsActive
              ? 'Background processing & completion notifications enabled'
              : 'Enable notifications when background PDF work finishes'
        }
        className={`relative inline-flex items-center gap-1.5 px-2.5 py-2 rounded-[10px] border text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
          runningCount > 0
            ? 'bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-400/40'
            : notificationsActive
              ? 'bg-blue-50/70 text-blue-700 border-blue-200 hover:border-blue-400 dark:bg-blue-500/10 dark:text-blue-300 dark:border-blue-400/30'
              : 'bg-white text-slate-700 border-slate-200 hover:border-blue-400 hover:text-slate-900 dark:bg-white/[0.04] dark:text-slate-100 dark:border-white/[0.08] dark:hover:bg-white/[0.09]'
        }`}
      >
        {runningCount > 0 ? (
          <Loader2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 animate-spin shrink-0" />
        ) : notificationsActive ? (
          <Bell className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
        ) : (
          <BellOff className="w-3.5 h-3.5 text-slate-400 dark:text-slate-400 shrink-0" />
        )}
        {runningCount > 0 && (
          <span className="font-mono text-[11px] tabular-nums">{runningCount}</span>
        )}
        {runningCount === 0 && completedCount > 0 && (
          <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded-md bg-emerald-600 text-white tabular-nums">
            {completedCount}
          </span>
        )}
      </button>

      <PortalPopover
        open={open}
        anchorRef={buttonRef}
        onClose={handleClose}
        role="dialog"
        ariaLabel="Background Tasks & Notifications"
        className="w-80 sm:w-96 rounded-2xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/12 shadow-2xl overflow-hidden text-left flex flex-col"
      >
        <div className="px-4 py-3 border-b border-slate-100 dark:border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
          <div>
            <h3 className="font-display text-xs font-bold text-slate-900 dark:text-white">
              Background Processing &amp; Alerts
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Tasks keep running even when you switch tabs
            </p>
          </div>
          <button
            type="button"
            data-no-3d
            onClick={() => setOpen(false)}
            aria-label="Close notifications panel"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 border-b border-slate-100 dark:border-white/[0.08] bg-slate-50/80 dark:bg-[#0b1120]/50 space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                Browser Completion Alerts
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {permission === 'denied'
                  ? 'Blocked in browser settings (in-app chime active)'
                  : permission === 'unsupported'
                    ? 'In-app alerts & chime active'
                    : notificationsActive
                      ? 'Notify me when OCR, exports & saves finish'
                      : 'Click Allow to get notified in other tabs'}
              </div>
            </div>
            <button
              type="button"
              data-no-3d
              onClick={() => void handleToggleDesktopNotifications()}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                notificationsActive
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              {notificationsActive ? 'Enabled' : permission === 'granted' ? 'Enable' : 'Allow'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              data-no-3d
              onClick={() => updateNotificationPrefs({ soundEnabled: !prefs.soundEnabled })}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-blue-400"
            >
              {prefs.soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
              )}
              Chime: {prefs.soundEnabled ? 'On' : 'Off'}
            </button>

            <button
              type="button"
              data-no-3d
              onClick={() => {
                void sendTestNotification();
                onShowToast?.(
                  notificationsActive
                    ? 'Test alert sent!'
                    : 'Completion chime played! Click Allow for browser push alerts.',
                );
              }}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10"
            >
              Send Test Alert
            </button>
          </div>
        </div>

        <div className="max-h-64 overflow-y-auto p-3 space-y-2">
          {tasks.length === 0 ? (
            <div className="py-5 text-center space-y-1">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                No recent background tasks
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Start OCR, Office conversion, compression, or scanning and feel free to switch tabs.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between px-0.5 pb-1">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                  Activity ({tasks.length})
                </span>
                {completedCount > 0 && (
                  <button
                    type="button"
                    data-no-3d
                    onClick={clearCompletedBackgroundTasks}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
                  >
                    <Trash2 className="w-3 h-3" />
                    Clear finished
                  </button>
                )}
              </div>

              {tasks.map((task) => (
                <div
                  key={task.id}
                  className="rounded-xl p-2.5 bg-slate-50 dark:bg-[#0b1120]/70 border border-slate-200/80 dark:border-white/[0.08] space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      {task.status === 'running' ? (
                        <Loader2 className="w-4 h-4 text-blue-600 dark:text-blue-400 animate-spin shrink-0 mt-0.5" />
                      ) : task.status === 'done' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {task.title}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                          {task.detail}
                        </div>
                      </div>
                    </div>
                    {task.status !== 'running' && (
                      <button
                        type="button"
                        data-no-3d
                        onClick={() => dismissBackgroundTask(task.id)}
                        aria-label={`Dismiss ${task.title}`}
                        className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-white shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {task.status === 'running' && typeof task.progress === 'number' && (
                    <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-blue-600 dark:bg-blue-400 transition-all duration-200"
                        style={{ width: `${task.progress}%` }}
                      />
                    </div>
                  )}

                  {task.section && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        data-no-3d
                        onClick={() => {
                          onNavigateSection(task.section!);
                          setOpen(false);
                        }}
                        className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        Open workspace &rarr;
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </>
          )}
        </div>
      </PortalPopover>
    </div>
  );
};

interface BackgroundTaskFloatingDockProps {
  activeSection: WorkspaceSection;
  onNavigateSection: (section: WorkspaceSection) => void;
}

/**
 * Compact floating progress card shown ONLY when a task is actively running in another tab
 * or when a background job just finished while the user was in a different workspace tab.
 */
export const BackgroundTaskFloatingDock: React.FC<BackgroundTaskFloatingDockProps> = ({
  activeSection,
  onNavigateSection,
}) => {
  const { tasks } = useBackgroundTasks();
  const visibleTasks = tasks.filter(
    (t) =>
      t.status === 'running' ||
      (t.status === 'done' && t.finishedAt && Date.now() - t.finishedAt < 12000 && t.section && t.section !== activeSection),
  );

  if (visibleTasks.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-16 lg:bottom-5 left-4 z-40 flex flex-col gap-2 max-w-xs sm:max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      {visibleTasks.slice(0, 2).map((task) => (
        <div
          key={task.id}
          className="pointer-events-auto rounded-2xl bg-white/95 dark:bg-[#111c34]/95 backdrop-blur-md border border-slate-200 dark:border-blue-500/35 shadow-xl p-3 flex items-start gap-2.5"
        >
          {task.status === 'running' ? (
            <Loader2 className="w-4 h-4 text-blue-600 dark:text-blue-400 animate-spin shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          )}
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                {task.title}
              </span>
              {task.status !== 'running' && (
                <button
                  type="button"
                  data-no-3d
                  onClick={() => dismissBackgroundTask(task.id)}
                  aria-label="Dismiss notification"
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-1">
              {task.detail}
            </p>
            {task.status === 'running' && typeof task.progress === 'number' && (
              <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-blue-600 dark:bg-blue-400 transition-all duration-200"
                  style={{ width: `${task.progress}%` }}
                />
              </div>
            )}
            {task.section && task.section !== activeSection && (
              <button
                type="button"
                onClick={() => onNavigateSection(task.section!)}
                className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                Switch to tool &rarr;
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
