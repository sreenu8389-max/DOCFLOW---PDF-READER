import { useEffect } from 'react';
import type { WorkspaceSection } from '../types/docflow';
import type { LegalPageKind } from '../components/LegalPages';
import { trackAnalyticsPageView } from '../lib/analytics';
import { recordSiteTrafficHit } from '../lib/siteTraffic';

const CANONICAL_ORIGIN = 'https://123pdfworld.com';

export interface RouteSeoMeta {
  path: string;
  title: string;
  description: string;
}

const SECTION_SEO: Record<WorkspaceSection, RouteSeoMeta> = {
  library: {
    path: '/',
    title: '123PDFWORLD – Free Online A-to-Z PDF Editor, Converter & Merger',
    description:
      'Manage all your PDF tasks in one place with 123PDFWORLD. Merge, split, compress, convert, edit, sign, and protect PDF files online for free—fast, secure, and no installation required.',
  },
  viewer: {
    path: '/editor',
    title: 'Free Online PDF Viewer, Editor & Signer | 123PDFWORLD',
    description:
      'Open, read, edit text in-place, highlight, whiteout, draw, add stamps, and sign PDF documents directly in your browser with offline support.',
  },
  scanner: {
    path: '/scanner',
    title: 'Live Camera & Photo-to-PDF Scanner | 123PDFWORLD',
    description:
      'Scan paper documents into multi-page A4 PDFs using your laptop webcam or phone camera with 4-corner perspective flattening and Flat Paper filters.',
  },
  organizer: {
    path: '/organize',
    title: 'Merge, Split, Rotate & Compress PDFs Free | 123PDFWORLD',
    description:
      'Combine multiple PDFs, split page ranges, drag to reorder or rotate pages, and compress large PDF files locally in your browser with zero uploads.',
  },
  tools: {
    path: '/tools',
    title: 'All-in-One PDF Tools: Watermark, Crop, PDF/A, Forms, Compare & Office to PDF | 123PDFWORLD',
    description:
      'Add page numbers, watermarks, crop, unlock, repair, archive to ISO PDF/A-2b, convert Word, Excel, PowerPoint & HTML to PDF, fill PDF forms, compare PDFs, and permanently redact — 100% offline.',
  },
  'ai-studio': {
    path: '/convert',
    title: 'Offline PDF OCR, Office & High-Res Image Converter | 123PDFWORLD',
    description:
      'Run local browser OCR on scanned PDFs and export editable Word (.docx), Excel (.xlsx), PowerPoint (.pptx), and high-resolution JPG, PNG, WebP, or SVG images free without uploading files.',
  },
  downloads: {
    path: '/downloads',
    title: 'Downloads — Offline PDF Readers & Android Mobile App | 123PDFWORLD',
    description:
      'Download the free 100% offline 123PDFWORLD PDF Reader for Windows, Linux, and Android mobile devices with built-in OCR, voice read aloud, and digital signature support.',
  },
};

const LEGAL_SEO: Record<LegalPageKind, RouteSeoMeta> = {
  'privacy-policy': {
    path: '/privacy',
    title: 'Privacy Policy | 123PDFWORLD',
    description:
      'Read how 123PDFWORLD keeps your PDF files private on your device, handles optional Google Drive™ sync, and discloses Google AdSense usage.',
  },
  'terms-and-conditions': {
    path: '/terms',
    title: 'Terms & Conditions | 123PDFWORLD',
    description:
      'Review the Terms and Conditions for using 123PDFWORLD, including offline local PDF processing, optional Google Drive™ integration, and acceptable use.',
  },
  support: {
    path: '/support',
    title: 'Support & Help Center | 123PDFWORLD',
    description:
      'Official customer support, Google Drive™ integration guide, troubleshooting FAQs, and email support for 123PDFWORLD by VIKSHIT BHARAT TECHNOLOGIES.',
  },
  about: {
    path: '/about',
    title: 'About VIKSHIT BHARAT TECHNOLOGIES | 123PDFWORLD',
    description:
      'Learn about VIKSHIT BHARAT TECHNOLOGIES, the independent software publisher behind 123PDFWORLD PDF Studio and offline PDF reader tools.',
  },
};

export function sectionToPath(section: WorkspaceSection): string {
  return SECTION_SEO[section].path;
}

export function parseSectionRoute(pathname: string): WorkspaceSection {
  const normalized = pathname.replace(/\/+$/, '').toLowerCase();
  if (normalized === '/editor' || normalized === '/viewer') return 'viewer';
  if (normalized === '/scanner' || normalized === '/scan') return 'scanner';
  if (normalized === '/organize' || normalized === '/organizer') return 'organizer';
  if (normalized === '/tools' || normalized === '/pdf-tools') return 'tools';
  if (normalized === '/convert' || normalized === '/ocr') return 'ai-studio';
  if (normalized === '/downloads' || normalized === '/download') return 'downloads';
  return 'library';
}

function upsertMeta(selector: string, attrName: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function usePageSeo(
  section: WorkspaceSection,
  legalPage: LegalPageKind | null,
  readerMode = false,
  readerDocTitle?: string | null,
) {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (readerMode && !legalPage) {
      document.title = readerDocTitle
        ? `${readerDocTitle}.pdf — 123PDFWORLD Reader`
        : '123PDFWORLD Reader';
      return;
    }
    const meta = legalPage ? LEGAL_SEO[legalPage] : SECTION_SEO[section];
    const canonicalUrl = `${CANONICAL_ORIGIN}${meta.path}`;

    document.title = meta.title;
    upsertMeta('meta[name="description"]', 'name', 'description', meta.description);
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', meta.title);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', meta.description);
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);
    upsertCanonical(canonicalUrl);
    trackAnalyticsPageView(meta.path, meta.title);
    recordSiteTrafficHit(meta.path);
  }, [section, legalPage, readerMode, readerDocTitle]);
}
