import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Coffee,
  Copy,
  CreditCard,
  ExternalLink,
  Globe,
  Heart,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import {
  buildDonationUpiDeepLink,
  BUY_ME_A_COFFEE_URL,
  detectDefaultDonorRegion,
  DONATION_EMAIL_MAX,
  DONATION_EMAIL_REGEX,
  DONATION_MOBILE_MAX,
  DONATION_NAME_MAX,
  DONATION_QR_IMAGE_PATH,
  DONATION_REF_MAX,
  DONATION_UPI_ID,
  DONATION_UPI_PAYEE_NAME,
  muteDonationAutoPromptsForToday,
  submitDonationConfirmation,
  type DonationMethod,
  type DonationPromptReason,
  type DonationSubmitResult,
  type DonorRegion,
} from '../lib/donations';
import { getDocFlowNative } from '../types/docflowNative';

interface SupportDonateModalProps {
  open: boolean;
  onClose: () => void;
  defaultEmail?: string | null;
  defaultName?: string | null;
  promptReason?: DonationPromptReason;
  taskLabel?: string | null;
}

export function SupportDonateModal({
  open,
  onClose,
  defaultEmail,
  defaultName,
  promptReason = 'manual',
  taskLabel,
}: SupportDonateModalProps) {
  const [region, setRegion] = useState<DonorRegion>(() => detectDefaultDonorRegion());
  const [method, setMethod] = useState<DonationMethod>(() =>
    detectDefaultDonorRegion() === 'india' ? 'upi' : 'buymeacoffee',
  );
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [reference, setReference] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [qrImgFailed, setQrImgFailed] = useState(false);
  const [upiNotice, setUpiNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<DonationSubmitResult | null>(null);

  const nativeBridge = getDocFlowNative();
  const isNativeAndroid = nativeBridge?.platform === 'android';
  const isNativeDesktop = Boolean(nativeBridge?.isNativeDesktop && !isNativeAndroid);

  useEffect(() => {
    if (!open) return;
    if (defaultEmail && !email) setEmail(defaultEmail);
    if (defaultName && !name) setName(defaultName);
  }, [open, defaultEmail, defaultName, email, name]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isAutoPrompt = promptReason === 'task-complete' || promptReason === 'exit-intent';

  const handleSelectRegion = (next: DonorRegion) => {
    setRegion(next);
    setMethod(next === 'india' ? 'upi' : 'buymeacoffee');
  };

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(DONATION_UPI_ID);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2200);
    } catch {
      const input = document.createElement('input');
      input.value = DONATION_UPI_ID;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      input.remove();
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2200);
    }
  };

  const handleOpenExternalUrl = (e: React.MouseEvent<HTMLAnchorElement>, url: string, nextMethod: DonationMethod) => {
    setMethod(nextMethod);
    setUpiNotice(null);
    if (nativeBridge?.openExternal) {
      e.preventDefault();
      void Promise.resolve(nativeBridge.openExternal(url)).then((opened) => {
        if (opened === false && url.startsWith('upi://')) {
          void handleCopyUpi();
          setUpiNotice('No UPI app detected on this device. UPI ID copied — paste it into GPay, PhonePe, or Paytm.');
        }
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !DONATION_EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid Email ID.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitDonationConfirmation({
        email: trimmedEmail,
        name: name.trim(),
        mobile: mobile.trim(),
        region,
        method,
        reference: reference.trim(),
      });
      setResult(res);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not save your donation confirmation. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setErrorMsg(null);
    setReference('');
  };

  const handleDontAskToday = () => {
    muteDonationAutoPromptsForToday();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-donate-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92dvh] flex flex-col rounded-2xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/12 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-white/[0.08] bg-slate-50/80 dark:bg-[#0b1120]/70 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Heart className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="support-donate-title"
                className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug"
              >
                {promptReason === 'task-complete'
                  ? 'Do you like our services?'
                  : promptReason === 'exit-intent'
                    ? 'Before you go — do you like our services?'
                    : 'Support 123PDFWORLD — Keep It Free Forever'}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                {isAutoPrompt
                  ? 'Please consider donating a small amount to keep our services forever free.'
                  : '100% voluntary contributions keep our privacy-first PDF tools free for everyone.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close donation dialog"
            className="p-1.5 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {promptReason === 'task-complete' && !result && (
            <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-emerald-50/90 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-900 dark:text-emerald-100">
              <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">
                  {taskLabel ? `${taskLabel} completed successfully!` : 'Your PDF task completed successfully!'}
                </span>{' '}
                Every tool on 123PDFWORLD is free with zero paywalls. Even a tiny contribution helps cover hosting &amp; development costs.
              </div>
            </div>
          )}

          {result ? (
            <div className="py-6 px-4 sm:px-6 rounded-2xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/10 text-center space-y-4">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Thank You{name.trim() ? `, ${name.trim()}` : ''}!
                </h3>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  Your support has been recorded. Thank you sincerely for helping keep 123PDFWORLD
                  forever free for students, professionals, and communities worldwide!
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 pt-2">
                  &mdash; <strong>{DONATION_UPI_PAYEE_NAME}</strong>, Founder &amp; CEO, 123PDFWORLD
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-white/[0.06] border border-slate-200 dark:border-white/15 hover:bg-slate-50 dark:hover:bg-white/10"
                >
                  Submit Another Confirmation
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700"
                >
                  Back to 123PDFWORLD
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Step 1: Region Selector */}
              <div className="space-y-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Step 1 &middot; Choose Your Region &amp; Payment Method
                </span>
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-[#0b1120] border border-slate-200 dark:border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => handleSelectRegion('india')}
                    className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                      region === 'india'
                        ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5 shrink-0" />
                    <span>Indian Donors (UPI &amp; Card)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectRegion('international')}
                    className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                      region === 'international'
                        ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5 shrink-0" />
                    <span>Non-Indian Donors</span>
                  </button>
                </div>
              </div>

              {/* Payment Options Card */}
              {region === 'india' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                  {/* UPI QR Card */}
                  <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#0b1120]/60 p-4 flex flex-col items-center text-center space-y-3">
                    <div className="w-[208px] h-[208px] rounded-xl bg-white p-2 shadow-xs border border-slate-200 flex items-center justify-center overflow-hidden">
                      {!qrImgFailed ? (
                        <img
                          src={DONATION_QR_IMAGE_PATH}
                          alt={`UPI QR Code (${DONATION_UPI_ID})`}
                          referrerPolicy="no-referrer"
                          onError={() => setQrImgFailed(true)}
                          className="w-full h-full object-contain rounded-md block"
                          draggable={false}
                        />
                      ) : (
                        <div className="p-3 text-center space-y-1.5">
                          <Smartphone className="w-7 h-7 text-blue-600 mx-auto" />
                          <div className="text-xs font-semibold text-slate-800">Pay via UPI ID</div>
                          <div className="text-[11px] font-mono text-blue-700 break-all">{DONATION_UPI_ID}</div>
                        </div>
                      )}
                    </div>
                    <div className="w-full space-y-2">
                      <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        {DONATION_UPI_PAYEE_NAME}
                      </div>
                      <div className="flex items-center gap-1.5 bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/12 rounded-xl px-2.5 py-1.5">
                        <code className="flex-1 text-xs font-mono font-semibold text-slate-900 dark:text-blue-300 truncate text-left">
                          {DONATION_UPI_ID}
                        </code>
                        <button
                          type="button"
                          onClick={() => {
                            setMethod('upi');
                            void handleCopyUpi();
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-600 hover:bg-blue-700 text-white shrink-0"
                        >
                          {copiedUpi ? (
                            <>
                              <Check className="w-3 h-3" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              Copy UPI
                            </>
                          )}
                        </button>
                      </div>
                      {isNativeDesktop ? (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Scan this QR code with GPay, PhonePe, Paytm, or any UPI app on your phone.
                        </p>
                      ) : (
                        <a
                          href={buildDonationUpiDeepLink()}
                          onClick={(e) => handleOpenExternalUrl(e, buildDonationUpiDeepLink(), 'upi')}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 transition-colors"
                        >
                          <Smartphone className="w-3.5 h-3.5" />
                          Open in UPI App (GPay / PhonePe / Paytm)
                        </a>
                      )}
                      {upiNotice && (
                        <p className="text-[11px] text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 rounded-lg px-2.5 py-1.5">
                          {upiNotice}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Credit Card option for Indian Donors via Buy Me a Coffee */}
                  <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#0b1120]/60 p-4 flex flex-col justify-between space-y-4">
                    <div className="space-y-2.5">
                      <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center">
                        <CreditCard className="w-4.5 h-4.5" />
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Prefer Credit Card?
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        Indian supporters can also donate securely with a credit or debit card via our
                        official Buy Me a Coffee page.
                      </p>
                      <div className="rounded-xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/10 p-3 text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
                        <div className="font-semibold text-slate-800 dark:text-slate-100">
                          0% Fee UPI or Card Support:
                        </div>
                        <div>&bull; Scan the UPI QR on the left for instant 0%-fee UPI transfer</div>
                        <div>&bull; Or use Buy Me a Coffee below for Credit Card payments</div>
                      </div>
                    </div>

                    <a
                      href={BUY_ME_A_COFFEE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => handleOpenExternalUrl(e, BUY_ME_A_COFFEE_URL, 'buymeacoffee')}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 transition-colors shadow-xs"
                    >
                      <Coffee className="w-4 h-4" />
                      <span>Donate via Credit Card (Buy Me a Coffee)</span>
                      <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                    </a>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/60 dark:bg-amber-500/10 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                      <Coffee className="w-4.5 h-4.5 text-amber-600 dark:text-amber-300" />
                      <span>Buy Me a Coffee &mdash; Global Supporter Page</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-md">
                      Supports international credit/debit cards, Apple Pay, and Google Pay in your
                      local currency. Even a small contribution helps keep 123PDFWORLD forever free.
                    </p>
                  </div>
                  <a
                    href={BUY_ME_A_COFFEE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => handleOpenExternalUrl(e, BUY_ME_A_COFFEE_URL, 'buymeacoffee')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 transition-colors shadow-xs whitespace-nowrap shrink-0"
                  >
                    <Coffee className="w-4 h-4" />
                    <span>Donate on Buy Me a Coffee</span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                  </a>
                </div>
              )}

              {/* Step 2: Supporter Confirmation Form */}
              <form
                onSubmit={handleSubmit}
                className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0b1120]/50 p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                      Step 2 &middot; Record Your Support
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                      Confirm Your Donation Details
                    </h3>
                  </div>
                  <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#111c34] p-0.5 rounded-lg border border-slate-200 dark:border-white/10">
                    {region === 'india' && (
                      <button
                        type="button"
                        onClick={() => setMethod('upi')}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                          method === 'upi'
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        Paid via UPI
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setMethod('buymeacoffee')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                        method === 'buymeacoffee'
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Paid via Buy Me a Coffee
                    </button>
                  </div>
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-200">
                    {errorMsg}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="donor-email"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
                    >
                      Email ID <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="donor-email"
                      type="email"
                      required
                      maxLength={DONATION_EMAIL_MAX}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm text-slate-900 dark:text-white bg-slate-50 dark:bg-[#111c34] border border-slate-200 dark:border-white/15 focus:outline-none focus:border-blue-500 placeholder:text-slate-400"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="donor-name"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
                    >
                      Name <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      id="donor-name"
                      type="text"
                      maxLength={DONATION_NAME_MAX}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm text-slate-900 dark:text-white bg-slate-50 dark:bg-[#111c34] border border-slate-200 dark:border-white/15 focus:outline-none focus:border-blue-500 placeholder:text-slate-400"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="donor-mobile"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
                    >
                      Mobile No <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      id="donor-mobile"
                      type="tel"
                      maxLength={DONATION_MOBILE_MAX}
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder={region === 'india' ? '+91 98765 43210' : '+1 555 010 9999'}
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm text-slate-900 dark:text-white bg-slate-50 dark:bg-[#111c34] border border-slate-200 dark:border-white/15 focus:outline-none focus:border-blue-500 placeholder:text-slate-400"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="donor-reference"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
                    >
                      UPI UTR / Payment Reference <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      id="donor-reference"
                      type="text"
                      maxLength={DONATION_REF_MAX}
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                      placeholder="Optional transaction ID or short note"
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm text-slate-900 dark:text-white bg-slate-50 dark:bg-[#111c34] border border-slate-200 dark:border-white/15 focus:outline-none focus:border-blue-500 placeholder:text-slate-400"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Your details are kept strictly private and visible only to the founder.
                  </p>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 transition-colors shadow-xs whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {submitting ? 'Saving...' : 'Confirm Donation'}
                  </button>
                </div>
              </form>

              {isAutoPrompt && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500 dark:text-slate-400">
                  <button
                    type="button"
                    onClick={handleDontAskToday}
                    className="hover:text-slate-800 dark:hover:text-slate-200 underline underline-offset-2 transition-colors"
                  >
                    Don&apos;t ask again today
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3.5 py-1.5 rounded-lg font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                  >
                    Maybe later
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
