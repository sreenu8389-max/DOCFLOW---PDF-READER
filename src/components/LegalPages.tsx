import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { DocFlowLogo } from './DocFlowLogo';
import { ThemeSelector } from './ThemeSelector';
import { LanguageSelector } from './LanguageSelector';

export type LegalPageKind = 'privacy-policy' | 'terms-and-conditions' | 'support' | 'about';

interface LegalPageProps {
  page: LegalPageKind;
  onNavigate: (target: LegalPageKind | null) => void;
}

export const LegalPage: React.FC<LegalPageProps> = ({ page, onNavigate }) => {
  const isPrivacy = page === 'privacy-policy';
  const isTerms = page === 'terms-and-conditions';
  const isSupport = page === 'support';
  const isAbout = page === 'about';

  return (
    <div className="min-h-screen docflow-blueprint-bg text-slate-900 dark:text-[#f8fafc] flex flex-col">
      <header className="sticky top-0 z-20 bg-white/85 dark:bg-[#0b1120]/85 backdrop-blur-xl border-b border-slate-200/80 dark:border-white/[0.08]">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate(null);
            }}
            className="inline-flex items-center"
          >
            <DocFlowLogo size="md" tone="auto" />
          </a>

          <nav className="flex flex-wrap items-center gap-2" aria-label="Company and legal navigation">
            <a
              href="/support"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('support');
              }}
              aria-current={isSupport ? 'page' : undefined}
              className={`btn-3d px-3.5 py-2 rounded-[10px] text-xs font-semibold border transition-colors ${
                isSupport
                  ? 'border-blue-200 text-blue-700 bg-blue-50 dark:border-white/15 dark:text-white dark:bg-[#182849]'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/[0.05]'
              }`}
            >
              Support
            </a>
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('about');
              }}
              aria-current={isAbout ? 'page' : undefined}
              className={`btn-3d px-3.5 py-2 rounded-[10px] text-xs font-semibold border transition-colors ${
                isAbout
                  ? 'border-blue-200 text-blue-700 bg-blue-50 dark:border-white/15 dark:text-white dark:bg-[#182849]'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/[0.05]'
              }`}
            >
              About &amp; Team
            </a>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('privacy-policy');
              }}
              aria-current={isPrivacy ? 'page' : undefined}
              className={`btn-3d px-3.5 py-2 rounded-[10px] text-xs font-semibold border transition-colors ${
                isPrivacy
                  ? 'border-blue-200 text-blue-700 bg-blue-50 dark:border-white/15 dark:text-white dark:bg-[#182849]'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/[0.05]'
              }`}
            >
              Privacy Policy
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('terms-and-conditions');
              }}
              aria-current={isTerms ? 'page' : undefined}
              className={`btn-3d px-3.5 py-2 rounded-[10px] text-xs font-semibold border transition-colors ${
                isTerms
                  ? 'border-blue-200 text-blue-700 bg-blue-50 dark:border-white/15 dark:text-white dark:bg-[#182849]'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/[0.05]'
              }`}
            >
              Terms &amp; Conditions
            </a>
            <LanguageSelector compact />
            <ThemeSelector compact />
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate(null);
              }}
              className="btn-3d btn-3d-prominent inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] text-xs font-bold text-white bg-gradient-to-br from-blue-600 to-blue-700 border border-white/20 shadow-[0_4px_16px_rgba(37,99,235,0.3)] hover:from-blue-500 hover:to-blue-700 transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to 123PDFWORLD
            </a>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-12">
        <article className="bg-white text-slate-900 rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-xl dark:shadow-2xl p-6 sm:p-12 space-y-6">
          <div className="border-b border-slate-200 pb-5 space-y-2">
            <div className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-blue-600">
              {isSupport
                ? 'Customer Support & Help Center'
                : isAbout
                  ? 'Developer Information & Company Profile'
                  : 'Legal Documentation'}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {isSupport
                ? '123PDFWORLD Support'
                : isAbout
                  ? 'About VIKSHIT BHARAT TECHNOLOGIES'
                  : isPrivacy
                    ? 'Privacy Policy'
                    : 'Terms & Conditions'}
            </h1>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-slate-500">
              {isSupport ? (
                <>
                  <span>
                    <strong className="text-slate-900">Developer:</strong> VIKSHIT BHARAT TECHNOLOGIES
                  </span>
                  <span>
                    <strong className="text-slate-900">Support Email:</strong> ceo@123pdfworld.com
                  </span>
                  <span>
                    <strong className="text-slate-900">Response Time:</strong> Within 1–2 business days
                  </span>
                </>
              ) : isAbout ? (
                <>
                  <span>
                    <strong className="text-slate-900">Developer:</strong> VIKSHIT BHARAT TECHNOLOGIES
                  </span>
                  <span>
                    <strong className="text-slate-900">Founded:</strong> 2026 &middot; Individual (Proprietorship)
                  </span>
                  <span>
                    <strong className="text-slate-900">Headquarters:</strong> Hyderabad, Telangana, India
                  </span>
                </>
              ) : (
                <>
                  <span>
                    <strong className="text-slate-900">Effective Date:</strong> December 5, 2026
                  </span>
                  <span>
                    <strong className="text-slate-900">Last Updated:</strong> December 26, 2026
                  </span>
                </>
              )}
            </div>
          </div>

          {(isPrivacy || isTerms) && (
            <div className="rounded-2xl bg-blue-50/70 border border-blue-200 p-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
              <strong>Operator Details:</strong>{' '}
              {isPrivacy
                ? 'This policy applies to '
                : 'These Terms & Conditions apply to '}
              <strong>123PDFWORLD</strong> (
              <a
                href="https://123pdfworld.com/"
                className="text-[#2563EB] underline underline-offset-2"
              >
                https://123pdfworld.com
              </a>
              ) and our Android&trade; mobile game <strong>Asta Chamma / JiggyBoard</strong> (
              <code className="font-mono text-xs bg-white/80 rounded px-1">com.aistudio.jiggyboard.svsiwn</code>
              ), operated by <strong>VIKSHIT BHARAT TECHNOLOGIES</strong> (123pdfworld.com), HIG 11 &amp; 12, Tanesha Nagar, Manikonda, Hyderabad - 500089, Telangana, India. Contact:{' '}
              <a
                href="mailto:ceo@123pdfworld.com"
                className="text-[#2563EB] underline underline-offset-2"
              >
                ceo@123pdfworld.com
              </a>
              .
            </div>
          )}

          {isSupport ? (
            <div className="space-y-6 text-sm text-slate-700 leading-relaxed">
              <p>
                Welcome to the official Support &amp; Help Center for <strong>123PDFWORLD</strong> (Web Studio, Google Drive&trade; integration, Windows Desktop Reader, Google Chrome&trade; Offline Extension, and Android&trade; Reader).
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
                  <h2 className="font-display text-base font-bold text-slate-900">Direct Email Support</h2>
                  <p className="text-xs sm:text-sm text-slate-600">
                    For technical support, bug reports, Google Drive&trade; questions, or account/data inquiries, email:
                  </p>
                  <p>
                    <a href="mailto:ceo@123pdfworld.com?subject=123PDFWORLD%20Support%20Request" className="text-[#2563EB] font-semibold underline underline-offset-2">
                      ceo@123pdfworld.com
                    </a>
                  </p>
                  <p className="text-xs text-slate-500">Mon–Sat, 9:30 AM – 6:30 PM IST. Replies within 1–2 business days.</p>
                </div>
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
                  <h2 className="font-display text-base font-bold text-slate-900">Developer Office</h2>
                  <p className="text-xs sm:text-sm text-slate-600">
                    <strong>VIKSHIT BHARAT TECHNOLOGIES</strong>
                    <br />
                    HIG 11 &amp; 12, Tanesha Nagar, Manikonda, Hyderabad – 500089, Telangana, India.
                  </p>
                </div>
              </div>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">1. Google Drive&trade; Integration Guide</h2>
                <ol className="list-decimal pl-5 space-y-1.5">
                  <li>Right-click any PDF in Google Drive&trade; and select <strong>Open with &rarr; 123PDFWORLD</strong>, or sign in inside 123PDFWORLD to sync your files.</li>
                  <li>Approve the per-file permission (<code className="font-mono text-xs bg-slate-100 rounded px-1">drive.file</code>) so 123PDFWORLD only accesses PDFs you explicitly open or save in <code className="font-mono text-xs bg-slate-100 rounded px-1">My Drive / DocFlow</code>.</li>
                  <li>Save edits back to Google Drive&trade; or download locally anytime.</li>
                </ol>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">2. Troubleshooting &amp; FAQs</h2>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong>Disconnect Google Drive&trade;:</strong> Click <em>Sign out</em> in the app header or revoke permissions anytime at{' '}
                    <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer" className="text-[#2563EB] underline underline-offset-2">
                      myaccount.google.com/permissions
                    </a>
                    .
                  </li>
                  <li>
                    <strong>Sign-in popup blocked:</strong> Allow popups for <code className="font-mono text-xs bg-slate-100 rounded px-1">https://123pdfworld.com</code> in your browser address bar and retry.
                  </li>
                  <li>
                    <strong>Offline OCR &amp; Conversion:</strong> Use the Convert tab for 100% local OCR in English and all 22 official Indian languages, plus export to Word, Excel, PowerPoint, and images.
                  </li>
                  <li>
                    <strong>USB DSC Token Signing (Windows):</strong> Use the standalone 123PDFWORLD-READER desktop app with your token&rsquo;s Windows CSP/minidriver installed; your private key never leaves the token.
                  </li>
                </ul>
              </section>

              <p className="text-xs text-slate-500 pt-2 border-t border-slate-200">
                Google Drive&trade;, Google Workspace&trade;, Google Workspace Marketplace&trade;, Google Docs&trade;, Google Chrome&trade;, Google Play&trade;, and Android&trade; are trademarks of Google LLC. 123PDFWORLD is independently developed by VIKSHIT BHARAT TECHNOLOGIES and is not affiliated with or endorsed by Google LLC.
              </p>
            </div>
          ) : isAbout ? (
            <div className="space-y-6 text-sm text-slate-700 leading-relaxed">
              <div className="rounded-2xl bg-blue-50/70 border border-blue-200 p-4 text-slate-800">
                <strong>VIKSHIT BHARAT TECHNOLOGIES</strong> (operating <strong>123PDFWORLD / DocFlow PDF</strong> at{' '}
                <a href="https://123pdfworld.com/" className="text-[#2563EB] underline underline-offset-2">
                  123pdfworld.com
                </a>{' '}
                and <code className="font-mono text-xs bg-white/80 rounded px-1">docflowpdf.online</code>) is an independent, founder-led software venture founded in <strong>2026</strong> in Hyderabad, India (Individual Proprietorship). We build privacy-first, offline-capable PDF productivity software, Indic-language OCR &amp; Read Aloud tools, Chrome extensions, and Android apps.
              </div>

              <section id="team" className="space-y-3">
                <h2 className="font-display text-lg font-bold text-slate-900">1. Founding Team &amp; Leadership</h2>
                <div className="rounded-2xl border-2 border-slate-900 bg-slate-50/60 p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
                    <div className="flex items-center gap-3.5">
                      <div className="w-14 h-14 rounded-xl bg-slate-900 text-white font-display font-extrabold text-lg flex items-center justify-center shrink-0">
                        GSR
                      </div>
                      <div>
                        <h3 className="font-display text-lg font-extrabold text-slate-900">
                          Gunturu Srinivasa Reddy
                        </h3>
                        <p className="text-xs font-mono font-bold text-blue-600">
                          Founder &amp; Lead Developer (Sole Founder)
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Hyderabad, Telangana, India &middot; Executive MBA, VALAR Institute (2026)
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href="https://www.linkedin.com/in/gsreddyoffl1/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors"
                      >
                        LinkedIn &nearr;
                      </a>
                      <a
                        href="https://github.com/sreenu8389-max"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 transition-colors"
                      >
                        GitHub &nearr;
                      </a>
                      <a
                        href="mailto:ceo@123pdfworld.com"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 transition-colors"
                      >
                        Email
                      </a>
                    </div>
                  </div>

                  <p>
                    <strong>Gunturu Srinivasa Reddy</strong> is a Hyderabad-based finance executive and independent software builder behind <strong>123PDFWORLD / DocFlow PDF</strong>. He currently serves as <strong>Finance Director at Mahila Abhivruddhi Society (APMAS)</strong> in Hyderabad, bringing deep domain expertise in enterprise finance, compliance, and document-heavy institutional workflows. He holds an <strong>Executive MBA in Strategic Leadership from VALAR Institute (2026)</strong>.
                  </p>
                  <p>
                    Combining his operational background with modern cloud and AI tooling &mdash; including <strong>Google Cloud Platform, Google AI Studio, Firebase, and Android Studio</strong> &mdash; he solely builds and maintains the 123PDFWORLD web studio, Chrome extension, Windows/Linux offline readers, and Android apps designed for privacy-first local processing and accessibility across <strong>40+ Indic and world languages</strong>.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200 text-xs">
                    <div className="rounded-xl bg-white border border-slate-200 p-3">
                      <div className="font-mono uppercase text-[10px] text-slate-500 mb-1">Executive Role</div>
                      <div className="font-semibold text-slate-900">Finance Director, APMAS (Hyderabad)</div>
                    </div>
                    <div className="rounded-xl bg-white border border-slate-200 p-3">
                      <div className="font-mono uppercase text-[10px] text-slate-500 mb-1">Education</div>
                      <div className="font-semibold text-slate-900">Executive MBA, VALAR Institute (2026)</div>
                    </div>
                    <div className="rounded-xl bg-white border border-slate-200 p-3">
                      <div className="font-mono uppercase text-[10px] text-slate-500 mb-1">Entity &amp; Roles</div>
                      <div className="font-semibold text-slate-900">Solo-Founded Proprietorship (Est. 2026)</div>
                    </div>
                  </div>
                </div>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">2. Our Mission</h2>
                <p>
                  We believe everyday PDF editing, scanning, signing, OCR, and voice reading should be fast, private, and accessible offline without uploading sensitive files to third-party servers. Our local-first architecture brings full document tools and Indic-language accessibility directly to users&rsquo; devices.
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="font-display text-lg font-bold text-slate-900">3. Competitive Advantages &amp; Product Firsts</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1">
                    <h3 className="font-display font-bold text-slate-900">100% Zero-Upload Local Engine</h3>
                    <p className="text-slate-600">
                      Editing, signing, OCR, compression, and Office conversion execute inside local device memory via WebAssembly—free, with zero server uploads or daily paywalls.
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1">
                    <h3 className="font-display font-bold text-slate-900">Single-Window Merge, Move-to-Page &amp; Compress</h3>
                    <p className="text-slate-600">
                      Merge PDFs, jump/move pages straight to an exact target page number, reorder, split, and run cancellable low-memory compression in one continuous window.
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1">
                    <h3 className="font-display font-bold text-slate-900">3D Flipbook Mode + Indic OCR &amp; Read Aloud</h3>
                    <p className="text-slate-600">
                      Interactive two-page 3D Flipbook reading combined with offline OCR and Read Aloud / Audiobook playback across English and 22 official Indian languages (40+ languages accessible).
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1">
                    <h3 className="font-display font-bold text-slate-900">USB DSC Tokens, Direct Save &amp; Local PC Fonts</h3>
                    <p className="text-slate-600">
                      Native X.509 &amp; USB DSC hardware token signing (keys never leave the token), Chrome/Edge direct in-place save, local PC font access, and live camera/flatbed scanning.
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1">
                    <h3 className="font-display font-bold text-slate-900">Client-Side Preflight, Print-Ready &amp; Batch ZIP</h3>
                    <p className="text-slate-600">
                      Built-in PDF Preflight audit (XFA, DRM, fonts, color spaces), Print-Ready PDF preparation, fillable AcroForm design, and sequential Batch Processing with ZIP export.
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1">
                    <h3 className="font-display font-bold text-slate-900">Cross-Platform Offline + BOSS Linux Air-Gap</h3>
                    <p className="text-slate-600">
                      Unified Web PWA, Chrome Extension, Windows, Android, and GPG-signed Linux / BOSS Linux zero-outbound air-gap packages built for institutional and enterprise compliance.
                    </p>
                  </div>
                </div>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">4. Products Built by VIKSHIT BHARAT TECHNOLOGIES</h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li><strong>123PDFWORLD / DocFlow PDF Web Studio:</strong> Browser-based PDF editor, fillable form builder, scanner, organizer, compressor, OCR, voice reader, and Office converter with optional Google Drive&trade; integration.</li>
                  <li><strong>123PDFWORLD-READER (Windows &amp; Linux):</strong> Offline desktop reader with 500% HiDPI zoom, offline OCR &amp; Read Aloud, 128-bit encryption, BOSS Linux air-gap support, and USB DSC hardware token signing.</li>
                  <li><strong>123PDFWORLD for Google Chrome&trade;:</strong> Offline PDF reader extension for Google Chrome&trade;.</li>
                  <li><strong>Mobile Apps for Android&trade;:</strong> 123PDFWORLD Android&trade; Reader and our traditional board game <strong>Asta Chamma</strong> on Google Play.</li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">5. Company Details &amp; Official Contact</h2>
                <ul className="list-disc pl-5 space-y-1">
                  <li><strong>Entity / Publisher:</strong> VIKSHIT BHARAT TECHNOLOGIES (Individual Proprietorship, Founded 2026)</li>
                  <li><strong>Sole Founder &amp; Lead Developer:</strong> Gunturu Srinivasa Reddy</li>
                  <li><strong>LinkedIn:</strong> <a href="https://www.linkedin.com/in/gsreddyoffl1/" target="_blank" rel="noopener noreferrer" className="text-[#2563EB] underline underline-offset-2">linkedin.com/in/gsreddyoffl1</a></li>
                  <li><strong>GitHub:</strong> <a href="https://github.com/sreenu8389-max" target="_blank" rel="noopener noreferrer" className="text-[#2563EB] underline underline-offset-2">github.com/sreenu8389-max</a></li>
                  <li><strong>Email:</strong> <a href="mailto:ceo@123pdfworld.com" className="text-[#2563EB] underline underline-offset-2">ceo@123pdfworld.com</a></li>
                  <li><strong>Office Address:</strong> HIG 11 &amp; 12, Tanesha Nagar, Manikonda, Hyderabad – 500089, Telangana, India</li>
                </ul>
              </section>

              <p className="text-xs text-slate-500 pt-2 border-t border-slate-200">
                Google Cloud&trade;, Google Drive&trade;, Google Workspace&trade;, Google Chrome&trade;, Firebase&trade;, Google Play&trade;, and Android&trade; are trademarks of Google LLC. VIKSHIT BHARAT TECHNOLOGIES and 123PDFWORLD are independent and are not affiliated with or endorsed by Google LLC.
              </p>
            </div>
          ) : isPrivacy ? (
            <div className="space-y-6 text-sm text-slate-700 leading-relaxed">
              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">1. Introduction &amp; Scope</h2>
                <p>
                  <strong>123PDFWORLD</strong> (<a href="https://123pdfworld.com/" className="text-[#2563EB] underline underline-offset-2">https://123pdfworld.com</a>) is a privacy-first PDF editor, document scanner, organizer, OCR engine, voice reader, and format converter. This Privacy Policy also applies to our Android mobile game <strong>JiggyBoard</strong> (<code className="font-mono text-xs bg-slate-100 rounded px-1">com.aistudio.jiggyboard.svsiwn</code>) published on Google Play. Most PDF tools and game features run entirely on your device without an account or server uploads. This Privacy Policy details what information and Google user data our apps collect or access, how third-party ads (Google AdSense and Google AdMob) operate, how data is protected and retained, and how you can delete it or opt out anytime.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">2. Information We Collect &amp; Access</h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>Local Documents &amp; Images (Not Uploaded to Our Servers):</strong> PDFs, scanned photos, annotations, and signatures opened or created in 123PDFWORLD are processed locally in your browser or offline reader and cached locally in <code className="font-mono text-xs bg-slate-100 rounded px-1.5 py-0.5">IndexedDB</code>.
                  </li>
                  <li>
                    <strong>Optional Google Account Profile Data:</strong> Only when you voluntarily sign in with Google, we receive your full name, primary email address, profile photo URL, and Google Account UID.
                  </li>
                  <li>
                    <strong>Optional Google Drive Files:</strong> Only when you connect Google Drive, 123PDFWORLD accesses PDFs and <code className="font-mono text-xs bg-slate-100 rounded px-1.5 py-0.5">docflow-workspace.json</code> strictly inside your personal <code className="font-mono text-xs bg-slate-100 rounded px-1.5 py-0.5">My Drive / DocFlow</code> folder.
                  </li>
                  <li>
                    <strong>Public PDF URL Imports:</strong> Importing a public PDF URL sends the URL to <code className="font-mono text-xs bg-slate-100 rounded px-1.5 py-0.5">/api/proxy-pdf</code> solely to stream the file back to your browser in transient memory with zero permanent storage.
                  </li>
                  <li>
                    <strong>Preferences &amp; Infrastructure Logs:</strong> Non-sensitive UI preferences (device label, OCR/voice settings, optional &ldquo;Keep me logged in&rdquo; toggle) are stored locally in <code className="font-mono text-xs bg-slate-100 rounded px-1.5 py-0.5">localStorage</code>. Standard Google Cloud / Firebase Hosting HTTP logs are recorded automatically for uptime and security.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">3. Google User Data &amp; OAuth Permissions (Scopes)</h2>
                <p>
                  When you choose to connect Google Drive, 123PDFWORLD requests only the minimum least-privilege OAuth 2.0 scopes required:
                </p>
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs sm:text-sm border-collapse">
                    <thead className="bg-slate-50 text-slate-900">
                      <tr>
                        <th className="p-3 border-b border-slate-200 font-semibold">OAuth Scope</th>
                        <th className="p-3 border-b border-slate-200 font-semibold">Data Accessed</th>
                        <th className="p-3 border-b border-slate-200 font-semibold">Purpose</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      <tr>
                        <td className="p-3 font-mono text-xs">openid</td>
                        <td className="p-3">Google Account UID</td>
                        <td className="p-3">Authenticates your sign-in session securely.</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono text-xs break-all">https://www.googleapis.com/auth/userinfo.email</td>
                        <td className="p-3">Primary Google email address</td>
                        <td className="p-3">Shows which account is connected and optionally acts as a local non-secret login hint if &ldquo;Keep me logged in&rdquo; is enabled.</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono text-xs break-all">https://www.googleapis.com/auth/userinfo.profile</td>
                        <td className="p-3">Display name &amp; avatar URL</td>
                        <td className="p-3">Displays your name and profile photo in the workspace header.</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono text-xs break-all">https://www.googleapis.com/auth/drive.file</td>
                        <td className="p-3">Per-file access only to files/folders created or opened by 123PDFWORLD (<code className="font-mono text-xs bg-slate-100 rounded px-1">My Drive / DocFlow</code>)</td>
                        <td className="p-3">Saves and syncs your PDFs and workspace index across devices, and runs optional user-initiated Google Docs OCR (deleting the temporary Doc immediately afterward).</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p>
                  <strong>Strict Scope Boundary:</strong> 123PDFWORLD cannot list, read, modify, or delete any other files in your Google Drive, and never accesses Gmail, Calendar, Contacts, or Photos.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">4. Google API Services User Data Policy &mdash; Limited Use Disclosure</h2>
                <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 text-slate-800">
                  <strong>Affirmative Compliance Statement:</strong> 123PDFWORLD&rsquo;s use and transfer to any other app of information received from Google APIs will adhere to the{' '}
                  <a
                    href="https://developers.google.com/terms/api-services-user-data-policy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#2563EB] underline underline-offset-2 font-medium"
                  >
                    Google API Services User Data Policy
                  </a>
                  , including the Limited Use requirements.
                </div>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>Google user data is used exclusively to provide user-facing PDF sync, authentication, and optional OCR features.</li>
                  <li>We <strong>never</strong> use Google user data or PDF contents to serve, target, or personalize advertisements.</li>
                  <li>We <strong>never</strong> use Google Workspace / Drive API data or user PDFs to develop, improve, or train generalized AI/ML models.</li>
                  <li>We <strong>never</strong> sell, rent, or transfer Google user data to third parties, and our team does not read your Google Drive files.</li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">5. How We Use Your Data</h2>
                <p>
                  We use data strictly to deliver local PDF editing, scanning, signing, OCR, voice reading, and format conversion (Word, Excel, PowerPoint, and PNG/JPG/WebP/SVG images), synchronize your selected PDFs with your own Google Drive when signed in, honor your &ldquo;Keep me logged in&rdquo; preference, and maintain HTTPS security and reliability.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">6. Data Sharing, Transfer &amp; Disclosure</h2>
                <p>
                  We do not sell or share personal data or Google user data with marketers, advertisers, or data brokers. When you connect Google Drive, your browser communicates directly with Google&rsquo;s official APIs over HTTPS/TLS&mdash;never through a 123PDFWORLD server database. Google AdSense operates solely on standard web cookies on the main workspace and has zero access to your local PDFs, OAuth tokens, or Google Drive files.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">7. Data Storage, Protection &amp; Security Mechanisms</h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li><strong>HTTPS / TLS Encryption:</strong> All web and Google API traffic is encrypted in transit with HSTS and strict browser security headers.</li>
                  <li><strong>Strictly In-Memory OAuth Tokens:</strong> Google Drive access tokens stay exclusively in volatile browser memory (never written to <code className="font-mono text-xs bg-slate-100 rounded px-1">localStorage</code>, <code className="font-mono text-xs bg-slate-100 rounded px-1">sessionStorage</code>, cookies, or databases) and clear on sign-out or tab close.</li>
                  <li><strong>Zero Server-Side PDF Database:</strong> We do not store your PDFs, signatures, X.509 private keys, or Google Drive credentials on our servers.</li>
                  <li><strong>Explicit Drive Confirmations &amp; Local Bridges:</strong> We always ask for confirmation before overwriting or deleting Drive files. Optional USB DSC token and hardware scanner bridges communicate strictly on <code className="font-mono text-xs bg-slate-100 rounded px-1">127.0.0.1</code>.</li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">8. Data Retention &amp; Deletion Policy</h2>
                <p>
                  Google OAuth access tokens expire after your active session (up to 60 minutes) and purge immediately on Sign Out. Google profile metadata clears on Sign Out. Synced PDFs stay in your personal Google Drive until you delete them. Local <code className="font-mono text-xs bg-slate-100 rounded px-1">IndexedDB</code> files stay on your device until you delete them or clear browser site data for <code className="font-mono text-xs bg-slate-100 rounded px-1">123pdfworld.com</code>.
                </p>
                <p>
                  You can delete individual files in-app, click <em>Sign out</em>, clear browser site data, revoke Google access anytime at{' '}
                  <a
                    href="https://myaccount.google.com/permissions"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#2563EB] underline underline-offset-2"
                  >
                    myaccount.google.com/permissions
                  </a>
                  , or email{' '}
                  <a href="mailto:ceo@123pdfworld.com" className="text-[#2563EB] underline underline-offset-2">
                    ceo@123pdfworld.com
                  </a>{' '}
                  for privacy or deletion assistance (we respond within 7 business days).
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display text-lg font-bold text-slate-900">9. Cookies, AdSense &amp; Asta Chamma / JiggyBoard (Multiplayer, Subscriptions, AdMob &amp; Data Safety)</h2>
                <p>
                  123PDFWORLD uses IndexedDB, PWA Cache Storage, and <code className="font-mono text-xs bg-slate-100 rounded px-1.5 py-0.5">localStorage</code> for offline functionality and sign-in preferences. To keep 123PDFWORLD free, Google AdSense displays advertisements when online using advertising cookies strictly isolated from Google Drive data.
                </p>
                <p>
                  <strong>Asta Chamma / JiggyBoard (<code className="font-mono text-xs bg-slate-100 rounded px-1">com.aistudio.jiggyboard.svsiwn</code>) &mdash; Offline Play, Optional Online Multiplayer &amp; Live Voice Chat:</strong> You can play offline without signing in; local preferences are stored on-device via Android Jetpack DataStore. If you choose optional Google Sign-In for Online Multiplayer, Leaderboards, or Friends, Firebase Authentication receives your Firebase UID, display name, and email address, and Cloud Firestore stores your online profile stats, friend list, match invites, active room state (including 60-second disconnect countdowns and 2&times;2 Fair Bot takeover), and in-match emoji reactions over HTTPS/TLS. Optional in-match live voice chat (<code className="font-mono text-xs bg-slate-100 rounded px-1">RECORD_AUDIO</code>) transmits short live audio ephemerally inside the active room, can be muted anytime, and is never permanently archived or used for ads. See our dedicated{' '}
                  <a href="/astachamma/privacy-policy" className="text-[#2563EB] underline underline-offset-2 font-medium">
                    Asta Chamma Privacy Policy &amp; Subscription Terms
                  </a>
                  .
                </p>
                <p>
                  <strong>Asta Chamma Premium Subscriptions &amp; Google Play Billing:</strong> Optional auto-renewing Monthly (<code className="font-mono text-xs bg-slate-100 rounded px-1">asta_chamma_premium_monthly</code>) and Yearly (<code className="font-mono text-xs bg-slate-100 rounded px-1">asta_chamma_premium_yearly</code>) subscriptions include a 7-day free trial for eligible new subscribers and unlock ad-free play, Trident Bull Rider, interactive 3D coin packs, matching 3D themed boards, and early access to upcoming Premium modes (Hard Level / Pedda Asta Chamma). All billing, trials, renewals, and refunds are processed exclusively by <strong>Google Play Billing</strong>; we never receive or store payment card, UPI, or bank details. Subscriptions auto-renew unless cancelled at least 24 hours before the trial or current period ends in <em>Google Play Store &rarr; Payments &amp; subscriptions &rarr; Subscriptions &rarr; Asta Chamma</em>.
                </p>
                <p>
                  <strong>Google AdMob (Free Tier Only) &amp; Account Deletion:</strong> Free-tier players see ads via the <strong>Google Mobile Ads (AdMob) SDK</strong> (publisher <code className="font-mono text-xs bg-slate-100 rounded px-1">pub-6143720767085940</code>, verified at{' '}
                  <a href="/app-ads.txt" className="text-[#2563EB] underline underline-offset-2">
                    123pdfworld.com/app-ads.txt
                  </a>
                  ); active Premium subscribers play ad-free. AdMob may collect Android Advertising ID (<code className="font-mono text-xs bg-slate-100 rounded px-1">AD_ID</code>), approximate IP-derived location, ad interactions, and crash/diagnostic telemetry. Request permanent online account &amp; Firestore deletion anytime via{' '}
                  <a href="/astachamma/privacy-policy#account-deletion" className="text-[#2563EB] underline underline-offset-2">
                    123pdfworld.com/astachamma/privacy-policy#account-deletion
                  </a>{' '}
                  or{' '}
                  <a href="mailto:ceo@123pdfworld.com" className="text-[#2563EB] underline underline-offset-2">
                    ceo@123pdfworld.com
                  </a>
                  .
                </p>
                <p>
                  You can reset or delete your Android Advertising ID or opt out of personalized ads on Android via <em>Settings &rarr; Google &rarr; Ads</em>, or on the web at{' '}
                  <a
                    href="https://www.google.com/settings/ads"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#2563EB] underline underline-offset-2"
                  >
                    Google Ads Settings
                  </a>{' '}
                  or{' '}
                  <a
                    href="https://www.aboutads.info/choices/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#2563EB] underline underline-offset-2"
                  >
                    aboutads.info
                  </a>
                  , and review{' '}
                  <a
                    href="https://policies.google.com/technologies/partner-sites"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#2563EB] underline underline-offset-2"
                  >
                    Google&rsquo;s Partner Sites &amp; Apps Privacy Policy
                  </a>
                  .
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">10. Your Privacy Rights, Children&rsquo;s Privacy &amp; Contact Us</h2>
                <p>
                  Depending on your jurisdiction (GDPR, CCPA/CPRA, India DPDP Act 2023), you have rights to access, export, correct, delete your data, and withdraw consent for Google Drive integration or personalized ads at any time. Neither 123PDFWORLD nor JiggyBoard is directed to children under 13 and we do not knowingly collect their personal data. For any privacy inquiry, contact <strong>123pdfworld.com</strong> at{' '}
                  <a href="mailto:ceo@123pdfworld.com" className="text-[#2563EB] underline underline-offset-2">
                    ceo@123pdfworld.com
                  </a>{' '}
                  or HIG 11 &amp; 12, Tanesha Nagar, Manikonda, Hyderabad - 500089, Telangana, India.
                </p>
              </section>
            </div>
          ) : (
            <div className="space-y-5 text-sm text-slate-700 leading-relaxed">
              <section className="space-y-1.5">
                <h2 className="font-display text-lg font-bold text-slate-900">1. User Accounts &amp; Access</h2>
                <p>
                  123PDFWORLD&rsquo;s local PDF tools and standalone offline reader can be used without signing in. If you voluntarily sign in with your Google account to sync files with your Google Drive, you are responsible for safeguarding your account credentials, connected devices, and activity performed during your session.
                </p>
              </section>

              <section className="space-y-1.5">
                <h2 className="font-display text-lg font-bold text-slate-900">2. Acceptable Use</h2>
                <p>
                  You agree to use 123PDFWORLD only for lawful personal, educational, or business purposes and to ensure you have full legal authorization to upload, import, edit, convert, or distribute any document processed through the application.
                </p>
              </section>

              <section className="space-y-1.5">
                <h2 className="font-display text-lg font-bold text-slate-900">3. Document Ownership</h2>
                <p>
                  You retain complete ownership and intellectual property rights over all PDFs, scanned images, annotations, signatures, and converted files. 123PDFWORLD claims no ownership over your documents.
                </p>
              </section>

              <section className="space-y-1.5">
                <h2 className="font-display text-lg font-bold text-slate-900">4. File Processing &amp; Google Drive Sync</h2>
                <p>
                  Document viewing, editing, camera scanning, compression, OCR, voice reading, and Office conversions run locally on your device. Automated OCR and format conversions may contain recognition or layout inaccuracies, so you should verify output files before relying on them. Optional Google Drive sync stores files in your personal Google Drive folder subject to Google&rsquo;s terms, and you remain responsible for maintaining backups of important documents.
                </p>
              </section>

              <section className="space-y-1.5">
                <h2 className="font-display text-lg font-bold text-slate-900">5. Electronic &amp; Digital Signatures</h2>
                <p>
                  123PDFWORLD provides visual signature placement tools and local X.509 / USB DSC token signing utilities for PDF documents and does not act as a certificate authority, identity verifier, or legal advisor. You are responsible for confirming whether a signed PDF satisfies legal or contractual requirements for your jurisdiction and use case.
                </p>
              </section>

              <section className="space-y-1.5">
                <h2 className="font-display text-lg font-bold text-slate-900">6. Prohibited Activities</h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>Uploading or distributing unlawful, infringing, fraudulent, or malicious content.</li>
                  <li>Abusing the URL import proxy to probe private networks or retrieve unauthorized resources.</li>
                  <li>Attempting to disrupt, overload, scrape, or bypass security controls of the service.</li>
                  <li>Using the tool to forge signatures or falsify documents.</li>
                </ul>
              </section>

              <section id="astachamma-subscriptions" className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">7. Subscriptions, 7-Day Free Trial, Auto-Renewal &amp; Cancellation</h2>
                <p>
                  <strong>123PDFWORLD PDF Suite:</strong> All core 123PDFWORLD web PDF tools and standalone offline PDF readers are available free of charge without paid subscriptions or recurring billing.
                </p>
                <p>
                  <strong>Asta Chamma / JiggyBoard Premium (Google Play Billing):</strong> Our Android game (<code className="font-mono text-xs bg-slate-100 rounded px-1">com.aistudio.jiggyboard.svsiwn</code>) offers optional auto-renewing Monthly (<code className="font-mono text-xs bg-slate-100 rounded px-1">asta_chamma_premium_monthly</code>) and Yearly (<code className="font-mono text-xs bg-slate-100 rounded px-1">asta_chamma_premium_yearly</code>) subscriptions via Google Play Billing. Active subscriptions unlock ad-free play, Trident Bull Rider, interactive 3D coin packs (Shiva Linga Warrior, Super Guardians Pack, Turbo Mecha Cars), matching 3D themed boards (Mahishmati Temple 3D, Command Deck 3D, Cyber Speedway 3D), and early access to upcoming Premium modes such as Hard Level (Pedda Asta Chamma).
                </p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li><strong>7-Day Free Trial &amp; Auto-Renewal:</strong> Eligible new subscribers receive a 7-day free trial. Unless cancelled at least 24 hours before the trial or current billing period ends, the subscription automatically converts/renews and Google Play charges your selected payment method at the price shown at checkout.</li>
                  <li><strong>Cancel Anytime in Google Play:</strong> Manage or cancel anytime via <em>Google Play Store &rarr; Profile &rarr; Payments &amp; subscriptions &rarr; Subscriptions &rarr; Asta Chamma</em> (or <a href="https://play.google.com/store/account/subscriptions?package=com.aistudio.jiggyboard.svsiwn" target="_blank" rel="noopener noreferrer" className="text-[#2563EB] underline underline-offset-2">Google Play Subscriptions</a>). Uninstalling the app does not cancel a subscription.</li>
                  <li><strong>Access, Restore Purchases, Fair Play &amp; Refunds:</strong> Access continues until the end of the paid period, after which the app reverts to the ad-supported free tier. Use <em>Restore Purchases</em> inside the app on reinstall or a new device signed into the same Google Account. Refunds are handled exclusively under Google Play&rsquo;s refund policy. Asta Chamma is strictly for entertainment and offers no real-money gambling or cash prizes. Full terms: <a href="/astachamma/privacy-policy#subscription-terms" className="text-[#2563EB] underline underline-offset-2">123pdfworld.com/astachamma/privacy-policy</a>.</li>
                </ul>
              </section>

              <section className="space-y-1.5">
                <h2 className="font-display text-lg font-bold text-slate-900">8. Disclaimers &amp; Limitation of Liability</h2>
                <p>
                  123PDFWORLD is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without express or implied warranties. To the maximum extent permitted by law, <strong>123pdfworld.com</strong> is not liable for indirect, incidental, consequential, or punitive damages or loss of data or documents arising from use of the service.
                </p>
              </section>

              <section className="space-y-1.5">
                <h2 className="font-display text-lg font-bold text-slate-900">9. Termination</h2>
                <p>
                  You may stop using 123PDFWORLD, clear local browser storage, and revoke Google Drive access at any time. We may restrict or terminate access to the hosted service for violations of these Terms or service abuse, or update/discontinue features where needed.
                </p>
              </section>

              <section className="space-y-1.5">
                <h2 className="font-display text-lg font-bold text-slate-900">10. Governing Law &amp; Contact</h2>
                <p>
                  These Terms are governed by the laws of India, and disputes shall be resolved in the competent courts of Hyderabad, Telangana, India. Contact <strong>123pdfworld.com</strong> at{' '}
                  <a href="mailto:ceo@123pdfworld.com" className="text-[#2563EB] underline underline-offset-2">
                    ceo@123pdfworld.com
                  </a>{' '}
                  or HIG 11 &amp; 12, Tanesha Nagar, Manikonda, Hyderabad - 500089.
                </p>
              </section>
            </div>
          )}

          <footer className="pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
            <span>123PDFWORLD &middot; VIKSHIT BHARAT TECHNOLOGIES</span>
            <div className="flex flex-wrap items-center gap-4">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(null);
                }}
                className="text-slate-700 hover:text-blue-600 font-medium"
              >
                Home
              </a>
              <a
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('about');
                }}
                className="text-slate-700 hover:text-blue-600 font-medium"
              >
                About Us
              </a>
              <a
                href="/support"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('support');
                }}
                className="text-slate-700 hover:text-blue-600 font-medium"
              >
                Support
              </a>
              <a
                href="/privacy"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('privacy-policy');
                }}
                className="text-slate-700 hover:text-blue-600 font-medium"
              >
                Privacy Policy
              </a>
              <a
                href="/terms"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('terms-and-conditions');
                }}
                className="text-slate-700 hover:text-blue-600 font-medium"
              >
                Terms &amp; Conditions
              </a>
            </div>
          </footer>
        </article>
      </main>
    </div>
  );
};
