import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type Timestamp,
} from 'firebase/firestore/lite';
import { db } from './firebase';
import {
  handleFirestoreError,
  isVerifiedFirebaseAdmin,
  OperationType,
} from './siteTraffic';

export const BUY_ME_A_COFFEE_URL = 'https://buymeacoffee.com/123pdfworld';
export const DONATION_UPI_ID = 'sreenu8389-9@okaxis';
export const DONATION_UPI_PAYEE_NAME = 'Gunturu Srinivasa Reddy';
export const DONATION_QR_IMAGE_PATH =
  '/assets/aistudio/WhatsApp_Image_2026-12-23_at_12.23.12_AM_3c6b921e.jpeg';

const DONATIONS_COLLECTION = 'donations';
// Synchronized verbatim with firebase-blueprint.json DonationSubmission schema
export const DONATION_EMAIL_REGEX = /^[^\s@\r\n]+@[^\s@\r\n]+\.[^\s@\r\n]+$/;
export const DONATION_EMAIL_MAX = 254;
export const DONATION_NAME_MAX = 120;
export const DONATION_MOBILE_MAX = 24;
export const DONATION_REF_MAX = 80;

const DONATED_FLAG_KEY = '123pdfworld_donated_confirmed_v1';
const PROMPT_MUTED_UNTIL_KEY = '123pdfworld_donate_muted_until_v1';
const PROMPT_SHOWN_TASK_SESSION_KEY = '123pdfworld_donate_shown_task_v1';
const PROMPT_SHOWN_EXIT_SESSION_KEY = '123pdfworld_donate_shown_exit_v1';

export type DonorRegion = 'india' | 'international';
export type DonationMethod = 'upi' | 'buymeacoffee';
export type DonationPromptReason = 'manual' | 'task-complete' | 'exit-intent';

export interface DonationInput {
  email: string;
  name?: string;
  mobile?: string;
  region: DonorRegion;
  method: DonationMethod;
  reference?: string;
}

export interface DonationRecord {
  id: string;
  email: string;
  name: string;
  mobile: string;
  region: DonorRegion;
  method: DonationMethod;
  reference: string;
  createdAtMs: number;
}

export interface DonationSubmitResult {
  id: string;
  savedToCloud: boolean;
}

type TaskCompleteListener = (taskLabel?: string) => void;
const taskCompleteListeners = new Set<TaskCompleteListener>();

/**
 * Notify the shell that a user-facing PDF task completed successfully so it can
 * gently offer the voluntary donation prompt (if not already shown/muted/donated).
 */
export function notifyDonationTaskCompleted(taskLabel?: string): void {
  if (typeof window === 'undefined') return;
  taskCompleteListeners.forEach((listener) => {
    try {
      listener(taskLabel);
    } catch {
      // ignore listener errors
    }
  });
}

export function subscribeDonationTaskCompleted(listener: TaskCompleteListener): () => void {
  taskCompleteListeners.add(listener);
  return () => {
    taskCompleteListeners.delete(listener);
  };
}

export function hasUserDonated(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(DONATED_FLAG_KEY) === '1';
  } catch {
    return false;
  }
}

export function markUserDonated(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DONATED_FLAG_KEY, '1');
  } catch {
    // ignore storage error
  }
}

export function isDonationAutoPromptMuted(): boolean {
  if (typeof window === 'undefined') return true;
  if (hasUserDonated()) return true;
  try {
    const raw = window.localStorage.getItem(PROMPT_MUTED_UNTIL_KEY);
    if (!raw) return false;
    const until = Number(raw);
    return Number.isFinite(until) && Date.now() < until;
  } catch {
    return false;
  }
}

export function muteDonationAutoPromptsForToday(): void {
  if (typeof window === 'undefined') return;
  try {
    const until = Date.now() + 24 * 60 * 60 * 1000;
    window.localStorage.setItem(PROMPT_MUTED_UNTIL_KEY, String(until));
  } catch {
    // ignore storage error
  }
}

export function hasDonationPromptShownInSession(kind: 'task' | 'exit'): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const key = kind === 'task' ? PROMPT_SHOWN_TASK_SESSION_KEY : PROMPT_SHOWN_EXIT_SESSION_KEY;
    return window.sessionStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

export function markDonationPromptShownInSession(kind: 'task' | 'exit'): void {
  if (typeof window === 'undefined') return;
  try {
    const key = kind === 'task' ? PROMPT_SHOWN_TASK_SESSION_KEY : PROMPT_SHOWN_EXIT_SESSION_KEY;
    window.sessionStorage.setItem(key, '1');
  } catch {
    // ignore storage error
  }
}

export function detectDefaultDonorRegion(): DonorRegion {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta') return 'india';
    const lang = typeof navigator !== 'undefined' ? navigator.language || '' : '';
    if (/-IN$/i.test(lang)) return 'india';
  } catch {
    // ignore timezone detection error
  }
  return 'international';
}

export function buildDonationUpiDeepLink(): string {
  const params = new URLSearchParams({
    pa: DONATION_UPI_ID,
    pn: DONATION_UPI_PAYEE_NAME,
    cu: 'INR',
    tn: 'Donation for 123PDFWORLD',
  });
  return `upi://pay?${params.toString()}`;
}

function makeDonationDocId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `don_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

/**
 * Validates donor info against the firebase-blueprint.json DonationSubmission schema
 * and records the donation confirmation privately in Firestore (`donations/{donationId}`).
 */
export async function submitDonationConfirmation(
  input: DonationInput,
): Promise<DonationSubmitResult> {
  const email = input.email.replace(/[\r\n\t]+/g, '').trim().toLowerCase().slice(0, DONATION_EMAIL_MAX);
  if (!email || email.length < 3 || !DONATION_EMAIL_REGEX.test(email)) {
    throw new Error('Please enter a valid Email ID.');
  }

  const name = (input.name || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, DONATION_NAME_MAX);
  const mobile = (input.mobile || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[^\d+\-()\s]/g, '')
    .trim()
    .slice(0, DONATION_MOBILE_MAX);
  const reference = (input.reference || '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, DONATION_REF_MAX);
  const region: DonorRegion = input.region === 'india' ? 'india' : 'international';
  const method: DonationMethod = input.method === 'upi' ? 'upi' : 'buymeacoffee';

  const donationId = makeDonationDocId();
  let savedToCloud = false;
  try {
    await setDoc(doc(db, DONATIONS_COLLECTION, donationId), {
      id: donationId,
      email,
      name,
      mobile,
      region,
      method,
      reference,
      thankYouEmailSent: false,
      createdAt: serverTimestamp(),
    });
    savedToCloud = true;
  } catch (error) {
    // Log structured Firestore diagnostics; do not break UX if user is offline
    if (typeof navigator !== 'undefined' && navigator.onLine !== false) {
      try {
        handleFirestoreError(error, OperationType.CREATE, `${DONATIONS_COLLECTION}/${donationId}`);
      } catch {
        // Structured error logged to console for diagnostics; continue with confirmation
      }
    }
  }

  markUserDonated();

  return {
    id: donationId,
    savedToCloud,
  };
}

/**
 * Fetches recent donation confirmations for the verified site admin only.
 * Strictly protected by Firestore security rules (`allow list: if isAdmin()`).
 */
export async function fetchAdminDonations(maxItems = 50): Promise<DonationRecord[]> {
  if (!isVerifiedFirebaseAdmin()) {
    throw new Error('ADMIN_FIREBASE_AUTH_REQUIRED');
  }
  const boundedLimit = Math.max(1, Math.min(100, Math.floor(maxItems)));
  try {
    const q = query(
      collection(db, DONATIONS_COLLECTION),
      orderBy('createdAt', 'desc'),
      limit(boundedLimit),
    );
    const snap = await getDocs(q);
    const records: DonationRecord[] = [];
    snap.forEach((d) => {
      const data = d.data() as Record<string, unknown>;
      const ts = data.createdAt as Timestamp | undefined;
      records.push({
        id: typeof data.id === 'string' ? data.id : d.id,
        email: typeof data.email === 'string' ? data.email : '',
        name: typeof data.name === 'string' ? data.name : '',
        mobile: typeof data.mobile === 'string' ? data.mobile : '',
        region: data.region === 'india' ? 'india' : 'international',
        method: data.method === 'upi' ? 'upi' : 'buymeacoffee',
        reference: typeof data.reference === 'string' ? data.reference : '',
        createdAtMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : 0,
      });
    });
    return records;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, DONATIONS_COLLECTION);
  }
}
