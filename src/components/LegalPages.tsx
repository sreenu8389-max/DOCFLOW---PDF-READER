import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { DocFlowLogo } from './DocFlowLogo';

export type LegalPageKind = 'privacy-policy' | 'terms-and-conditions';

interface LegalPageProps {
  page: LegalPageKind;
  onNavigate: (target: LegalPageKind | null) => void;
}

export const LegalPage: React.FC<LegalPageProps> = ({ page, onNavigate }) => {
  const isPrivacy = page === 'privacy-policy';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate(null);
            }}
            className="inline-flex items-center"
          >
            <DocFlowLogo size="md" />
          </a>

          <nav className="flex flex-wrap items-center gap-2" aria-label="Legal navigation">
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('privacy-policy');
              }}
              aria-current={isPrivacy ? 'page' : undefined}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                isPrivacy
                  ? 'border-blue-200 text-blue-700 bg-blue-50'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100'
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
              aria-current={!isPrivacy ? 'page' : undefined}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                !isPrivacy
                  ? 'border-blue-200 text-blue-700 bg-blue-50'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              Terms &amp; Conditions
            </a>
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate(null);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to 123PDFWORLD
            </a>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-12">
        <article className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 sm:p-12 space-y-6">
          <div className="border-b border-slate-200 pb-5 space-y-2">
            <div className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-blue-600">
              Legal Documentation
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
            </h1>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-slate-500">
              <span>
                <strong className="text-slate-900">Effective Date:</strong> December 5, 2026
              </span>
              <span>
                <strong className="text-slate-900">Last Updated:</strong> December 8, 2026
              </span>
            </div>
          </div>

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
              123pdfworld.com
            </a>
            ), operated by <strong>123pdfworld.com</strong>, Address: HIG 11 &amp; 12, Tanesha Nagar, Manikonda, Hyderabad - 500089. Contact:{' '}
            <a
              href="mailto:ceo@123pdfworld.com"
              className="text-[#2563EB] underline underline-offset-2"
            >
              ceo@123pdfworld.com
            </a>
            .
          </div>

          {isPrivacy ? (
            <div className="space-y-5 text-sm text-slate-700 leading-relaxed">
              <section className="space-y-1.5">
                <h2 className="font-display text-lg font-bold text-slate-900">1. Scope &amp; Overview</h2>
                <p>
                  123PDFWORLD (123pdfworld.com) is a browser-based and standalone offline PDF workspace for viewing, uploading, scanning, editing, signing, organizing, running offline OCR, voice reading, and converting PDF files. This Privacy Policy explains how your information and documents are handled across these features.
                </p>
              </section>

              <section className="space-y-1.5">
                <h2 className="font-display text-lg font-bold text-slate-900">2. PDF Uploads &amp; URL Imports</h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>Local Uploads:</strong> Uploaded PDFs and images are processed inside your browser or standalone 123PDFWORLD Reader app and cached locally in IndexedDB for offline access.
                  </li>
                  <li>
                    <strong>Public URL Imports:</strong> Importing a public PDF link sends the URL to 123PDFWORLD&rsquo;s <code className="font-mono text-xs bg-slate-100 rounded px-1.5 py-0.5">/api/proxy-pdf</code> endpoint solely to retrieve the file and stream it to your browser. Imported files are not stored permanently on 123PDFWORLD&rsquo;s servers; standard infrastructure HTTP access logs may record request metadata temporarily for operational security and reliability.
                  </li>
                </ul>
              </section>

              <section className="space-y-1.5">
                <h2 className="font-display text-lg font-bold text-slate-900">3. Photo &amp; Document Scanning</h2>
                <p>
                  Images captured via your device or laptop camera (with your browser permission) or selected from your device are cropped, filtered, and assembled into PDFs locally on your device.
                </p>
              </section>

              <section className="space-y-1.5">
                <h2 className="font-display text-lg font-bold text-slate-900">4. PDF Editing &amp; Electronic Signatures</h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>Editing &amp; Annotations:</strong> Text edits, highlights, drawings, shapes, whiteouts, stamps, merging, splitting, and compression happen locally on your device.
                  </li>
                  <li>
                    <strong>Electronic &amp; Digital Signatures:</strong> Drawn or uploaded signature images, X.509 certificates, and USB DSC token signatures are applied locally onto your selected PDF pages. 123PDFWORLD does not maintain a centralized signature or private key database on its servers.
                  </li>
                </ul>
              </section>

              <section className="space-y-1.5">
                <h2 className="font-display text-lg font-bold text-slate-900">5. File Conversion &amp; Offline OCR</h2>
                <p>
                  PDF-to-Word (<code className="font-mono text-xs bg-slate-100 rounded px-1.5 py-0.5">.docx</code>), PDF-to-Excel (<code className="font-mono text-xs bg-slate-100 rounded px-1.5 py-0.5">.xlsx</code>), PDF-to-PowerPoint (<code className="font-mono text-xs bg-slate-100 rounded px-1.5 py-0.5">.pptx</code>), OCR text extraction, voice reading, and document summaries execute locally on your device using open-source libraries.
                </p>
              </section>

              <section className="space-y-1.5">
                <h2 className="font-display text-lg font-bold text-slate-900">6. Storage Practices</h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>Local Device Cache:</strong> Without signing in, your PDFs, folders, OCR text, summaries, and draft annotations remain solely in your browser&rsquo;s local IndexedDB storage.
                  </li>
                  <li>
                    <strong>Optional Google Drive Storage:</strong> If you choose to sign in with Google, 123PDFWORLD accesses your basic Google profile (name, email, avatar) and requests the limited <code className="font-mono text-xs bg-slate-100 rounded px-1.5 py-0.5">https://www.googleapis.com/auth/drive.file</code> scope to store PDFs and workspace metadata exclusively inside your own Google Drive folder.
                  </li>
                  <li>
                    <strong>In-Memory Tokens &amp; Confirmations:</strong> OAuth access tokens are stored strictly in browser memory (never in <code className="font-mono text-xs bg-slate-100 rounded px-1.5 py-0.5">localStorage</code> or <code className="font-mono text-xs bg-slate-100 rounded px-1.5 py-0.5">sessionStorage</code>) and cleared on sign-out. 123PDFWORLD prompts for explicit confirmation before overwriting or deleting existing Google Drive files.
                  </li>
                </ul>
              </section>

              <section className="space-y-1.5">
                <h2 className="font-display text-lg font-bold text-slate-900">7. Data Retention</h2>
                <p>
                  Local IndexedDB files stay on your device until you delete them or clear browser site data. Google Drive files remain in your personal Google Drive until you delete them. Standard hosting access logs on Google Cloud / Firebase Hosting are retained only per standard cloud infrastructure policies for reliability and security.
                </p>
              </section>

              <section className="space-y-1.5">
                <h2 className="font-display text-lg font-bold text-slate-900">8. Data Deletion &amp; Revoking Access</h2>
                <p>
                  You can delete documents from your device and (after confirmation) from your Google Drive folder inside the app, clear your browser&rsquo;s site data for <code className="font-mono text-xs bg-slate-100 rounded px-1.5 py-0.5">123pdfworld.com</code>, or revoke Google access anytime at{' '}
                  <a
                    href="https://myaccount.google.com/permissions"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#2563EB] underline underline-offset-2"
                  >
                    myaccount.google.com/permissions
                  </a>
                  .
                </p>
              </section>

              <section className="space-y-1.5">
                <h2 className="font-display text-lg font-bold text-slate-900">9. Cookies, Advertising &amp; Local Storage</h2>
                <p>
                  123PDFWORLD uses IndexedDB, PWA Cache Storage, and a local device identifier in <code className="font-mono text-xs bg-slate-100 rounded px-1.5 py-0.5">localStorage</code> for offline functionality. Firebase Authentication may use browser storage or cookies required for sign-in state.
                </p>
                <p>
                  <strong>Google AdSense Advertising Cookies:</strong> To keep 123PDFWORLD free, we display advertisements served by Google AdSense. Third-party vendors, including Google, use cookies to serve ads based on your prior visits to this website or other websites. You may opt out of personalized advertising anytime at{' '}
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
                  .
                </p>
              </section>

              <section className="space-y-1.5">
                <h2 className="font-display text-lg font-bold text-slate-900">10. Analytics</h2>
                <p>
                  Basic aggregate infrastructure metrics and HTTP access logs may be recorded by our hosting provider to maintain uptime and prevent abuse, and Google AdSense may measure ad impressions and clicks under Google&rsquo;s privacy policies.
                </p>
              </section>

              <section className="space-y-1.5">
                <h2 className="font-display text-lg font-bold text-slate-900">11. Third Parties</h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>Google Sign-In &amp; Google Drive API:</strong> Used only when you voluntarily connect Google Drive. Use of information received from Google APIs adheres to the{' '}
                    <a
                      href="https://developers.google.com/terms/api-services-user-data-policy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#2563EB] underline underline-offset-2"
                    >
                      Google API Services User Data Policy
                    </a>
                    , including the Limited Use requirements. We never sell Google Drive user data, never use Google Drive data or your PDF contents for advertising, and never use it to train AI/ML models.
                  </li>
                  <li>
                    <strong>Google AdSense:</strong> Used to display advertisements when online. Learn more at{' '}
                    <a
                      href="https://policies.google.com/technologies/partner-sites"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#2563EB] underline underline-offset-2"
                    >
                      How Google uses data on partner sites
                    </a>
                    .
                  </li>
                  <li>
                    <strong>Google Fonts &amp; Hosting:</strong> Typography stylesheets are loaded from Google Fonts and the application is served over HTTPS via Google Cloud / Firebase Hosting infrastructure.
                  </li>
                </ul>
              </section>

              <section className="space-y-1.5">
                <h2 className="font-display text-lg font-bold text-slate-900">12. User Privacy Rights</h2>
                <p>
                  Depending on your jurisdiction, you may have rights to access, correct, export, or delete personal information, or withdraw consent for optional integrations. Because files are stored locally on your device and in your personal Google Drive, you control them directly. For privacy requests, contact <strong>123pdfworld.com</strong> at{' '}
                  <a href="mailto:ceo@123pdfworld.com" className="text-[#2563EB] underline underline-offset-2">
                    ceo@123pdfworld.com
                  </a>{' '}
                  or HIG 11 &amp; 12, Tanesha Nagar, Manikonda, Hyderabad - 500089.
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

              <section className="space-y-1.5">
                <h2 className="font-display text-lg font-bold text-slate-900">7. Subscriptions &amp; Pricing</h2>
                <p>
                  123PDFWORLD is currently available free of charge without paid subscriptions or recurring billing. If optional paid features are introduced in the future, applicable terms will be disclosed clearly prior to purchase.
                </p>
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
            <span>123PDFWORLD &middot; 123pdfworld.com</span>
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
