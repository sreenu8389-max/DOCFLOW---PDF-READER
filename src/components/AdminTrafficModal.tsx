import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  ExternalLink,
  Heart,
  Lock,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  fetchAdminSiteTraffic,
  isVerifiedFirebaseAdmin,
  SITE_ADMIN_EMAIL,
  type AdminTrafficSummary,
} from '../lib/siteTraffic';
import {
  fetchAdminDonations,
  type DonationRecord,
} from '../lib/donations';
import {
  ensureFirebaseAuthFromDriveSession,
  signInAdminFirebaseAuth,
  UnauthorizedDomainError,
} from '../lib/firebase';

interface AdminTrafficModalProps {
  open: boolean;
  onClose: () => void;
  accountEmail?: string | null;
}

const SECTION_LABELS: Array<{
  key: 'home' | 'editor' | 'scanner' | 'organize' | 'convert';
  label: string;
  route: string;
  barClass: string;
}> = [
  { key: 'home', label: 'Home Library', route: '/', barClass: 'bg-blue-600' },
  { key: 'editor', label: 'PDF Editor', route: '/editor', barClass: 'bg-indigo-600' },
  { key: 'scanner', label: 'Scanner', route: '/scanner', barClass: 'bg-emerald-600' },
  { key: 'organize', label: 'Organize', route: '/organize', barClass: 'bg-amber-500' },
  { key: 'convert', label: 'OCR & Convert', route: '/convert', barClass: 'bg-violet-600' },
];

export function AdminTrafficModal({
  open,
  onClose,
  accountEmail,
}: AdminTrafficModalProps) {
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [needsFirebaseVerify, setNeedsFirebaseVerify] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [summary, setSummary] = useState<AdminTrafficSummary | null>(null);
  const [donations, setDonations] = useState<DonationRecord[]>([]);
  const [activeTab, setActiveTab] = useState<'traffic' | 'donations'>('traffic');

  const loadTraffic = useCallback(async () => {
    setErrorMsg(null);
    if (!isVerifiedFirebaseAdmin()) {
      setLoading(true);
      try {
        await ensureFirebaseAuthFromDriveSession();
      } finally {
        setLoading(false);
      }
    }
    if (!isVerifiedFirebaseAdmin()) {
      setNeedsFirebaseVerify(true);
      return;
    }
    setNeedsFirebaseVerify(false);
    setLoading(true);
    try {
      const [data, donorRows] = await Promise.all([
        fetchAdminSiteTraffic(90),
        fetchAdminDonations(50).catch((err) => {
          console.warn('Unable to load donations list:', err);
          return [] as DonationRecord[];
        }),
      ]);
      setSummary(data);
      setDonations(donorRows);
    } catch (err) {
      if (err instanceof Error && err.message === 'ADMIN_FIREBASE_AUTH_REQUIRED') {
        setNeedsFirebaseVerify(true);
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Unable to load visitor statistics right now.',
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void loadTraffic();
  }, [open, loadTraffic]);

  const handleVerifyAdmin = async () => {
    setVerifying(true);
    setErrorMsg(null);
    try {
      const verifiedUser = await signInAdminFirebaseAuth(accountEmail || SITE_ADMIN_EMAIL);
      if (
        !verifiedUser.email ||
        verifiedUser.email.toLowerCase() !== SITE_ADMIN_EMAIL ||
        !verifiedUser.emailVerified
      ) {
        setErrorMsg(`Please sign in with the verified admin account (${SITE_ADMIN_EMAIL}).`);
        return;
      }
      setNeedsFirebaseVerify(false);
      await loadTraffic();
    } catch (err) {
      if (err instanceof UnauthorizedDomainError) {
        setErrorMsg(
          `Add "${err.hostname}" under Firebase Console → Authentication → Settings → Authorized domains to verify admin login on this domain.`,
        );
      } else {
        setErrorMsg(
          err instanceof Error ? err.message : 'Admin verification was cancelled or failed.',
        );
      }
    } finally {
      setVerifying(false);
    }
  };

  if (!open) return null;

  const maxDailyBar = Math.max(
    1,
    ...(summary?.recent14Days.map((d) => d.visits) || [1]),
  );
  const totalSectionViews = summary
    ? Object.values(summary.sectionTotals).reduce((sum, n) => sum + n, 0)
    : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Private Visitor Traffic"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] flex flex-col bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <BarChart3 className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 truncate">
                  Private Visitor Traffic
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-200/80 text-[11px] font-semibold text-slate-700">
                  <Lock className="w-3 h-3" />
                  Admin Only
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate">
                Visible exclusively to {SITE_ADMIN_EMAIL} · Session-deduplicated daily counts (UTC)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!needsFirebaseVerify && (
              <button
                type="button"
                onClick={() => void loadTraffic()}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-60 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            )}
            <a
              href="https://analytics.google.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 transition-colors"
            >
              GA4
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close visitor traffic panel"
              className="p-1.5 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Admin Section Tabs */}
        {!needsFirebaseVerify && (
          <div className="px-6 pt-3 border-b border-slate-200 bg-white flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('traffic')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors ${
                activeTab === 'traffic'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Visitor Traffic
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('donations')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors ${
                activeTab === 'donations'
                  ? 'border-rose-600 text-rose-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Heart className="w-3.5 h-3.5 text-rose-500" />
              Donations ({donations.length})
            </button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {errorMsg}
            </div>
          )}

          {needsFirebaseVerify ? (
            <div className="py-10 px-6 text-center rounded-2xl border border-slate-200 bg-slate-50/70 space-y-4">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="text-sm font-bold text-slate-900">
                  Verify Admin Session to View Private Counts
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Your database security rules block all public reads. Confirm your Google
                  admin session ({SITE_ADMIN_EMAIL}) once to load live visitor counts directly
                  inside 123PDFWORLD.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleVerifyAdmin()}
                disabled={verifying}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold shadow-sm transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                {verifying ? 'Verifying...' : 'Verify Admin Google Account'}
              </button>
            </div>
          ) : loading && !summary ? (
            <div className="py-14 flex flex-col items-center justify-center gap-3 text-slate-500">
              <div className="w-8 h-8 rounded-full border-2 border-blue-200 border-t-blue-600 animate-spin" />
              <span className="text-xs font-medium">Loading private admin metrics...</span>
            </div>
          ) : activeTab === 'donations' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/60">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-rose-700">
                    Recorded Donors
                  </div>
                  <div className="mt-1 text-2xl font-extrabold text-rose-950 tabular-nums">
                    {donations.length.toLocaleString()}
                  </div>
                  <div className="mt-0.5 text-[11px] text-rose-700">Latest 50 confirmations</div>
                </div>
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    UPI (India)
                  </div>
                  <div className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
                    {donations.filter((d) => d.method === 'upi').length.toLocaleString()}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">sreenu8389-9@okaxis</div>
                </div>
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 col-span-2 sm:col-span-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Buy Me a Coffee
                  </div>
                  <div className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
                    {donations.filter((d) => d.method === 'buymeacoffee').length.toLocaleString()}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">Card &amp; International</div>
                </div>
              </div>

              {donations.length === 0 ? (
                <div className="py-10 px-6 text-center rounded-xl border border-slate-200 bg-slate-50/60 text-xs text-slate-600">
                  No donor confirmations recorded yet. When a supporter submits their confirmation
                  form, their email, optional name/mobile, payment method, and reference will appear
                  here privately.
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Recent Donation Confirmations
                    </h3>
                  </div>
                  <div className="overflow-x-auto max-h-80 overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-white sticky top-0 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                        <tr>
                          <th className="px-3 py-2 font-semibold">Date</th>
                          <th className="px-3 py-2 font-semibold">Donor</th>
                          <th className="px-3 py-2 font-semibold">Email &amp; Mobile</th>
                          <th className="px-3 py-2 font-semibold">Method</th>
                          <th className="px-3 py-2 font-semibold">Ref / UTR</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {donations.map((row) => (
                          <tr key={row.id} className="hover:bg-slate-50">
                            <td className="px-3 py-2 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                              {row.createdAtMs
                                ? new Date(row.createdAtMs).toLocaleDateString()
                                : '—'}
                            </td>
                            <td className="px-3 py-2 font-semibold text-slate-900">
                              {row.name || <span className="text-slate-400 font-normal">Anonymous</span>}
                            </td>
                            <td className="px-3 py-2 text-slate-700">
                              <div className="font-medium break-all">{row.email}</div>
                              {row.mobile && (
                                <div className="text-[11px] text-slate-500">{row.mobile}</div>
                              )}
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap">
                              <span
                                className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                                  row.method === 'upi'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                                }`}
                              >
                                {row.method === 'upi' ? 'UPI (IN)' : 'BuyMeACoffee'}
                              </span>
                            </td>
                            <td className="px-3 py-2 font-mono text-[11px] text-slate-600 max-w-[160px] truncate">
                              {row.reference || '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          ) : summary ? (
            <>
              {/* KPI Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Today
                  </div>
                  <div className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
                    {summary.todayVisits.toLocaleString()}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">{summary.todayDate}</div>
                </div>
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Last 7 Days
                  </div>
                  <div className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
                    {summary.last7DaysVisits.toLocaleString()}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">Unique sessions</div>
                </div>
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Last 30 Days
                  </div>
                  <div className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
                    {summary.last30DaysVisits.toLocaleString()}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">Unique sessions</div>
                </div>
                <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/60">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-blue-700">
                    Recorded Total
                  </div>
                  <div className="mt-1 text-2xl font-extrabold text-blue-950 tabular-nums">
                    {summary.allRecordedVisits.toLocaleString()}
                  </div>
                  <div className="mt-0.5 text-[11px] text-blue-700">
                    {summary.daysTracked} {summary.daysTracked === 1 ? 'day' : 'days'} tracked
                  </div>
                </div>
              </div>

              {/* 14-Day Bar Chart */}
              <div className="p-4 rounded-xl border border-slate-200 bg-white">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Last 14 Days Visitors
                  </h3>
                  <span className="text-[11px] text-slate-400">Hover bars for exact count</span>
                </div>
                <div className="h-36 flex items-end gap-1.5 sm:gap-2 pt-4">
                  {summary.recent14Days.map((day) => {
                    const pct = Math.max(4, Math.round((day.visits / maxDailyBar) * 100));
                    const isToday = day.date === summary.todayDate;
                    return (
                      <div
                        key={day.date}
                        title={`${day.date}: ${day.visits.toLocaleString()} visits`}
                        className="flex-1 flex flex-col items-center gap-1.5 min-w-0 group"
                      >
                        <span className="text-[10px] font-semibold text-slate-500 tabular-nums opacity-80 group-hover:opacity-100">
                          {day.visits > 0 ? day.visits : ''}
                        </span>
                        <div className="w-full h-24 flex items-end">
                          <div
                            style={{ height: `${day.visits === 0 ? 3 : pct}%` }}
                            className={`w-full rounded-t-md transition-all ${
                              day.visits === 0
                                ? 'bg-slate-100'
                                : isToday
                                  ? 'bg-blue-600 group-hover:bg-blue-700'
                                  : 'bg-blue-400/80 group-hover:bg-blue-500'
                            }`}
                          />
                        </div>
                        <span className="text-[10px] text-slate-500 truncate max-w-full">
                          {day.label.split(' ')[1]}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Tool Breakdown */}
              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Tool &amp; Page Views (Recorded Window)
                  </h3>
                  <span className="text-xs font-semibold text-slate-500 tabular-nums">
                    {totalSectionViews.toLocaleString()} total section views
                  </span>
                </div>
                <div className="space-y-2.5">
                  {SECTION_LABELS.map((item) => {
                    const count = summary.sectionTotals[item.key];
                    const share =
                      totalSectionViews > 0 ? Math.round((count / totalSectionViews) * 100) : 0;
                    return (
                      <div key={item.key} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-800">{item.label}</span>
                            <span className="font-mono text-[11px] text-slate-400">
                              {item.route}
                            </span>
                          </div>
                          <span className="font-semibold text-slate-700 tabular-nums">
                            {count.toLocaleString()}{' '}
                            <span className="text-slate-400 font-normal">({share}%)</span>
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            style={{ width: `${share}%` }}
                            className={`h-full rounded-full ${item.barClass}`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Daily Breakdown Table */}
              {summary.rows.length > 0 && (
                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Daily History
                    </h3>
                  </div>
                  <div className="overflow-x-auto max-h-56 overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-white sticky top-0 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                        <tr>
                          <th className="px-4 py-2 font-semibold">Date (UTC)</th>
                          <th className="px-3 py-2 font-semibold text-right">Visits</th>
                          <th className="px-3 py-2 font-semibold text-right">Home</th>
                          <th className="px-3 py-2 font-semibold text-right">Editor</th>
                          <th className="px-3 py-2 font-semibold text-right">Scanner</th>
                          <th className="px-3 py-2 font-semibold text-right">Organize</th>
                          <th className="px-4 py-2 font-semibold text-right">Convert</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 tabular-nums">
                        {summary.rows.map((row) => (
                          <tr key={row.date} className="hover:bg-slate-50">
                            <td className="px-4 py-2 font-mono text-slate-700">{row.date}</td>
                            <td className="px-3 py-2 text-right font-bold text-slate-900">
                              {row.visits.toLocaleString()}
                            </td>
                            <td className="px-3 py-2 text-right text-slate-600">
                              {row.home.toLocaleString()}
                            </td>
                            <td className="px-3 py-2 text-right text-slate-600">
                              {row.editor.toLocaleString()}
                            </td>
                            <td className="px-3 py-2 text-right text-slate-600">
                              {row.scanner.toLocaleString()}
                            </td>
                            <td className="px-3 py-2 text-right text-slate-600">
                              {row.organize.toLocaleString()}
                            </td>
                            <td className="px-4 py-2 text-right text-slate-600">
                              {row.convert.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
