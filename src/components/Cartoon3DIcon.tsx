import React, { useState } from 'react';
import iconViewerImg from '../assets/images/icon_3d_viewer_editor_1798047757484.jpg';
import iconScannerImg from '../assets/images/icon_3d_camera_scanner_1798047759017.jpg';
import iconOrganizerImg from '../assets/images/icon_3d_organize_compress_1798047757601.jpg';
import iconOcrImg from '../assets/images/icon_3d_ocr_convert_1798047760446.jpg';
import iconToolsImg from '../assets/images/icon_3d_tools_suite_1798047763389.jpg';

export type Cartoon3DIconName =
  | 'home'
  | 'library'
  | 'viewer'
  | 'scanner'
  | 'organizer'
  | 'ocr'
  | 'tools'
  | 'demo'
  | 'donate'
  | 'reader'
  | 'apps'
  | 'sync'
  | 'traffic'
  | 'signout'
  | 'bell'
  | 'bell-off'
  | 'globe'
  | 'sun'
  | 'moon'
  | 'monitor'
  | 'upload'
  | 'blank'
  | 'url'
  | 'drive'
  | 'audio'
  | 'edit'
  | 'word'
  | 'excel'
  | 'ppt'
  | 'image'
  | 'merge'
  | 'split'
  | 'compress'
  | 'rotate'
  | 'panel-open'
  | 'panel-close';

interface Cartoon3DIconProps {
  name: Cartoon3DIconName;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  animate?: boolean;
  className?: string;
  alt?: string;
}

const IMAGE_ICON_MAP: Partial<Record<Cartoon3DIconName, { src: string; alt: string; ring: string }>> = {
  viewer: {
    src: iconViewerImg,
    alt: 'PDF Viewer, Editor and Read Aloud',
    ring: 'ring-emerald-200/90 dark:ring-emerald-400/40',
  },
  scanner: {
    src: iconScannerImg,
    alt: 'Smart Camera and Hardware Scanner',
    ring: 'ring-cyan-200/90 dark:ring-cyan-400/40',
  },
  organizer: {
    src: iconOrganizerImg,
    alt: 'Organize, Merge, Split and Compress PDF',
    ring: 'ring-purple-200/90 dark:ring-purple-400/40',
  },
  ocr: {
    src: iconOcrImg,
    alt: 'AI OCR and Word Excel PowerPoint Converter',
    ring: 'ring-amber-200/90 dark:ring-amber-400/40',
  },
  tools: {
    src: iconToolsImg,
    alt: 'All PDF Tools, Sign and Lock',
    ring: 'ring-rose-200/90 dark:ring-rose-400/40',
  },
};

const SIZE_CLASSES: Record<NonNullable<Cartoon3DIconProps['size']>, string> = {
  xs: 'w-5 h-5 rounded-md',
  sm: 'w-6 h-6 rounded-lg',
  md: 'w-8 h-8 rounded-[10px]',
  lg: 'w-11 h-11 rounded-xl',
  xl: 'w-14 h-14 sm:w-16 sm:h-16 rounded-2xl',
};

const renderCartoonSvg = (name: Cartoon3DIconName): React.ReactNode => {
  switch (name) {
    case 'home':
    case 'library':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="c3d-home-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#eff6ff" />
              <stop offset="100%" stopColor="#dbeafe" />
            </linearGradient>
            <linearGradient id="c3d-home-roof" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#60a5fa" />
              <stop offset="55%" stopColor="#2563eb" />
              <stop offset="100%" stopColor="#1d4ed8" />
            </linearGradient>
            <linearGradient id="c3d-home-wall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#e2e8f0" />
            </linearGradient>
          </defs>
          <rect x="3" y="4" width="34" height="32" rx="11" fill="url(#c3d-home-bg)" />
          <path
            d="M11.5 19.5 V30.5 C11.5 31.6 12.4 32.5 13.5 32.5 H26.5 C27.6 32.5 28.5 31.6 28.5 30.5 V19.5 L20 12.5 Z"
            fill="url(#c3d-home-wall)"
            stroke="#cbd5e1"
            strokeWidth="1"
          />
          <rect x="17.2" y="23.2" width="5.6" height="9.3" rx="2.2" fill="#f59e0b" />
          <circle cx="21.2" cy="27.8" r="0.9" fill="#fffbeb" />
          <path
            d="M7.6 19.8 L18.6 10.4 C19.4 9.7 20.6 9.7 21.4 10.4 L32.4 19.8 C33.1 20.4 32.7 21.6 31.7 21.6 H29.2 L20 13.8 L10.8 21.6 H8.3 C7.3 21.6 6.9 20.4 7.6 19.8 Z"
            fill="url(#c3d-home-roof)"
          />
          <rect x="25.5" y="10.8" width="3.2" height="5.5" rx="1" fill="#1d4ed8" />
        </svg>
      );

    case 'demo':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="c3d-demo" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#818cf8" />
              <stop offset="55%" stopColor="#6366f1" />
              <stop offset="100%" stopColor="#4338ca" />
            </linearGradient>
            <linearGradient id="c3d-demo-shine" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect x="3" y="4" width="34" height="32" rx="11" fill="url(#c3d-demo)" />
          <ellipse cx="20" cy="10" rx="12" ry="4" fill="url(#c3d-demo-shine)" />
          <path
            d="M16 13.5 C16 12.1 17.5 11.3 18.7 12.1 L28.2 18.4 C29.3 19.1 29.3 20.9 28.2 21.6 L18.7 27.9 C17.5 28.7 16 27.9 16 26.5 Z"
            fill="#ffffff"
          />
          <circle cx="31" cy="10" r="3.2" fill="#fbbf24" />
        </svg>
      );

    case 'donate':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="c3d-heart" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fda4af" />
              <stop offset="45%" stopColor="#f43f5e" />
              <stop offset="100%" stopColor="#be123c" />
            </linearGradient>
          </defs>
          <rect x="3" y="4" width="34" height="32" rx="11" fill="#fff1f2" />
          <path
            d="M20 31.5 C19.4 31.5 9.2 24.4 9.2 16.5 C9.2 12.5 12.3 9.5 16 9.5 C18.1 9.5 19.4 10.7 20 12.1 C20.6 10.7 21.9 9.5 24 9.5 C27.7 9.5 30.8 12.5 30.8 16.5 C30.8 24.4 20.6 31.5 20 31.5 Z"
            fill="url(#c3d-heart)"
          />
          <ellipse cx="14.5" cy="14.2" rx="2.4" ry="1.4" transform="rotate(-25 14.5 14.2)" fill="#ffffff" fillOpacity="0.7" />
          <circle cx="29.5" cy="10.5" r="2.2" fill="#fbbf24" />
        </svg>
      );

    case 'reader':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="c3d-book-l" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#2563eb" />
            </linearGradient>
            <linearGradient id="c3d-book-r" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#60a5fa" />
              <stop offset="100%" stopColor="#1d4ed8" />
            </linearGradient>
          </defs>
          <rect x="3" y="4" width="34" height="32" rx="11" fill="#eff6ff" />
          <path d="M8 12 C12 10 17 10.5 20 13.5 L20 29.5 C17 27 12 26.5 8 28 Z" fill="url(#c3d-book-l)" />
          <path d="M32 12 C28 10 23 10.5 20 13.5 L20 29.5 C23 27 28 26.5 32 28 Z" fill="url(#c3d-book-r)" />
          <path d="M11 15.5 H17 M11 19 H17 M11 22.5 H16" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round" opacity="0.9" />
          <path d="M23 15.5 H29 M23 19 H29 M23 22.5 H28" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round" opacity="0.9" />
          <circle cx="20" cy="10.5" r="2.6" fill="#fbbf24" />
        </svg>
      );

    case 'bell':
    case 'bell-off': {
      const active = name === 'bell';
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="c3d-bell" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={active ? '#fde047' : '#cbd5e1'} />
              <stop offset="55%" stopColor={active ? '#f59e0b' : '#94a3b8'} />
              <stop offset="100%" stopColor={active ? '#d97706' : '#64748b'} />
            </linearGradient>
          </defs>
          <rect x="3" y="4" width="34" height="32" rx="11" fill={active ? '#fefce8' : '#f1f5f9'} />
          <circle cx="20" cy="30" r="3.4" fill={active ? '#b45309' : '#475569'} />
          <path
            d="M20 8 C14.5 8 11.5 12 11.5 17.5 L11.5 22 L8.8 25.6 C8.3 26.3 8.8 27.3 9.7 27.3 L30.3 27.3 C31.2 27.3 31.7 26.3 31.2 25.6 L28.5 22 L28.5 17.5 C28.5 12 25.5 8 20 8 Z"
            fill="url(#c3d-bell)"
          />
          <ellipse cx="16.5" cy="14" rx="2.3" ry="3.8" transform="rotate(-15 16.5 14)" fill="#ffffff" fillOpacity="0.6" />
          {active ? (
            <circle cx="30" cy="11" r="4" fill="#ef4444" stroke="#ffffff" strokeWidth="1.6" />
          ) : (
            <path d="M11 11 L29 29" stroke="#ef4444" strokeWidth="2.8" strokeLinecap="round" />
          )}
        </svg>
      );
    }

    case 'globe':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <defs>
            <radialGradient id="c3d-earth" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#7dd3fc" />
              <stop offset="55%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </radialGradient>
          </defs>
          <circle cx="20" cy="20" r="15.5" fill="url(#c3d-earth)" />
          <path
            d="M11 15 C13 12 18 11 20 14 C22 17 17 19 16 22 C15 25 19 28 16 30 C12 29 9 23 11 15 Z"
            fill="#4ade80"
          />
          <path
            d="M24 11 C28 12 31 16 30 21 C29 25 25 26 24 23 C23 20 26 17 24 14 Z"
            fill="#34d399"
          />
          <ellipse cx="14.5" cy="12" rx="4.5" ry="2.2" transform="rotate(-28 14.5 12)" fill="#ffffff" fillOpacity="0.55" />
        </svg>
      );

    case 'sun':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <defs>
            <radialGradient id="c3d-sun" cx="35%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="55%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#ea580c" />
            </radialGradient>
          </defs>
          <g stroke="#f59e0b" strokeWidth="3.2" strokeLinecap="round">
            <line x1="20" y1="4.5" x2="20" y2="8.5" />
            <line x1="20" y1="31.5" x2="20" y2="35.5" />
            <line x1="4.5" y1="20" x2="8.5" y2="20" />
            <line x1="31.5" y1="20" x2="35.5" y2="20" />
            <line x1="9" y1="9" x2="11.8" y2="11.8" />
            <line x1="28.2" y1="28.2" x2="31" y2="31" />
            <line x1="31" y1="9" x2="28.2" y2="11.8" />
            <line x1="11.8" y1="28.2" x2="9" y2="31" />
          </g>
          <circle cx="20" cy="20" r="9.5" fill="url(#c3d-sun)" />
          <ellipse cx="16.8" cy="16.2" rx="3.2" ry="1.8" transform="rotate(-30 16.8 16.2)" fill="#ffffff" fillOpacity="0.7" />
        </svg>
      );

    case 'moon':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="c3d-moon" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="55%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#eab308" />
            </linearGradient>
          </defs>
          <rect x="3" y="4" width="34" height="32" rx="11" fill="#1e293b" />
          <path
            d="M26.5 24.5 C21 25.5 16 21 16.5 15.2 C16.8 12.6 18 10.5 19.7 9 C13.5 9.6 9.5 15 10.5 21.4 C11.4 27 16.8 31 22.7 30 C25.7 29.5 28.1 27.6 29.5 25.1 C28.5 24.9 27.5 24.3 26.5 24.5 Z"
            fill="url(#c3d-moon)"
          />
          <circle cx="27.5" cy="13" r="2" fill="#38bdf8" />
          <circle cx="23.5" cy="16.5" r="1.3" fill="#ffffff" />
        </svg>
      );

    case 'monitor':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="c3d-mon" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#60a5fa" />
              <stop offset="100%" stopColor="#4f46e5" />
            </linearGradient>
          </defs>
          <rect x="5" y="7" width="30" height="21" rx="5" fill="#1e293b" />
          <rect x="7.5" y="9.5" width="25" height="16" rx="3" fill="url(#c3d-mon)" />
          <rect x="16.5" y="28" width="7" height="3.5" rx="1" fill="#64748b" />
          <rect x="12" y="31" width="16" height="3" rx="1.5" fill="#475569" />
          <circle cx="14" cy="15.5" r="2.2" fill="#fde047" />
          <path d="M18 18 L24 13 L29 19" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );

    case 'apps':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="c3d-lap" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#2563eb" />
            </linearGradient>
          </defs>
          <rect x="6" y="8" width="28" height="19" rx="4.5" fill="url(#c3d-lap)" />
          <rect x="9" y="11" width="22" height="13" rx="2.5" fill="#e0f2fe" />
          <path d="M3 28.5 C3 27.4 3.9 26.5 5 26.5 H35 C36.1 26.5 37 27.4 37 28.5 C37 30.4 35.4 32 33.5 32 H6.5 C4.6 32 3 30.4 3 28.5 Z" fill="#1d4ed8" />
          <circle cx="20" cy="17.5" r="3.4" fill="#10b981" />
          <path d="M18.6 17.5 L19.6 18.6 L21.7 16.4" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );

    case 'sync':
    case 'drive':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="c3d-cloud" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>
          <rect x="3" y="4" width="34" height="32" rx="11" fill="#ecfdf5" />
          <path
            d="M13 27.5 H27.5 C30.5 27.5 32.8 25.3 32.8 22.4 C32.8 19.7 30.8 17.5 28.2 17.2 C27.4 13.1 23.8 10.2 19.5 10.2 C15.4 10.2 12 13 11.1 16.8 C8.5 17.4 6.8 19.6 6.8 22.3 C6.8 25.2 9.4 27.5 13 27.5 Z"
            fill="url(#c3d-cloud)"
          />
          <path d="M17 21 L20 18 L23 21 M20 18 V24.5" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );

    case 'traffic':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <rect x="3" y="4" width="34" height="32" rx="11" fill="#eff6ff" />
          <rect x="9" y="21" width="6" height="10" rx="2.5" fill="#38bdf8" />
          <rect x="17" y="15" width="6" height="16" rx="2.5" fill="#3b82f6" />
          <rect x="25" y="10" width="6" height="21" rx="2.5" fill="#6366f1" />
        </svg>
      );

    case 'signout':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <rect x="3" y="4" width="34" height="32" rx="11" fill="#f1f5f9" />
          <rect x="9" y="10" width="13" height="20" rx="3.5" fill="#64748b" />
          <path d="M18 20 H30 M26 15 L31 20 L26 25" stroke="#ef4444" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );

    case 'upload':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="c3d-up" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="32" height="32" rx="10" fill="rgba(255,255,255,0.2)" />
          <path d="M20 9 L29 18.5 H23.5 V26.5 H16.5 V18.5 H11 Z" fill="url(#c3d-up)" />
          <rect x="10" y="29" width="20" height="3.6" rx="1.8" fill="#ffffff" />
        </svg>
      );

    case 'blank':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <rect x="8" y="5" width="24" height="30" rx="5.5" fill="#dbeafe" stroke="#3b82f6" strokeWidth="2" />
          <path d="M20 14 V26 M14 20 H26" stroke="#2563eb" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      );

    case 'url':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <rect x="3" y="4" width="34" height="32" rx="11" fill="#ecfeff" />
          <path d="M16.5 23.5 L23.5 16.5" stroke="#0891b2" strokeWidth="3.2" strokeLinecap="round" />
          <rect x="8" y="18" width="13" height="10" rx="5" transform="rotate(-45 14.5 23)" fill="none" stroke="#06b6d4" strokeWidth="3" />
          <rect x="19" y="12" width="13" height="10" rx="5" transform="rotate(-45 25.5 17)" fill="none" stroke="#2563eb" strokeWidth="3" />
        </svg>
      );

    case 'audio':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="c3d-aud" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>
          <rect x="3" y="4" width="34" height="32" rx="11" fill="url(#c3d-aud)" />
          <path d="M11 22 C11 15 15 11 20 11 C25 11 29 15 29 22" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
          <rect x="8.5" y="20" width="5.5" height="9.5" rx="2.7" fill="#fef08a" />
          <rect x="26" y="20" width="5.5" height="9.5" rx="2.7" fill="#fef08a" />
        </svg>
      );

    case 'edit':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="c3d-pen" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#ea580c" />
            </linearGradient>
          </defs>
          <rect x="3" y="4" width="34" height="32" rx="11" fill="#fff7ed" />
          <path d="M12 28 L14 20 L25 9 L31 15 L20 26 Z" fill="url(#c3d-pen)" />
          <path d="M25 9 L31 15 L28.5 17.5 L22.5 11.5 Z" fill="#fb7185" />
          <path d="M12 28 L16.2 26.8 L13.2 23.8 Z" fill="#1e293b" />
        </svg>
      );

    case 'word':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <rect x="4" y="4" width="32" height="32" rx="10" fill="#2563eb" />
          <path d="M11 13 L15 27 L20 17 L25 27 L29 13" fill="none" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'excel':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <rect x="4" y="4" width="32" height="32" rx="10" fill="#16a34a" />
          <path d="M13 13 L27 27 M27 13 L13 27" stroke="#ffffff" strokeWidth="3.4" strokeLinecap="round" />
        </svg>
      );

    case 'ppt':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <rect x="4" y="4" width="32" height="32" rx="10" fill="#ea580c" />
          <path d="M14 27 V13 H22 C25 13 27 15 27 17.5 C27 20 25 22 22 22 H14" fill="none" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'image':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <rect x="4" y="5" width="32" height="30" rx="9" fill="#8b5cf6" />
          <circle cx="14.5" cy="14.5" r="3.2" fill="#fde047" />
          <path d="M9 28 L17 19 L23 25 L27 21 L32 28 Z" fill="#c4b5fd" />
        </svg>
      );

    case 'merge':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <rect x="6" y="10" width="18" height="22" rx="4" fill="#60a5fa" />
          <rect x="16" y="7" width="18" height="22" rx="4" fill="#f43f5e" />
          <path d="M21 15 H29 M21 19 H29 M21 23 H26" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'split':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <rect x="4" y="4" width="32" height="32" rx="10" fill="#fce7f3" />
          <circle cx="14" cy="27" r="4.5" fill="none" stroke="#db2777" strokeWidth="2.8" />
          <circle cx="26" cy="27" r="4.5" fill="none" stroke="#9333ea" strokeWidth="2.8" />
          <path d="M16 23 L26 10 M24 23 L14 10" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'compress':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <rect x="4" y="4" width="32" height="32" rx="10" fill="#f3e8ff" />
          <path d="M20 7 V16 M15.5 12.5 L20 17 L24.5 12.5" stroke="#7c3aed" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M20 33 V24 M15.5 27.5 L20 23 L24.5 27.5" stroke="#ec4899" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <rect x="10" y="19" width="20" height="2.4" rx="1.2" fill="#f59e0b" />
        </svg>
      );

    case 'rotate':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <rect x="4" y="4" width="32" height="32" rx="10" fill="#ecfeff" />
          <path d="M28 16 A9 9 0 1 0 29 22" fill="none" stroke="#0891b2" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M24 16 H29.5 V10.5" fill="none" stroke="#0891b2" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'panel-open':
    case 'panel-close':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <rect x="4" y="6" width="32" height="28" rx="7" fill="#e0f2fe" stroke="#3b82f6" strokeWidth="2.4" />
          <rect x="6" y="8" width="10" height="24" rx="4.5" fill="#2563eb" />
          {name === 'panel-open' ? (
            <path d="M22 15 L28 20 L22 25" fill="none" stroke="#1d4ed8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          ) : (
            <path d="M27 15 L21 20 L27 25" fill="none" stroke="#1d4ed8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          )}
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
          <rect x="4" y="4" width="32" height="32" rx="10" fill="#3b82f6" />
          <circle cx="20" cy="20" r="8" fill="#fef08a" />
        </svg>
      );
  }
};

export const Cartoon3DIcon: React.FC<Cartoon3DIconProps> = ({
  name,
  size = 'sm',
  animate = true,
  className = '',
  alt,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const imageMeta = IMAGE_ICON_MAP[name];
  const sizeClass = SIZE_CLASSES[size];

  if (imageMeta && !imgFailed) {
    return (
      <span
        className={`cartoon-3d-badge inline-flex items-center justify-center shrink-0 overflow-hidden bg-white ring-1 shadow-[0_3px_10px_rgba(15,23,42,0.12)] ${imageMeta.ring} ${sizeClass} ${
          animate ? 'cartoon-3d-float' : ''
        } ${className}`}
      >
        <img
          src={imageMeta.src}
          alt={alt ?? imageMeta.alt}
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain p-[1px] select-none"
        />
      </span>
    );
  }

  return (
    <span
      className={`cartoon-3d-badge inline-flex items-center justify-center shrink-0 select-none drop-shadow-[0_2px_4px_rgba(15,23,42,0.18)] ${sizeClass} ${
        animate ? 'cartoon-3d-float' : ''
      } ${className}`}
    >
      {renderCartoonSvg(name)}
    </span>
  );
};
