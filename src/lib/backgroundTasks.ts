import { useEffect, useState } from 'react';
import type { WorkspaceSection } from '../types/docflow';
import { notifyDonationTaskCompleted } from './donations';

export type BackgroundTaskStatus = 'running' | 'done' | 'error';

export interface BackgroundTask {
  id: string;
  title: string;
  detail: string;
  section?: WorkspaceSection;
  status: BackgroundTaskStatus;
  progress?: number; // 0..100 when determinate
  startedAt: number;
  finishedAt?: number;
}

export interface NotificationPrefs {
  desktopEnabled: boolean;
  soundEnabled: boolean;
}

const PREFS_STORAGE_KEY = 'docflow-bg-notify-prefs-v1';

function loadPrefs(): NotificationPrefs {
  if (typeof window === 'undefined') {
    return { desktopEnabled: true, soundEnabled: true };
  }
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<NotificationPrefs>;
      return {
        desktopEnabled: parsed.desktopEnabled !== false,
        soundEnabled: parsed.soundEnabled !== false,
      };
    }
  } catch {
    // ignore storage errors
  }
  return { desktopEnabled: true, soundEnabled: true };
}

let tasks: BackgroundTask[] = [];
let prefs: NotificationPrefs = loadPrefs();
const listeners = new Set<() => void>();
let navigateHandler: ((section: WorkspaceSection) => void) | null = null;

// Background keep-alive worker & Web Lock to minimize browser throttling when the user switches tabs
let keepAliveWorker: Worker | null = null;
let keepAliveLockRelease: (() => void) | null = null;
let pendingYieldResolvers: Array<() => void> = [];
let savedOriginalTitle: string | null = null;
let titleBadgeActive = false;

function emit(): void {
  listeners.forEach((fn) => fn());
}

export function registerTaskNavigator(fn: ((section: WorkspaceSection) => void) | null): void {
  navigateHandler = fn;
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') {
    return 'granted';
  }
  try {
    const result = await new Promise<NotificationPermission>((resolve) => {
      try {
        const maybePromise = Notification.requestPermission((perm) => {
          resolve(perm);
        });
        if (maybePromise && typeof (maybePromise as Promise<NotificationPermission>).then === 'function') {
          (maybePromise as Promise<NotificationPermission>)
            .then((perm) => resolve(perm))
            .catch(() => resolve(Notification.permission));
        }
      } catch {
        resolve(Notification.permission);
      }
    });
    emit();
    return result;
  } catch {
    emit();
    return Notification.permission;
  }
}

export function updateNotificationPrefs(patch: Partial<NotificationPrefs>): void {
  prefs = { ...prefs, ...patch };
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage error
  }
  emit();
}

function startBackgroundKeepAlive(): void {
  if (typeof window === 'undefined') return;

  // 1. Lightweight inline Web Worker timer (Web Workers are not throttled like window.setTimeout in hidden tabs)
  if (!keepAliveWorker && typeof Worker !== 'undefined' && typeof Blob !== 'undefined') {
    try {
      const workerCode = `
        let timer = null;
        self.onmessage = (e) => {
          if (e.data === 'start' && !timer) {
            timer = setInterval(() => self.postMessage('tick'), 250);
          } else if (e.data === 'ping') {
            self.postMessage('pong');
          } else if (e.data === 'stop' && timer) {
            clearInterval(timer);
            timer = null;
          }
        };
      `;
      const blob = new Blob([workerCode], { type: 'application/javascript' });
      const url = URL.createObjectURL(blob);
      keepAliveWorker = new Worker(url);
      URL.revokeObjectURL(url);
      keepAliveWorker.onmessage = (e) => {
        if (e.data === 'pong' || e.data === 'tick') {
          const resolvers = pendingYieldResolvers.splice(0, pendingYieldResolvers.length);
          resolvers.forEach((r) => r());
        }
      };
      keepAliveWorker.postMessage('start');
    } catch {
      keepAliveWorker = null;
    }
  }

  // 2. Acquire a Web Lock while background work runs (signals browser not to freeze/discard this tab)
  const navWithLocks = navigator as Navigator & {
    locks?: {
      request: (
        name: string,
        callback: () => Promise<void>,
      ) => Promise<void>;
    };
  };
  if (!keepAliveLockRelease && navWithLocks?.locks?.request) {
    try {
      void navWithLocks.locks.request('docflow-active-background-work', () => {
        return new Promise<void>((resolve) => {
          keepAliveLockRelease = resolve;
        });
      });
    } catch {
      // Ignore if locks unavailable
    }
  }
}

function stopBackgroundKeepAliveIfIdle(): void {
  if (tasks.some((t) => t.status === 'running')) return;
  if (keepAliveWorker) {
    try {
      keepAliveWorker.postMessage('stop');
      keepAliveWorker.terminate();
    } catch {
      // ignore
    }
    keepAliveWorker = null;
  }
  if (keepAliveLockRelease) {
    try {
      keepAliveLockRelease();
    } catch {
      // ignore
    }
    keepAliveLockRelease = null;
  }
  const resolvers = pendingYieldResolvers.splice(0, pendingYieldResolvers.length);
  resolvers.forEach((r) => r());
}

/**
 * Yields to the browser without hitting the 1000ms background-tab setTimeout throttle.
 */
export function yieldBackgroundSafe(): Promise<void> {
  if (keepAliveWorker) {
    return new Promise<void>((resolve) => {
      pendingYieldResolvers.push(resolve);
      try {
        keepAliveWorker?.postMessage('ping');
      } catch {
        resolve();
      }
    });
  }
  return new Promise<void>((resolve) => {
    if (typeof MessageChannel !== 'undefined') {
      const ch = new MessageChannel();
      ch.port1.onmessage = () => resolve();
      ch.port2.postMessage(null);
    } else {
      setTimeout(resolve, 0);
    }
  });
}

function playCompletionChime(isError = false): void {
  if (!prefs.soundEnabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = isError ? [392, 311.13] : [587.33, 880]; // D5->A5 pleasant chime, or G4->Eb4 error tone
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.26);
    });
    setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 650);
  } catch {
    // Audio playback blocked before user gesture — safe to ignore
  }
}

function setTabCompletionBadge(summary: string): void {
  if (typeof document === 'undefined') return;
  if (!document.hidden) return;
  if (!titleBadgeActive) {
    savedOriginalTitle = document.title;
    titleBadgeActive = true;
  }
  document.title = `${summary} — 123PDFWORLD`;
}

let visibilityListenerBound = false;
function ensureVisibilityListener(): void {
  if (visibilityListenerBound || typeof document === 'undefined') return;
  visibilityListenerBound = true;
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && titleBadgeActive && savedOriginalTitle) {
      document.title = savedOriginalTitle;
      titleBadgeActive = false;
      savedOriginalTitle = null;
    }
  });
}

async function dispatchBrowserNotification(
  title: string,
  body: string,
  section?: WorkspaceSection,
  forceEvenIfVisible = false,
): Promise<void> {
  if (!prefs.desktopEnabled || typeof window === 'undefined' || typeof Notification === 'undefined') {
    return;
  }
  if (Notification.permission !== 'granted') return;

  // Notify when the user moved to another browser tab OR explicitly requested / finished a background job
  const isTabHidden = typeof document !== 'undefined' && document.hidden;
  if (!isTabHidden && !forceEvenIfVisible) return;

  const icon = '/pwa-192x192.png';
  const tag = `123pdfworld-task-${Date.now()}`;

  // Prefer active Service Worker showNotification (works cleanly on PWA/Android/Chrome)
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg?.showNotification) {
        await reg.showNotification(title, {
          body,
          icon,
          badge: icon,
          tag,
        });
        return;
      }
    }
  } catch {
    // Fallback to standard Notification constructor
  }

  try {
    const n = new Notification(title, {
      body,
      icon,
      tag,
    });
    n.onclick = () => {
      try {
        window.focus();
      } catch {
        // ignore
      }
      if (section && navigateHandler) {
        navigateHandler(section);
      }
      n.close();
    };
  } catch {
    // Ignore restricted notification environments
  }
}

export function sendTestNotification(): Promise<void> {
  playCompletionChime(false);
  return dispatchBrowserNotification(
    '123PDFWORLD Notifications Ready',
    'You will be notified automatically whenever OCR, conversions, or PDF exports finish in the background.',
    undefined,
    true,
  );
}

export function startBackgroundTask(input: {
  title: string;
  detail?: string;
  section?: WorkspaceSection;
  progress?: number;
}): string {
  ensureVisibilityListener();
  const id = `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const task: BackgroundTask = {
    id,
    title: input.title,
    detail: input.detail || 'Processing in background...',
    section: input.section,
    status: 'running',
    progress: input.progress,
    startedAt: Date.now(),
  };
  tasks = [task, ...tasks].slice(0, 12);
  startBackgroundKeepAlive();
  emit();
  return id;
}

export function updateBackgroundTask(
  id: string,
  patch: { detail?: string; progress?: number; title?: string },
): void {
  let changed = false;
  tasks = tasks.map((t) => {
    if (t.id !== id || t.status !== 'running') return t;
    changed = true;
    return {
      ...t,
      title: patch.title ?? t.title,
      detail: patch.detail ?? t.detail,
      progress: patch.progress !== undefined ? Math.max(0, Math.min(100, Math.round(patch.progress))) : t.progress,
    };
  });
  if (changed) emit();
}

export function completeBackgroundTask(
  id: string,
  summary?: string,
  options?: { notifyAlways?: boolean },
): void {
  const target = tasks.find((t) => t.id === id);
  if (!target) return;
  const finalDetail = summary || 'Completed successfully';
  tasks = tasks.map((t) =>
    t.id === id
      ? {
          ...t,
          status: 'done',
          progress: 100,
          detail: finalDetail,
          finishedAt: Date.now(),
        }
      : t,
  );
  stopBackgroundKeepAliveIfIdle();
  emit();

  playCompletionChime(false);
  setTabCompletionBadge(`✓ ${target.title}`);
  // Always dispatch browser notification when granted (even if user switched in-app tabs or browser tabs)
  void dispatchBrowserNotification(
    `Finished: ${target.title}`,
    finalDetail,
    target.section,
    options?.notifyAlways ?? true,
  );
  notifyDonationTaskCompleted(target.title);
}

export function failBackgroundTask(id: string, errorMessage?: string): void {
  const target = tasks.find((t) => t.id === id);
  if (!target) return;
  const finalDetail = errorMessage || 'Task encountered an error';
  tasks = tasks.map((t) =>
    t.id === id
      ? {
          ...t,
          status: 'error',
          detail: finalDetail,
          finishedAt: Date.now(),
        }
      : t,
  );
  stopBackgroundKeepAliveIfIdle();
  emit();

  playCompletionChime(true);
  setTabCompletionBadge(`! ${target.title}`);
  void dispatchBrowserNotification(
    `Action Needed: ${target.title}`,
    finalDetail,
    target.section,
    false,
  );
}

export function dismissBackgroundTask(id: string): void {
  tasks = tasks.filter((t) => t.id !== id);
  stopBackgroundKeepAliveIfIdle();
  emit();
}

export function clearCompletedBackgroundTasks(): void {
  tasks = tasks.filter((t) => t.status === 'running');
  emit();
}

export function useBackgroundTasks(): {
  tasks: BackgroundTask[];
  runningCount: number;
  completedCount: number;
  prefs: NotificationPrefs;
  permission: NotificationPermission | 'unsupported';
} {
  const [, setTick] = useState(0);

  useEffect(() => {
    ensureVisibilityListener();
    const onChange = () => setTick((n) => n + 1);
    listeners.add(onChange);
    return () => {
      listeners.delete(onChange);
    };
  }, []);

  const runningCount = tasks.filter((t) => t.status === 'running').length;
  const completedCount = tasks.filter((t) => t.status !== 'running').length;

  return {
    tasks,
    runningCount,
    completedCount,
    prefs,
    permission: getNotificationPermission(),
  };
}
