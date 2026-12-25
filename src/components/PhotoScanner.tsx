import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CameraOff,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FilePlus2,
  FileText,
  Image as ImageIcon,
  Languages,
  Layers,
  Maximize2,
  Minimize2,
  PenTool,
  Printer,
  RectangleHorizontal,
  RectangleVertical,
  RefreshCw,
  RotateCw,
  ScanSearch,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { ScanFilter } from '../types/docflow';
import {
  defaultCorners,
  detectCornersWithAi,
  perspectiveWarpToA4,
  type QuadCorners,
} from '../lib/perspectiveScan';
import { triggerDownload } from '../lib/pdfEngine';
import { ocrImageDataUrl } from '../lib/localOcrQa';
import {
  analyzeScannedPageWithAi,
  createSmartScannedPdf,
  type SmartScanBuildMode,
  type SmartScanImageRegion,
  type SmartScanPageAnalysis,
} from '../lib/smartScanPdf';
import {
  detectDocumentLanguages,
  getOcrLanguageOption,
  getVisibleOcrLanguages,
  isOcrLangBundledOffline,
  useOcrLanguage,
} from '../lib/ocrLanguages';
import { getDriveAccessToken } from '../lib/firebase';
import {
  exportGoogleScanDocToDocx,
  runGoogleAccountImageOcr,
  useAiScannerEngine,
} from '../lib/userAiScanner';
import { AiScannerToggle } from './AiScannerToggle';
import { HardwareScannerPanel } from './HardwareScannerPanel';
import type { ScannedHardwarePage } from '../lib/scannerBridge';
import {
  completeBackgroundTask,
  failBackgroundTask,
  startBackgroundTask,
  updateBackgroundTask,
} from '../lib/backgroundTasks';

interface PhotoScannerProps {
  initialFiles?: File[];
  onSaveScannedPdf: (bytes: Uint8Array, title: string) => Promise<void>;
  userEmail?: string | null;
  googleConnected?: boolean;
  isOnline?: boolean;
  onConnectGoogle?: () => void;
}

interface ScanPageItem {
  id: string;
  name: string;
  rawDataUrl: string;
  corners: QuadCorners;
  filter: ScanFilter;
  flattenedDataUrl: string;
  extractedText?: string;
  smartAnalysis?: SmartScanPageAnalysis;
  googleDocId?: string;
  googleDocUrl?: string;
}

type CaptureOrientation = 'portrait' | 'landscape';
type RotationDeg = 0 | 90 | 180 | 270;

function detectIsMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  const minDim = Math.min(window.innerWidth, window.innerHeight);
  const coarsePointer =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  return minDim < 768 || (coarsePointer && minDim < 900);
}

function detectPreferPortrait(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerHeight >= window.innerWidth;
}

function rotatePoint90CW(pt: { x: number; y: number }): { x: number; y: number } {
  return { x: 100 - pt.y, y: pt.x };
}

function rotateCorners90CW(c: QuadCorners): QuadCorners {
  return {
    topLeft: rotatePoint90CW(c.bottomLeft),
    topRight: rotatePoint90CW(c.topLeft),
    bottomRight: rotatePoint90CW(c.topRight),
    bottomLeft: rotatePoint90CW(c.bottomRight),
  };
}

export const PhotoScanner: React.FC<PhotoScannerProps> = ({
  initialFiles,
  onSaveScannedPdf,
  userEmail = null,
  googleConnected = false,
  isOnline = true,
  onConnectGoogle,
}) => {
  const [ocrLang, setOcrLang] = useOcrLanguage();
  const visibleOcrLangs = useMemo(
    () => getVisibleOcrLanguages({ isOnline, offlineReaderOnly: false }),
    [isOnline],
  );
  useEffect(() => {
    if (!isOnline && !isOcrLangBundledOffline(ocrLang)) {
      setOcrLang('eng+hin+tel+tam');
    }
  }, [isOnline, ocrLang, setOcrLang]);
  const [aiEngine, setAiEngine] = useAiScannerEngine();
  const [recognizingOcr, setRecognizingOcr] = useState(false);
  const [analyzingSmart, setAnalyzingSmart] = useState(false);
  const [buildMode, setBuildMode] = useState<SmartScanBuildMode>('smart-editable');
  const [showAiOverlay, setShowAiOverlay] = useState(true);
  const [copiedScanText, setCopiedScanText] = useState(false);
  const [pages, setPages] = useState<ScanPageItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [docTitle, setDocTitle] = useState('Scanned Document');
  const [processing, setProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [draggingCorner, setDraggingCorner] = useState<keyof QuadCorners | null>(null);
  const [reviewingPageId, setReviewingPageId] = useState<string | null>(null);
  const [reviewMode, setReviewMode] = useState<'crop' | 'preview'>('crop');
  const [hardwareScannerOpen, setHardwareScannerOpen] = useState(false);

  // Live getUserMedia camera state (vertical portrait default on portrait mobile, wide on landscape)
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [captureOrientation, setCaptureOrientation] = useState<CaptureOrientation>(() =>
    detectPreferPortrait() ? 'portrait' : 'landscape',
  );
  const [streamRotationDeg, setStreamRotationDeg] = useState<RotationDeg>(0);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [captureFlash, setCaptureFlash] = useState(false);
  const [streamResolution, setStreamResolution] = useState<string>('');
  const [isMobileScreen, setIsMobileScreen] = useState<boolean>(() => detectIsMobileViewport());
  const [isViewportPortrait, setIsViewportPortrait] = useState<boolean>(() => detectPreferPortrait());

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cropStageRef = useRef<HTMLDivElement | null>(null);
  const reviewCropStageRef = useRef<HTMLDivElement | null>(null);
  const viewfinderBoxRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const latestCornersRef = useRef<QuadCorners | null>(null);
  const lastViewportPortraitRef = useRef<boolean>(detectPreferPortrait());

  const loadImageEl = (src: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });

  // Track viewport size & physical phone rotation changes cleanly without kicking out of mobile camera mode
  useEffect(() => {
    const syncViewportAndOrientation = () => {
      setIsMobileScreen(detectIsMobileViewport());
      const nowPortrait = window.innerHeight >= window.innerWidth;
      setIsViewportPortrait(nowPortrait);
      if (nowPortrait !== lastViewportPortraitRef.current) {
        lastViewportPortraitRef.current = nowPortrait;
        setCaptureOrientation(nowPortrait ? 'portrait' : 'landscape');
        setStreamRotationDeg(0);
      }
    };
    syncViewportAndOrientation();
    window.addEventListener('resize', syncViewportAndOrientation);
    window.addEventListener('orientationchange', syncViewportAndOrientation);
    const screenOri = window.screen?.orientation;
    screenOri?.addEventListener?.('change', syncViewportAndOrientation);
    return () => {
      window.removeEventListener('resize', syncViewportAndOrientation);
      window.removeEventListener('orientationchange', syncViewportAndOrientation);
      screenOri?.removeEventListener?.('change', syncViewportAndOrientation);
    };
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setCameraStarting(false);
    setVideoReady(false);
    setStreamResolution('');
    setReviewingPageId(null);
  }, []);

  // Ensure camera tracks are always released when leaving Scanner
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  // Attach active MediaStream to the mounted <video> element reliably across mobile/desktop layout changes
  useEffect(() => {
    const videoEl = videoRef.current;
    const stream = streamRef.current;
    if (!cameraActive || !videoEl || !stream) return;

    if (videoEl.srcObject !== stream) {
      videoEl.srcObject = stream;
    }
    if (videoEl.readyState >= 1 && videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
      setVideoReady(true);
      setStreamResolution(`${videoEl.videoWidth}×${videoEl.videoHeight}`);
    }
    const playPromise = videoEl.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err) => {
        console.warn('Video autoplay deferred:', err);
      });
    }
  }, [cameraActive, isMobileScreen, selectedDeviceId, facingMode, captureOrientation]);

  const startCamera = useCallback(
    async (opts?: {
      deviceId?: string;
      preferredFacing?: 'environment' | 'user';
      orientation?: CaptureOrientation;
    }) => {
      setCameraError('');
      setCameraStarting(true);
      setVideoReady(false);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraStarting(false);
        setCameraError(
          'Live camera access requires a modern browser over HTTPS (or localhost). You can still upload photos from your device.',
        );
        return;
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      const targetDeviceId = opts?.deviceId !== undefined ? opts.deviceId : selectedDeviceId;
      const targetFacing = opts?.preferredFacing || facingMode;
      const targetOrientation = opts?.orientation || captureOrientation;
      const wantPortrait = targetOrientation === 'portrait';

      const baseSelector: MediaTrackConstraints = targetDeviceId
        ? { deviceId: { exact: targetDeviceId } }
        : { facingMode: { ideal: targetFacing } };

      const constraintCandidates: MediaStreamConstraints[] = wantPortrait
        ? [
            {
              video: {
                ...baseSelector,
                width: { ideal: 1080 },
                height: { ideal: 1920 },
                aspectRatio: { ideal: 3 / 4 },
              },
              audio: false,
            },
            {
              video: {
                ...baseSelector,
                width: { ideal: 1080 },
                height: { ideal: 1440 },
              },
              audio: false,
            },
            {
              video: baseSelector,
              audio: false,
            },
            {
              video: true,
              audio: false,
            },
          ]
        : [
            {
              video: {
                ...baseSelector,
                width: { ideal: 1920 },
                height: { ideal: 1080 },
              },
              audio: false,
            },
            {
              video: {
                ...baseSelector,
                width: { ideal: 1280 },
                height: { ideal: 720 },
              },
              audio: false,
            },
            {
              video: baseSelector,
              audio: false,
            },
            {
              video: true,
              audio: false,
            },
          ];

      let acquiredStream: MediaStream | null = null;
      let lastErr: unknown = null;

      for (const constraints of constraintCandidates) {
        try {
          acquiredStream = await navigator.mediaDevices.getUserMedia(constraints);
          break;
        } catch (err) {
          lastErr = err;
          if (
            err instanceof DOMException &&
            (err.name === 'NotAllowedError' || err.name === 'SecurityError')
          ) {
            break;
          }
        }
      }

      if (!acquiredStream) {
        setCameraStarting(false);
        setCameraActive(false);
        if (lastErr instanceof DOMException) {
          if (lastErr.name === 'NotAllowedError' || lastErr.name === 'PermissionDeniedError') {
            setCameraError(
              'Camera permission was denied. Please allow camera access in your browser address bar and try again.',
            );
          } else if (lastErr.name === 'NotFoundError' || lastErr.name === 'DevicesNotFoundError') {
            setCameraError(
              'No webcam or camera device was detected. Connect a camera or use Upload Photos.',
            );
          } else if (lastErr.name === 'NotReadableError' || lastErr.name === 'TrackStartError') {
            setCameraError(
              'Your camera appears to be in use by another application (such as Zoom, Teams, or Meet). Close it and retry.',
            );
          } else {
            setCameraError(`Unable to start camera: ${lastErr.message}`);
          }
        } else {
          setCameraError('Unable to access your camera. Please check browser camera permissions.');
        }
        return;
      }

      streamRef.current = acquiredStream;
      const activeTrack = acquiredStream.getVideoTracks()[0];
      const activeSettings = activeTrack?.getSettings?.();
      if (activeSettings?.deviceId) {
        setSelectedDeviceId(activeSettings.deviceId);
      }

      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        setVideoDevices(devices.filter((d) => d.kind === 'videoinput'));
      } catch {
        // ignore enumeration errors
      }

      setCameraActive(true);
      setCameraStarting(false);
    },
    [facingMode, selectedDeviceId, captureOrientation],
  );

  const handleSwitchCamera = async () => {
    setStreamRotationDeg(0);
    if (videoDevices.length > 1) {
      const idx = videoDevices.findIndex((d) => d.deviceId === selectedDeviceId);
      const nextDevice = videoDevices[(idx + 1) % videoDevices.length];
      setSelectedDeviceId(nextDevice.deviceId);
      await startCamera({ deviceId: nextDevice.deviceId });
    } else {
      const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
      setFacingMode(nextFacing);
      setSelectedDeviceId('');
      await startCamera({ deviceId: '', preferredFacing: nextFacing });
    }
  };

  const handleToggleOrientation = () => {
    const next: CaptureOrientation = captureOrientation === 'portrait' ? 'landscape' : 'portrait';
    setCaptureOrientation(next);
    setStreamRotationDeg(0);
    setStatusMsg(next === 'portrait' ? 'Switched to Portrait (3:4) scan' : 'Switched to Wide (4:3) scan');
    setTimeout(() => setStatusMsg(''), 1600);

    // Best-effort non-blocking hint to camera track (never tears down or stalls live mobile video)
    const activeTrack = streamRef.current?.getVideoTracks?.()[0];
    if (activeTrack && typeof activeTrack.applyConstraints === 'function') {
      const hint: MediaTrackConstraints =
        next === 'portrait'
          ? { width: { ideal: 1080 }, height: { ideal: 1920 } }
          : { width: { ideal: 1920 }, height: { ideal: 1080 } };
      void activeTrack.applyConstraints(hint).catch(() => {
        // Mobile sensors commonly lock to physical phone orientation; WYSIWYG crop handles framing cleanly
      });
    }
  };

  const handleRotateLiveFeed = () => {
    setStreamRotationDeg((prev) => ((prev + 90) % 360) as RotationDeg);
  };

  const addCapturedDataUrl = useCallback(
    async (
      rawDataUrl: string,
      label: string,
      opts?: { openCropReview?: boolean; preferredOrientation?: 'auto' | 'portrait' | 'landscape' },
    ) => {
      setProcessing(true);
      setStatusMsg('Detecting document edges...');
      try {
        const img = await loadImageEl(rawDataUrl);
        const corners = await detectCornersWithAi(rawDataUrl, img);
        const flattenedDataUrl = perspectiveWarpToA4(
          img,
          corners,
          'flat',
          opts?.preferredOrientation || 'auto',
        );
        const item: ScanPageItem = {
          id: `scan_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          name: label,
          rawDataUrl,
          corners,
          filter: 'flat',
          flattenedDataUrl,
        };
        setPages((prev) => [...prev, item]);
        setSelectedId(item.id);
        if (opts?.openCropReview) {
          setReviewMode('crop');
          setReviewingPageId(item.id);
        }
        setStatusMsg('Page captured — drag corners or apply filter');
        setTimeout(() => setStatusMsg(''), 2200);
      } finally {
        setProcessing(false);
      }
    },
    [],
  );

  /**
   * Captures the exact visible frame (respecting live rotation AND exact Portrait or Wide WYSIWYG crop)
   * so switching Portrait <-> Wide on mobile ALWAYS captures the framed orientation accurately.
   */
  const handleCaptureFrame = async () => {
    const videoEl = videoRef.current;
    if (!videoEl || videoEl.videoWidth === 0 || videoEl.videoHeight === 0 || processing) {
      return;
    }

    setCaptureFlash(true);
    setTimeout(() => setCaptureFlash(false), 180);

    const vw = videoEl.videoWidth;
    const vh = videoEl.videoHeight;

    // 1. Apply any user live rotation onto an intermediate canvas
    const swapDims = streamRotationDeg === 90 || streamRotationDeg === 270;
    const rotW = swapDims ? vh : vw;
    const rotH = swapDims ? vw : vh;

    const rotCanvas = document.createElement('canvas');
    rotCanvas.width = rotW;
    rotCanvas.height = rotH;
    const rotCtx = rotCanvas.getContext('2d');
    if (!rotCtx) return;

    rotCtx.save();
    rotCtx.translate(rotW / 2, rotH / 2);
    rotCtx.rotate((streamRotationDeg * Math.PI) / 180);
    rotCtx.drawImage(videoEl, -vw / 2, -vh / 2, vw, vh);
    rotCtx.restore();

    // 2. Match visible viewfinder aspect ratio for BOTH Portrait (3:4) AND Wide (4:3 / 16:10) modes
    let outputCanvas = rotCanvas;
    const boxRect = viewfinderBoxRef.current?.getBoundingClientRect();
    const boxAspect =
      boxRect && boxRect.width > 0 && boxRect.height > 0 ? boxRect.width / boxRect.height : null;
    const currentAspect = rotW / rotH;

    const targetAspect =
      captureOrientation === 'portrait'
        ? boxAspect
          ? Math.min(0.85, Math.max(0.55, boxAspect))
          : 3 / 4
        : boxAspect
          ? Math.min(1.85, Math.max(1.2, boxAspect))
          : 4 / 3;

    if (Math.abs(currentAspect - targetAspect) > 0.04) {
      let cropW = rotW;
      let cropH = rotH;
      if (currentAspect > targetAspect) {
        // Sensor is wider than viewfinder -> center-crop horizontally
        cropW = Math.max(1, Math.round(rotH * targetAspect));
      } else {
        // Sensor is taller than viewfinder (e.g. Wide mode on upright phone) -> center-crop vertically
        cropH = Math.max(1, Math.round(rotW / targetAspect));
      }
      const cropX = Math.max(0, Math.round((rotW - cropW) / 2));
      const cropY = Math.max(0, Math.round((rotH - cropH) / 2));
      const cropCanvas = document.createElement('canvas');
      cropCanvas.width = cropW;
      cropCanvas.height = cropH;
      const cropCtx = cropCanvas.getContext('2d');
      if (cropCtx) {
        cropCtx.drawImage(rotCanvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
        outputCanvas = cropCanvas;
      }
    }

    const dataUrl = outputCanvas.toDataURL('image/jpeg', 0.94);
    await addCapturedDataUrl(dataUrl, `Scan ${pages.length + 1}`, {
      openCropReview: true,
      preferredOrientation: captureOrientation,
    });
  };

  const processIncomingFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) return;
    setProcessing(true);
    setStatusMsg('Detecting document edges...');

    try {
      const newItems: ScanPageItem[] = [];
      for (const f of files) {
        const rawDataUrl = await new Promise<string>((resolve) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result || ''));
          r.readAsDataURL(f);
        });
        const img = await loadImageEl(rawDataUrl);
        const corners = await detectCornersWithAi(rawDataUrl, img);
        const flattenedDataUrl = perspectiveWarpToA4(img, corners, 'flat');
        newItems.push({
          id: `scan_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          name: f.name,
          rawDataUrl,
          corners,
          filter: 'flat',
          flattenedDataUrl,
        });
      }

      setPages((prev) => {
        const merged = [...prev, ...newItems];
        if (!selectedId && merged.length > 0) {
          setSelectedId(merged[0].id);
        } else if (newItems.length > 0) {
          setSelectedId(newItems[0].id);
        }
        return merged;
      });
    } finally {
      setProcessing(false);
      setStatusMsg('');
    }
  };

  const handleHardwarePagesScanned = useCallback(
    async (
      scannedPages: ScannedHardwarePage[],
      meta: { scannerName: string; autoDetectCorners: boolean },
    ) => {
      if (!scannedPages.length) return;
      setProcessing(true);
      setStatusMsg(
        `Importing ${scannedPages.length} ${scannedPages.length === 1 ? 'page' : 'pages'} from ${meta.scannerName}...`,
      );
      try {
        const fullFrameCorners: QuadCorners = {
          topLeft: { x: 0, y: 0 },
          topRight: { x: 100, y: 0 },
          bottomRight: { x: 100, y: 100 },
          bottomLeft: { x: 0, y: 100 },
        };
        const newItems: ScanPageItem[] = [];
        for (let i = 0; i < scannedPages.length; i++) {
          const sp = scannedPages[i];
          const rawDataUrl = sp.imageDataUrl;
          let corners = fullFrameCorners;
          let filter: ScanFilter = 'original';
          let flattenedDataUrl = rawDataUrl;

          if (meta.autoDetectCorners) {
            const img = await loadImageEl(rawDataUrl);
            corners = await detectCornersWithAi(rawDataUrl, img);
            filter = 'flat';
            flattenedDataUrl = perspectiveWarpToA4(img, corners, 'flat', 'auto');
          }

          newItems.push({
            id: `hwscan_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 7)}`,
            name: `${meta.scannerName} · Page ${sp.pageNumber || i + 1}`,
            rawDataUrl,
            corners,
            filter,
            flattenedDataUrl,
          });
        }

        setPages((prev) => {
          const merged = [...prev, ...newItems];
          if (newItems.length > 0) {
            setSelectedId(newItems[newItems.length - 1].id);
          }
          return merged;
        });
        setHardwareScannerOpen(false);
        setStatusMsg(
          `Imported ${newItems.length} ${newItems.length === 1 ? 'page' : 'pages'} from ${meta.scannerName}`,
        );
        setTimeout(() => setStatusMsg(''), 3000);
      } finally {
        setProcessing(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (initialFiles && initialFiles.length > 0) {
      processIncomingFiles(initialFiles);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFiles]);

  const activePage = pages.find((p) => p.id === selectedId) || pages[0] || null;
  const reviewingPage = reviewingPageId ? pages.find((p) => p.id === reviewingPageId) || null : null;

  const rewarpPage = async (pageId: string, corners: QuadCorners, filter: ScanFilter) => {
    const target = pages.find((p) => p.id === pageId);
    if (!target) return;
    const img = await loadImageEl(target.rawDataUrl);
    const flattenedDataUrl = perspectiveWarpToA4(img, corners, filter, 'auto');
    setPages((prev) =>
      prev.map((p) =>
        p.id === pageId
          ? { ...p, corners, filter, flattenedDataUrl, smartAnalysis: undefined }
          : p,
      ),
    );
  };

  const handleRotatePage90 = async (page: ScanPageItem) => {
    setProcessing(true);
    try {
      const img = await loadImageEl(page.rawDataUrl);
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalHeight;
      canvas.height = img.naturalWidth;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
      const rotatedUrl = canvas.toDataURL('image/jpeg', 0.94);

      const rotatedImg = await loadImageEl(rotatedUrl);
      const nextCorners = rotateCorners90CW(page.corners);
      const flattenedDataUrl = perspectiveWarpToA4(rotatedImg, nextCorners, page.filter, 'auto');

      setPages((prev) =>
        prev.map((p) =>
          p.id === page.id
            ? {
                ...p,
                rawDataUrl: rotatedUrl,
                corners: nextCorners,
                flattenedDataUrl,
                smartAnalysis: undefined,
              }
            : p,
        ),
      );
    } finally {
      setProcessing(false);
    }
  };

  const updateDraggedCornerForPage = (
    page: ScanPageItem,
    stageEl: HTMLDivElement | null,
    e: React.PointerEvent<HTMLDivElement>,
  ) => {
    if (!draggingCorner || !stageEl) return;
    e.preventDefault();
    const rect = stageEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    const baseCorners = latestCornersRef.current || page.corners;
    const nextCorners: QuadCorners = {
      ...baseCorners,
      [draggingCorner]: { x, y },
    };
    latestCornersRef.current = nextCorners;
    setPages((prev) =>
      prev.map((p) => (p.id === page.id ? { ...p, corners: nextCorners } : p)),
    );
  };

  const commitDraggedCornerForPage = async (page: ScanPageItem) => {
    if (!draggingCorner) return;
    const finalCorners = latestCornersRef.current || page.corners;
    latestCornersRef.current = null;
    setDraggingCorner(null);
    await rewarpPage(page.id, finalCorners, page.filter);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activePage) return;
    updateDraggedCornerForPage(activePage, cropStageRef.current, e);
  };

  const handleStagePointerUp = async () => {
    if (!activePage) return;
    await commitDraggedCornerForPage(activePage);
  };

  const handleExtractScanText = async () => {
    if (!activePage) return;
    const token = getDriveAccessToken();
    const useGoogleAi = aiEngine === 'google-account' && isOnline;

    if (useGoogleAi && !token) {
      setStatusMsg('Sign in with Google above to run My Google AI under your account, or switch to Offline.');
      return;
    }

    setRecognizingOcr(true);
    const initialMsg = useGoogleAi
      ? `Running fast AI scan with your Google account (${userEmail || 'Google'})...`
      : isOnline
        ? `Running online AI OCR (${getOcrLanguageOption(ocrLang).shortLabel})...`
        : `Identifying script & extracting text offline (${getOcrLanguageOption(ocrLang).shortLabel})...`;
    setStatusMsg(initialMsg);
    const taskId = startBackgroundTask({
      title: `Scan OCR: ${docTitle || 'Scan'} (${activePage.name})`,
      detail: initialMsg,
      section: 'scanner',
    });
    try {
      const imgUrl = activePage.flattenedDataUrl || activePage.rawDataUrl;
      if (useGoogleAi && token) {
        try {
          const res = await runGoogleAccountImageOcr(
            token,
            imgUrl,
            ocrLang,
            `${docTitle || 'Scan'} - ${activePage.name}`,
          );
          setPages((prev) =>
            prev.map((p) =>
              p.id === activePage.id
                ? {
                    ...p,
                    extractedText: res.text,
                    googleDocId: res.googleDocId,
                    googleDocUrl: res.googleDocUrl,
                  }
                : p,
            ),
          );
          const langs = detectDocumentLanguages(res.text);
          const langSummary = langs.length > 0 ? langs.map((l) => l.nativeLabel).join(', ') : 'Auto';
          const doneMsg = res.text
            ? `Extracted via your Google Account AI (${langSummary})`
            : 'No readable text detected in this scan';
          setStatusMsg(doneMsg);
          completeBackgroundTask(taskId, doneMsg);
          setTimeout(() => setStatusMsg(''), 3500);
        } catch (googleErr) {
          if (googleErr instanceof Error && googleErr.name === 'DriveAuthError') {
            throw googleErr;
          }
          const fallbackMsg = 'Google Drive OCR returned a temporary error; falling back to local OCR...';
          setStatusMsg(fallbackMsg);
          updateBackgroundTask(taskId, { detail: fallbackMsg });
          const fallbackText = await ocrImageDataUrl(imgUrl, ocrLang, {
            preferOnlineAi: isOnline,
            title: `${docTitle || 'Scan'} - ${activePage.name}`,
          });
          setPages((prev) =>
            prev.map((p) => (p.id === activePage.id ? { ...p, extractedText: fallbackText } : p)),
          );
          const langs = detectDocumentLanguages(fallbackText);
          const langSummary = langs.length > 0 ? langs.map((l) => l.nativeLabel).join(', ') : 'None detected';
          const doneMsg = fallbackText
            ? `Text extracted via fallback OCR (${langSummary})`
            : 'No readable text detected in this scan';
          setStatusMsg(doneMsg);
          completeBackgroundTask(taskId, doneMsg);
          setTimeout(() => setStatusMsg(''), 3500);
        }
      } else {
        const text = await ocrImageDataUrl(imgUrl, ocrLang, {
          preferOnlineAi: isOnline,
          title: `${docTitle || 'Scan'} - ${activePage.name}`,
        });
        setPages((prev) =>
          prev.map((p) => (p.id === activePage.id ? { ...p, extractedText: text } : p)),
        );
        const langs = detectDocumentLanguages(text);
        const langSummary = langs.length > 0 ? langs.map((l) => l.nativeLabel).join(', ') : 'None detected';
        const doneMsg = text
          ? `Text extracted (${langSummary})`
          : 'No readable text detected in this scan';
        setStatusMsg(doneMsg);
        completeBackgroundTask(taskId, doneMsg);
        setTimeout(() => setStatusMsg(''), 3000);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Scan OCR failed.';
      setStatusMsg(msg);
      failBackgroundTask(taskId, msg);
    } finally {
      setRecognizingOcr(false);
    }
  };

  const handleAnalyzeSmartPage = async (targetPage?: ScanPageItem) => {
    const page = targetPage || activePage;
    if (!page) return;
    setAnalyzingSmart(true);
    const startMsg = isOnline
      ? `AI analyzing text blocks, images & signatures (${getOcrLanguageOption(ocrLang).shortLabel})...`
      : `Recognizing editable text layout offline (${getOcrLanguageOption(ocrLang).shortLabel})...`;
    setStatusMsg(startMsg);
    const taskId = startBackgroundTask({
      title: `Smart AI Scan: ${docTitle || 'Scan'} (${page.name})`,
      detail: startMsg,
      section: 'scanner',
    });
    try {
      const imgUrl = page.flattenedDataUrl || page.rawDataUrl;
      const analysis = await analyzeScannedPageWithAi(imgUrl, {
        ocrLang,
        isOnline,
        title: `${docTitle || 'Scan'} - ${page.name}`,
        existingText: page.extractedText,
      });
      setPages((prev) =>
        prev.map((p) =>
          p.id === page.id
            ? {
                ...p,
                smartAnalysis: analysis,
                extractedText: analysis.fullText || p.extractedText || '',
              }
            : p,
        ),
      );
      setShowAiOverlay(true);
      const tCount = analysis.textBlocks.length;
      const iCount = analysis.imageRegions.length;
      const doneMsg =
        tCount > 0 || iCount > 0
          ? `Recognized ${tCount} text ${tCount === 1 ? 'block' : 'blocks'} & ${iCount} ${iCount === 1 ? 'image/signature' : 'images/signatures'} — ready to Edit, Read Aloud & Convert`
          : 'No structured text or embedded images detected on this scan';
      setStatusMsg(doneMsg);
      completeBackgroundTask(taskId, doneMsg);
      setTimeout(() => setStatusMsg(''), 4200);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Smart AI scan analysis failed.';
      setStatusMsg(msg);
      failBackgroundTask(taskId, msg);
    } finally {
      setAnalyzingSmart(false);
    }
  };

  const toggleImageRegionEnabled = (pageId: string, regionId: string) => {
    setPages((prev) =>
      prev.map((p) => {
        if (p.id !== pageId || !p.smartAnalysis) return p;
        return {
          ...p,
          smartAnalysis: {
            ...p.smartAnalysis,
            imageRegions: p.smartAnalysis.imageRegions.map((r) =>
              r.id === regionId ? { ...r, enabled: !r.enabled } : r,
            ),
          },
        };
      }),
    );
  };

  const adjustImageRegionPadding = (pageId: string, regionId: string, deltaPct: number) => {
    setPages((prev) =>
      prev.map((p) => {
        if (p.id !== pageId || !p.smartAnalysis) return p;
        return {
          ...p,
          smartAnalysis: {
            ...p.smartAnalysis,
            imageRegions: p.smartAnalysis.imageRegions.map((r) => {
              if (r.id !== regionId) return r;
              const nextX = Math.max(0, Math.min(96, r.xPct - deltaPct));
              const nextY = Math.max(0, Math.min(96, r.yPct - deltaPct));
              const nextW = Math.max(3, Math.min(100 - nextX, r.widthPct + deltaPct * 2));
              const nextH = Math.max(2, Math.min(100 - nextY, r.heightPct + deltaPct * 2));
              return { ...r, xPct: nextX, yPct: nextY, widthPct: nextW, heightPct: nextH };
            }),
          },
        };
      }),
    );
  };

  const handleBuildPdf = async (downloadOnly: boolean) => {
    if (pages.length === 0) return;
    setProcessing(true);
    const cleanTitle = docTitle.trim() || 'Scanned Document';
    const modeLabel =
      buildMode === 'smart-editable'
        ? 'Smart Editable PDF (AI Text + Images)'
        : buildMode === 'searchable-hybrid'
          ? 'Searchable Hybrid PDF'
          : 'Image-Only PDF';
    setStatusMsg(
      buildMode === 'image-only'
        ? 'Assembling multi-page A4 PDF...'
        : `Preparing ${modeLabel} (${pages.length} ${pages.length === 1 ? 'page' : 'pages'})...`,
    );
    const taskId = startBackgroundTask({
      title: `Build ${modeLabel}: ${cleanTitle}`,
      detail: `Processing ${pages.length} scanned ${pages.length === 1 ? 'page' : 'pages'}...`,
      section: 'scanner',
    });
    try {
      const resolvedAnalyses = new Map<string, SmartScanPageAnalysis | null>();

      if (buildMode !== 'image-only') {
        for (let i = 0; i < pages.length; i++) {
          const p = pages[i];
          if (p.smartAnalysis) {
            resolvedAnalyses.set(p.id, p.smartAnalysis);
            continue;
          }
          const stepMsg = `AI recognizing text & images (Page ${i + 1}/${pages.length})...`;
          setStatusMsg(stepMsg);
          updateBackgroundTask(taskId, { detail: stepMsg });
          try {
            const analysis = await analyzeScannedPageWithAi(p.flattenedDataUrl || p.rawDataUrl, {
              ocrLang,
              isOnline,
              title: `${cleanTitle} - Page ${i + 1}`,
              existingText: p.extractedText,
            });
            resolvedAnalyses.set(p.id, analysis);
          } catch {
            resolvedAnalyses.set(p.id, null);
          }
        }

        // Persist newly computed AI analyses onto scanner pages so user can inspect/reuse immediately
        setPages((prev) =>
          prev.map((p) => {
            const found = resolvedAnalyses.get(p.id);
            if (!found || p.smartAnalysis) return p;
            return {
              ...p,
              smartAnalysis: found,
              extractedText: p.extractedText || found.fullText || '',
            };
          }),
        );
      }

      const assembleMsg =
        buildMode === 'smart-editable'
          ? 'Building Smart Editable PDF with separated text & images...'
          : buildMode === 'searchable-hybrid'
            ? 'Embedding searchable Unicode text layer onto scan...'
            : 'Assembling multi-page A4 PDF...';
      setStatusMsg(assembleMsg);
      updateBackgroundTask(taskId, { detail: assembleMsg });

      const pdfBytes = await createSmartScannedPdf(
        pages.map((p) => ({
          imageDataUrl: p.flattenedDataUrl || p.rawDataUrl,
          analysis: resolvedAnalyses.get(p.id) ?? p.smartAnalysis ?? null,
          extractedTextOverride: p.extractedText,
        })),
        buildMode,
      );

      if (downloadOnly) {
        triggerDownload(pdfBytes, `${cleanTitle}.pdf`);
        completeBackgroundTask(
          taskId,
          `Downloaded "${cleanTitle}.pdf" (${pages.length} ${pages.length === 1 ? 'page' : 'pages'}, ${modeLabel}).`,
        );
        setStatusMsg(`Downloaded ${modeLabel}`);
        setTimeout(() => setStatusMsg(''), 2800);
      } else {
        stopCamera();
        await onSaveScannedPdf(pdfBytes, cleanTitle);
        setStatusMsg(`Saved ${modeLabel} to Library — ready to Edit, Read Aloud & Convert`);
        completeBackgroundTask(
          taskId,
          `Saved "${cleanTitle}" (${pages.length} ${pages.length === 1 ? 'page' : 'pages'}, ${modeLabel}) to Library.`,
        );
        setTimeout(() => setStatusMsg(''), 3200);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to build scanned PDF.';
      setStatusMsg(msg);
      failBackgroundTask(taskId, msg);
    } finally {
      setProcessing(false);
    }
  };

  const isRotatedQuarter = streamRotationDeg === 90 || streamRotationDeg === 270;
  const lastCapturedPage = pages[pages.length - 1] || null;

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-50 text-slate-900">
      {/* Hidden photo upload input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*"
        onChange={(e) => {
          if (e.target.files?.length) processIncomingFiles(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Scanner Header Toolbar */}
      <div className="bg-white border-b border-slate-200 px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight text-slate-900">
            Live Camera &amp; Hardware Scanner
          </h2>
          <p className="text-xs text-slate-600">
            Scan directly from connected USB, Network, or Wi-Fi scanners/MFPs, capture live camera frames, or upload photos into a multi-page PDF.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {cameraActive ? (
            <button
              type="button"
              onClick={stopCamera}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors whitespace-nowrap"
            >
              <CameraOff className="w-3.5 h-3.5" />
              Close Camera
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setHardwareScannerOpen(false);
                void startCamera();
              }}
              disabled={cameraStarting}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5" />
              {cameraStarting ? 'Starting Camera...' : 'Open Live Camera'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (cameraActive) stopCamera();
              setHardwareScannerOpen((prev) => !prev);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
              hardwareScannerOpen
                ? 'text-white bg-blue-600 hover:bg-blue-700 shadow-xs'
                : 'text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100'
            }`}
          >
            <Printer className="w-3.5 h-3.5" />
            {hardwareScannerOpen ? 'Hide Scanner Panel' : 'USB / Wi-Fi Scanner'}
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-emerald-300 hover:text-emerald-700 transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 text-emerald-600" />
            Upload Photos
          </button>
        </div>
      </div>

      {/* Camera Error Banner */}
      {cameraError && (
        <div className="mx-5 sm:mx-8 mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
            <span>{cameraError}</span>
          </div>
          <button
            type="button"
            onClick={() => setCameraError('')}
            className="font-mono text-[11px] uppercase underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Live getUserMedia Camera Viewfinder:
          Full-screen Adobe Scan vertical mode on mobile screens, inline responsive studio on desktop */}
      {cameraActive ? (
        <div
          className={
            isMobileScreen
              ? 'fixed inset-0 z-50 bg-[#0d0d0c] text-[#f2efeb] flex flex-col'
              : 'flex-1 flex flex-col min-h-0 overflow-y-auto p-5 sm:p-8 gap-4'
          }
        >
          {/* Top Viewfinder Controls */}
          <div
            className={
              isMobileScreen
                ? 'px-4 py-3 bg-black/85 border-b border-white/15 flex items-center justify-between gap-2 shrink-0'
                : 'bg-white rounded-2xl border border-slate-200 shadow-xs p-4 flex flex-col gap-4 w-full mx-auto ' +
                  (captureOrientation === 'portrait' ? 'max-w-xl' : 'max-w-4xl')
            }
          >
            {isMobileScreen ? (
              <>
                <button
                  type="button"
                  onClick={stopCamera}
                  aria-label="Close camera"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-[11px] uppercase text-white border border-white/25 rounded-lg hover:border-white"
                >
                  <X className="w-4 h-4" />
                  Close
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleOrientation}
                    title="Toggle Portrait / Landscape capture"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-[11px] uppercase border border-white/25 rounded-lg text-white hover:border-white"
                  >
                    {captureOrientation === 'portrait' ? (
                      <RectangleVertical className="w-3.5 h-3.5" />
                    ) : (
                      <RectangleHorizontal className="w-3.5 h-3.5" />
                    )}
                    {captureOrientation === 'portrait' ? 'Portrait' : 'Wide'}
                  </button>
                  <button
                    type="button"
                    onClick={handleRotateLiveFeed}
                    title="Rotate viewfinder 90°"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 font-mono text-[11px] uppercase border border-white/25 rounded-lg text-white hover:border-white"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    90°
                  </button>
                  <button
                    type="button"
                    onClick={handleSwitchCamera}
                    title="Switch camera"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 font-mono text-[11px] uppercase border border-white/25 rounded-lg text-white hover:border-white"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Flip
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold uppercase tracking-wide text-slate-900">
                      Live Camera Viewfinder
                    </span>
                    {streamResolution && (
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {streamResolution}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleToggleOrientation}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 text-slate-700 hover:border-emerald-300 hover:text-emerald-700 transition-colors"
                    >
                      {captureOrientation === 'portrait' ? (
                        <RectangleVertical className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <RectangleHorizontal className="w-3.5 h-3.5 text-emerald-600" />
                      )}
                      {captureOrientation === 'portrait' ? 'Portrait (A4)' : 'Landscape'}
                    </button>
                    <button
                      type="button"
                      onClick={handleRotateLiveFeed}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 text-slate-700 hover:border-blue-300 hover:text-blue-700 transition-colors"
                    >
                      <RotateCw className="w-3.5 h-3.5 text-blue-600" />
                      Rotate 90°
                    </button>
                    {videoDevices.length > 1 && (
                      <select
                        value={selectedDeviceId}
                        onChange={(e) => {
                          const nextId = e.target.value;
                          setSelectedDeviceId(nextId);
                          void startCamera({ deviceId: nextId });
                        }}
                        aria-label="Select camera device"
                        className="text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-slate-700 max-w-[180px] truncate"
                      >
                        {videoDevices.map((dev, i) => (
                          <option key={dev.deviceId} value={dev.deviceId}>
                            {dev.label || `Camera ${i + 1}`}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={handleSwitchCamera}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 text-slate-700 hover:border-blue-300 hover:text-blue-700 transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Switch
                    </button>
                  </div>
                </div>

                {/* Desktop Viewfinder Frame */}
                <div
                  ref={viewfinderBoxRef}
                  className={`relative bg-slate-900 rounded-xl w-full overflow-hidden flex items-center justify-center border border-slate-200 mx-auto ${
                    captureOrientation === 'portrait'
                      ? 'aspect-[3/4] max-h-[64vh] max-w-md'
                      : 'aspect-video max-h-[60vh]'
                  }`}
                >
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    onLoadedMetadata={(e) => {
                      const v = e.currentTarget;
                      if (v.videoWidth > 0 && v.videoHeight > 0) {
                        setVideoReady(true);
                        setStreamResolution(`${v.videoWidth}×${v.videoHeight}`);
                      }
                    }}
                    style={
                      streamRotationDeg !== 0
                        ? {
                            transform: `rotate(${streamRotationDeg}deg) ${
                              isRotatedQuarter ? 'scale(1.33)' : ''
                            }`,
                          }
                        : undefined
                    }
                    className="w-full h-full object-cover transition-transform"
                  />

                  {/* Document framing guide */}
                  <div className="pointer-events-none absolute inset-6 border border-white/40">
                    <span className="absolute -top-[2px] -left-[2px] w-6 h-6 border-t-4 border-l-4 border-[#2563EB]" />
                    <span className="absolute -top-[2px] -right-[2px] w-6 h-6 border-t-4 border-r-4 border-[#2563EB]" />
                    <span className="absolute -bottom-[2px] -left-[2px] w-6 h-6 border-b-4 border-l-4 border-[#2563EB]" />
                    <span className="absolute -bottom-[2px] -right-[2px] w-6 h-6 border-b-4 border-r-4 border-[#2563EB]" />
                  </div>

                  {captureFlash && (
                    <div className="pointer-events-none absolute inset-0 bg-white/70 transition-opacity" />
                  )}

                  {!videoReady && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80 font-mono text-xs uppercase text-white">
                      Initializing camera stream...
                    </div>
                  )}
                </div>

                {/* Desktop Shutter Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="text-xs font-medium text-slate-600 tabular-nums">
                    {statusMsg || `Captured pages: ${pages.length}`}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handleCaptureFrame}
                      disabled={!videoReady || processing}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-xs disabled:opacity-50 transition-colors"
                    >
                      <Camera className="w-4 h-4" />
                      {processing ? 'Processing Frame...' : 'Capture Page'}
                    </button>
                    {pages.length > 0 && (
                      <button
                        type="button"
                        onClick={stopCamera}
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs transition-colors"
                      >
                        <Check className="w-4 h-4" />
                        Done ({pages.length})
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Mobile Full-Bleed Vertical Adobe Scan Viewfinder + Bottom Shutter Dock */}
          {isMobileScreen && (
            <>
              <div className="flex-1 min-h-0 flex items-center justify-center p-3 overflow-hidden relative">
                <div
                  ref={viewfinderBoxRef}
                  className={`relative bg-black overflow-hidden flex items-center justify-center border border-white/25 transition-all duration-200 ${
                    captureOrientation === 'portrait'
                      ? isViewportPortrait
                        ? 'w-full max-w-[min(100%,calc((100dvh-180px)*0.75))] aspect-[3/4]'
                        : 'h-full max-h-full aspect-[3/4]'
                      : isViewportPortrait
                        ? 'w-full max-w-full aspect-[4/3]'
                        : 'h-full max-h-full aspect-[4/3]'
                  }`}
                >
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    onLoadedMetadata={(e) => {
                      const v = e.currentTarget;
                      if (v.videoWidth > 0 && v.videoHeight > 0) {
                        setVideoReady(true);
                        setStreamResolution(`${v.videoWidth}×${v.videoHeight}`);
                      }
                    }}
                    style={
                      streamRotationDeg !== 0
                        ? {
                            transform: `rotate(${streamRotationDeg}deg) ${
                              isRotatedQuarter ? 'scale(1.33)' : ''
                            }`,
                          }
                        : undefined
                    }
                    className="w-full h-full object-cover transition-transform"
                  />

                  {/* Document Frame Guide */}
                  <div className="pointer-events-none absolute inset-4 border border-white/40">
                    <span className="absolute -top-[2px] -left-[2px] w-7 h-7 border-t-4 border-l-4 border-[#2563EB]" />
                    <span className="absolute -top-[2px] -right-[2px] w-7 h-7 border-t-4 border-r-4 border-[#2563EB]" />
                    <span className="absolute -bottom-[2px] -left-[2px] w-7 h-7 border-b-4 border-l-4 border-[#2563EB]" />
                    <span className="absolute -bottom-[2px] -right-[2px] w-7 h-7 border-b-4 border-r-4 border-[#2563EB]" />
                  </div>

                  {/* Subtle top status indicator */}
                  <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded bg-black/75 font-mono text-[10px] uppercase tracking-wider text-white/95 whitespace-nowrap">
                    {statusMsg ||
                      (captureOrientation === 'portrait'
                        ? 'Portrait 3:4 · Align document'
                        : 'Wide 4:3 · Align document')}
                  </div>

                  {captureFlash && (
                    <div className="pointer-events-none absolute inset-0 bg-white/75 transition-opacity" />
                  )}

                  {!videoReady && (
                    <div className="absolute inset-0 flex items-center justify-center bg-[#0d0d0c]/85 font-mono text-xs uppercase text-[#f2efeb]">
                      Starting camera...
                    </div>
                  )}
                </div>
              </div>

              {/* Mobile Adobe Scan Bottom Shutter Bar */}
              <div className="px-5 py-4 bg-black/90 border-t border-white/15 flex items-center justify-between gap-4 shrink-0">
                <div className="w-24 flex items-center">
                  {lastCapturedPage ? (
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="relative w-11 h-14 border border-white/60 bg-[#1a1a18] overflow-hidden"
                      title="Review captured pages"
                    >
                      <img
                        src={lastCapturedPage.flattenedDataUrl}
                        alt="Last captured page"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-0 right-0 px-1 bg-[#2563EB] text-white font-mono text-[10px] font-bold">
                        {pages.length}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        stopCamera();
                        fileInputRef.current?.click();
                      }}
                      className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase text-white/75 hover:text-white"
                    >
                      <Upload className="w-4 h-4" />
                      Photos
                    </button>
                  )}
                </div>

                {/* Big circular Adobe Scan shutter button */}
                <button
                  type="button"
                  onClick={handleCaptureFrame}
                  disabled={!videoReady || processing}
                  aria-label="Capture document page"
                  className="w-16 h-16 rounded-full border-4 border-white p-1 flex items-center justify-center disabled:opacity-45 active:scale-95 transition-transform"
                >
                  <span
                    className={`w-full h-full rounded-full block ${
                      processing ? 'bg-amber-400 animate-pulse' : 'bg-[#2563EB]'
                    }`}
                  />
                </button>

                <div className="w-24 flex justify-end">
                  {pages.length > 0 ? (
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="inline-flex items-center gap-1 px-3 py-2 font-mono text-[11px] uppercase bg-[#2563EB] text-white border border-white/30"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Done ({pages.length})
                    </button>
                  ) : (
                    <span className="font-mono text-[10px] uppercase text-white/50 text-right">
                      {streamResolution || 'Ready'}
                    </span>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Desktop Strip of captured pages while camera stays open */}
          {!isMobileScreen && pages.length > 0 && (
            <div
              className={`w-full mx-auto ${
                captureOrientation === 'portrait' ? 'max-w-xl' : 'max-w-4xl'
              }`}
            >
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 mb-2 block">
                Captured Queue ({pages.length})
              </span>
              <div className="flex gap-3 overflow-x-auto pb-2">
                {pages.map((p, idx) => (
                  <div
                    key={p.id}
                    className="w-24 shrink-0 rounded-xl bg-white border border-slate-200 p-1.5 space-y-1 shadow-2xs"
                  >
                    <div className="aspect-[3/4] rounded-lg bg-slate-100 overflow-hidden">
                      <img
                        src={p.flattenedDataUrl}
                        alt={`Scan ${idx + 1}`}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex items-center justify-between font-mono text-[10px] text-slate-600">
                      <span>P{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => setPages((prev) => prev.filter((item) => item.id !== p.id))}
                        className="text-slate-400 hover:text-rose-600"
                        title="Remove page"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : hardwareScannerOpen ? (
        <HardwareScannerPanel
          onPagesScanned={handleHardwarePagesScanned}
          onClose={() => setHardwareScannerOpen(false)}
          existingPageCount={pages.length}
        />
      ) : pages.length === 0 ? (
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="rounded-3xl bg-white border border-slate-200 shadow-xs p-8 sm:p-12 max-w-2xl w-full text-center space-y-5">
            <div className="w-14 h-14 bg-emerald-600 text-white rounded-2xl shadow-xs flex items-center justify-center mx-auto">
              <Camera className="w-7 h-7" />
            </div>
            <h3 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
              Scan Documents Live
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed max-w-lg mx-auto">
              Scan directly from connected USB, Network LAN, or Wi-Fi scanners and multi-function printers, capture live pages with your camera, or import photos into a clean A4 PDF.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setHardwareScannerOpen(false);
                  void startCamera();
                }}
                disabled={cameraStarting}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <Camera className="w-4 h-4" />
                {cameraStarting ? 'Starting Camera...' : 'Open Live Camera'}
              </button>
              <button
                type="button"
                onClick={() => setHardwareScannerOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-xs transition-colors whitespace-nowrap"
              >
                <Printer className="w-4 h-4" />
                USB / Network / Wi-Fi Scanner
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-emerald-300 hover:text-emerald-700 transition-colors whitespace-nowrap"
              >
                <Upload className="w-4 h-4 text-emerald-600" />
                Select Photo Files
              </button>
            </div>
            <p className="text-xs text-slate-500 pt-1">
              Flatbed &amp; ADF Multi-Page &middot; Windows WIA &middot; Linux SANE &middot; Wi-Fi AirScan &amp; Mopria (eSCL)
            </p>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
          {/* Left Page Queue */}
          <aside className="lg:w-56 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 p-3 flex lg:flex-col gap-3 overflow-x-auto lg:overflow-y-auto shrink-0">
            {pages.map((p, idx) => (
              <div
                key={p.id}
                onClick={() => setSelectedId(p.id)}
                className={`min-w-[120px] lg:min-w-0 p-2 rounded-xl border-2 cursor-pointer transition-colors ${
                  activePage?.id === p.id
                    ? 'border-emerald-500 bg-emerald-50/40'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="aspect-[3/4] rounded-lg bg-slate-100 overflow-hidden mb-1.5">
                  <img
                    src={p.flattenedDataUrl}
                    alt={`Scan ${idx + 1}`}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="flex items-center justify-between font-mono text-[11px] text-slate-600">
                  <span className="tabular-nums flex items-center gap-1">
                    Page {idx + 1}
                    {p.smartAnalysis && (
                      <span
                        title={`AI recognized ${p.smartAnalysis.textBlocks.length} text blocks & ${p.smartAnalysis.imageRegions.length} images`}
                        className="inline-block w-2 h-2 rounded-full bg-emerald-500"
                      />
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPages((prev) => prev.filter((item) => item.id !== p.id));
                    }}
                    className="text-slate-400 hover:text-rose-600"
                    title="Remove page"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </aside>

          {/* Main Workspace: Corner Crop + A4 Flattened Preview */}
          {activePage && (
            <div className="flex-1 flex flex-col min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5">
              {/* Filter & Export Controls */}
              <div className="rounded-2xl bg-white border border-slate-200 shadow-2xs p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-600 flex items-center gap-1">
                    <Sliders className="w-3.5 h-3.5 text-emerald-600" />
                    Filter:
                  </span>
                  {(
                    [
                      { id: 'original', label: 'Original' },
                      { id: 'flat', label: 'Flat Paper' },
                      { id: 'color', label: 'Color' },
                      { id: 'bw', label: 'B&W Ink' },
                    ] as Array<{ id: ScanFilter; label: string }>
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => rewarpPage(activePage.id, activePage.corners, f.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                        activePage.filter === f.id
                          ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleRotatePage90(activePage)}
                    disabled={processing}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 border border-slate-200 hover:border-blue-300 hover:text-blue-700 disabled:opacity-50"
                  >
                    <RotateCw className="w-3.5 h-3.5 text-blue-600" />
                    Rotate 90°
                  </button>
                  <button
                    type="button"
                    onClick={() => rewarpPage(activePage.id, defaultCorners(), activePage.filter)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
                  >
                    Reset Corners
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <AiScannerToggle
                    engine={aiEngine}
                    onChangeEngine={setAiEngine}
                    userEmail={userEmail}
                    googleConnected={googleConnected}
                    isOnline={isOnline}
                    onConnectGoogle={onConnectGoogle}
                    compact
                  />
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-blue-50/70 border border-blue-200">
                    <Languages className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <select
                      value={ocrLang}
                      onChange={(e) => setOcrLang(e.target.value as typeof ocrLang)}
                      aria-label="Scan OCR language pack"
                      className="text-xs font-medium bg-transparent text-slate-800 outline-none max-w-[185px]"
                    >
                      <optgroup label="Indian Languages (Offline & Online)">
                        {visibleOcrLangs.indian.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.shortLabel}
                          </option>
                        ))}
                      </optgroup>
                      {visibleOcrLangs.world.length > 0 && (
                        <optgroup label="World Languages (Online AI)">
                          {visibleOcrLangs.world.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.shortLabel}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAnalyzeSmartPage(activePage)}
                    disabled={processing || analyzingSmart || recognizingOcr}
                    title="Use Gemini Vision AI to separate editable text blocks, photos, logos, diagrams, stamps & signatures"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs disabled:opacity-50 transition-colors whitespace-nowrap"
                  >
                    <ScanSearch className="w-3.5 h-3.5" />
                    {analyzingSmart ? 'AI Analyzing...' : 'AI Text & Images'}
                  </button>
                  <button
                    type="button"
                    onClick={handleExtractScanText}
                    disabled={processing || recognizingOcr || analyzingSmart}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border disabled:opacity-50 transition-colors whitespace-nowrap ${
                      aiEngine === 'google-account'
                        ? 'text-indigo-700 bg-indigo-50 border-indigo-200 hover:bg-indigo-100'
                        : 'text-blue-700 bg-blue-50 border-blue-200 hover:bg-blue-100'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {recognizingOcr
                      ? 'Reading Scan...'
                      : aiEngine === 'google-account'
                        ? 'Google AI Scan'
                        : 'Quick OCR'}
                  </button>
                  <input
                    type="text"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder="PDF title..."
                    className="px-3 py-1.5 rounded-xl text-xs border border-slate-300 bg-slate-50 focus:outline-none focus:bg-white focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleBuildPdf(true)}
                    disabled={processing || analyzingSmart}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-blue-300 hover:text-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5 text-blue-600" />
                    Download PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBuildPdf(false)}
                    disabled={processing || analyzingSmart}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs disabled:opacity-50 transition-colors whitespace-nowrap"
                  >
                    <FilePlus2 className="w-3.5 h-3.5" />
                    {buildMode === 'smart-editable'
                      ? 'Save Smart PDF'
                      : buildMode === 'searchable-hybrid'
                        ? 'Save Searchable PDF'
                        : 'Save Image PDF'}
                  </button>
                </div>

                {/* Smart PDF Output Mode Strip */}
                <div className="w-full pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-600 inline-flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-indigo-600" />
                      PDF Intelligence Mode:
                    </span>
                    <div className="inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200">
                      {(
                        [
                          {
                            id: 'smart-editable',
                            label: 'Smart Editable (Text + Images)',
                          },
                          {
                            id: 'searchable-hybrid',
                            label: 'Scan + Searchable Text',
                          },
                          {
                            id: 'image-only',
                            label: 'Image Only',
                          },
                        ] as Array<{ id: SmartScanBuildMode; label: string }>
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setBuildMode(m.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                            buildMode === m.id
                              ? 'bg-indigo-600 text-white shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {buildMode === 'smart-editable'
                      ? 'Reconstructs real editable Unicode text + separate movable photos, logos & signatures for effortless Edit, Read Aloud & Word/Excel conversion.'
                      : buildMode === 'searchable-hybrid'
                        ? 'Preserves the exact scanned look with an invisible coordinate-aligned text layer for Read Aloud, Search & conversion.'
                        : 'Classic flat image PDF without text or object separation.'}
                  </span>
                </div>
              </div>

              {statusMsg && (
                <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600" />
                  {statusMsg}
                </div>
              )}

              {/* Dual View: Interactive 4-Corner Crop vs A4 Output */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
                <div className="rounded-2xl bg-white border border-slate-200 shadow-2xs p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      Original Capture &amp; Edge Handles (Drag corners)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setReviewMode('crop');
                        setReviewingPageId(activePage.id);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100"
                    >
                      <Sliders className="w-3 h-3" />
                      Full-Screen Crop
                    </button>
                  </div>
                  <div className="rounded-xl bg-slate-900 p-5 flex items-center justify-center overflow-visible">
                    <div
                      ref={cropStageRef}
                      onPointerMove={handleStagePointerMove}
                      onPointerUp={handleStagePointerUp}
                      onPointerCancel={handleStagePointerUp}
                      className="relative inline-block max-w-full touch-none select-none overflow-visible"
                    >
                      <img
                        src={activePage.rawDataUrl}
                        alt="Raw upload"
                        draggable={false}
                        className="relative z-0 max-h-[520px] w-auto max-w-full h-auto block pointer-events-none select-none rounded-sm"
                      />
                      <svg
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                        className="absolute inset-0 z-10 w-full h-full pointer-events-none"
                      >
                        <polygon
                          points={`${activePage.corners.topLeft.x},${activePage.corners.topLeft.y} ${activePage.corners.topRight.x},${activePage.corners.topRight.y} ${activePage.corners.bottomRight.x},${activePage.corners.bottomRight.y} ${activePage.corners.bottomLeft.x},${activePage.corners.bottomLeft.y}`}
                          fill="rgba(37, 99, 235, 0.16)"
                          stroke="#3B82F6"
                          strokeWidth="0.9"
                        />
                      </svg>
                      {(
                        ['topLeft', 'topRight', 'bottomRight', 'bottomLeft'] as Array<keyof QuadCorners>
                      ).map((key) => {
                        const pt = activePage.corners[key];
                        const isDragging = draggingCorner === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onPointerDown={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              latestCornersRef.current = activePage.corners;
                              cropStageRef.current?.setPointerCapture(e.pointerId);
                              setDraggingCorner(key);
                            }}
                            style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                            className="absolute z-20 -translate-x-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing focus:outline-none"
                            aria-label={`Adjust ${key} corner`}
                          >
                            <span
                              className={`block rounded-full border-[3px] border-white shadow-lg transition-transform ${
                                isDragging
                                  ? 'w-7 h-7 bg-blue-500 scale-110 ring-4 ring-blue-400/40'
                                  : 'w-5 h-5 bg-blue-600'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl bg-white border border-slate-200 shadow-2xs p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        Flattened A4 Preview ({activePage.filter})
                      </span>
                      {activePage.smartAnalysis && (
                        <span className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-semibold">
                          {activePage.smartAnalysis.textBlocks.length} Text ·{' '}
                          {activePage.smartAnalysis.imageRegions.filter((r) => r.enabled).length} Images
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {activePage.smartAnalysis && (
                        <button
                          type="button"
                          onClick={() => setShowAiOverlay((v) => !v)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-700 bg-slate-100 border border-slate-200 hover:bg-slate-200"
                        >
                          {showAiOverlay ? (
                            <>
                              <EyeOff className="w-3 h-3" />
                              Hide AI Boxes
                            </>
                          ) : (
                            <>
                              <Eye className="w-3 h-3" />
                              Show AI Boxes
                            </>
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleAnalyzeSmartPage(activePage)}
                        disabled={analyzingSmart || processing}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 disabled:opacity-50"
                      >
                        <ScanSearch className="w-3 h-3" />
                        {analyzingSmart
                          ? 'Analyzing...'
                          : activePage.smartAnalysis
                            ? 'Re-Analyze'
                            : 'Detect Text & Images'}
                      </button>
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-100 p-4 flex justify-center">
                    <div className="relative inline-block">
                      <img
                        src={activePage.flattenedDataUrl}
                        alt="Flattened A4 scan"
                        className="max-h-[560px] w-auto rounded-lg shadow border border-slate-200 bg-white block"
                      />
                      {showAiOverlay && activePage.smartAnalysis && (
                        <div className="absolute inset-0 pointer-events-none rounded-lg overflow-hidden">
                          {activePage.smartAnalysis.textBlocks.map((tb) => (
                            <div
                              key={tb.id}
                              title={tb.text}
                              style={{
                                left: `${tb.xPct}%`,
                                top: `${tb.yPct}%`,
                                width: `${tb.widthPct}%`,
                                height: `${tb.heightPct}%`,
                              }}
                              className="absolute border border-dashed border-blue-500/80 bg-blue-500/8 pointer-events-auto"
                            />
                          ))}
                          {activePage.smartAnalysis.imageRegions.map((im: SmartScanImageRegion) => {
                            const isSig = im.kind === 'signature' || im.kind === 'stamp';
                            return (
                              <div
                                key={im.id}
                                title={`${im.label} (${im.kind})`}
                                style={{
                                  left: `${im.xPct}%`,
                                  top: `${im.yPct}%`,
                                  width: `${im.widthPct}%`,
                                  height: `${im.heightPct}%`,
                                }}
                                className={`absolute border-2 transition-opacity ${
                                  !im.enabled
                                    ? 'opacity-25 border-slate-400 border-dashed bg-slate-400/10'
                                    : isSig
                                      ? 'border-amber-500 bg-amber-500/15'
                                      : 'border-emerald-500 bg-emerald-500/15'
                                }`}
                              >
                                <span
                                  className={`absolute -top-4 left-0 px-1.5 py-0.2 rounded text-[9px] font-bold text-white whitespace-nowrap shadow-xs ${
                                    !im.enabled
                                      ? 'bg-slate-500 line-through'
                                      : isSig
                                        ? 'bg-amber-600'
                                        : 'bg-emerald-600'
                                  }`}
                                >
                                  {im.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Interactive Detected Images & Signatures Strip */}
                  {activePage.smartAnalysis && activePage.smartAnalysis.imageRegions.length > 0 && (
                    <div className="pt-1 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                        <span>Recognized Embedded Images &amp; Signatures (extracted as editable PDF objects):</span>
                        <span className="text-slate-400">Toggle or adjust crop</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {activePage.smartAnalysis.imageRegions.map((im) => {
                          const isSig = im.kind === 'signature' || im.kind === 'stamp';
                          return (
                            <div
                              key={im.id}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-medium transition-colors ${
                                im.enabled
                                  ? isSig
                                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                  : 'bg-slate-100 border-slate-200 text-slate-400 line-through'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => toggleImageRegionEnabled(activePage.id, im.id)}
                                className="inline-flex items-center gap-1 focus:outline-none"
                                title={im.enabled ? 'Click to exclude from PDF' : 'Click to include in PDF'}
                              >
                                {isSig ? (
                                  <PenTool className="w-3 h-3 shrink-0" />
                                ) : (
                                  <ImageIcon className="w-3 h-3 shrink-0" />
                                )}
                                <span>{im.label}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => adjustImageRegionPadding(activePage.id, im.id, 1.5)}
                                title="Expand image crop margin slightly"
                                className="p-0.5 rounded hover:bg-black/10"
                              >
                                <Maximize2 className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => adjustImageRegionPadding(activePage.id, im.id, -1.5)}
                                title="Tighten image crop margin slightly"
                                className="p-0.5 rounded hover:bg-black/10"
                              >
                                <Minimize2 className="w-3 h-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {activePage.extractedText !== undefined && (
                <div className="rounded-2xl bg-white border border-slate-200 shadow-2xs p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        Extracted Scan Text ({activePage.name})
                      </span>
                      {detectDocumentLanguages(activePage.extractedText).map((dl) => (
                        <span
                          key={dl.code}
                          className="px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-blue-700 text-[11px] font-medium"
                        >
                          {dl.nativeLabel}
                          {dl.nativeLabel !== dl.label ? ` (${dl.label})` : ''}
                        </span>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {activePage.googleDocId && googleConnected && (
                        <button
                          type="button"
                          onClick={async () => {
                            const token = getDriveAccessToken();
                            if (!token || !activePage.googleDocId) return;
                            try {
                              setStatusMsg('Downloading Word (.docx) from your Google AI scan...');
                              await exportGoogleScanDocToDocx(
                                token,
                                activePage.googleDocId,
                                `${docTitle || 'Scan'} - ${activePage.name}`,
                              );
                              setStatusMsg('Downloaded .docx');
                              setTimeout(() => setStatusMsg(''), 2500);
                            } catch (err) {
                              setStatusMsg(err instanceof Error ? err.message : 'Word export failed.');
                            }
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-lg"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Word (.docx)
                        </button>
                      )}
                      {activePage.googleDocUrl && (
                        <a
                          href={activePage.googleDocUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-lg"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Google Docs
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          if (!activePage.extractedText) return;
                          try {
                            await navigator.clipboard.writeText(activePage.extractedText);
                            setCopiedScanText(true);
                            setTimeout(() => setCopiedScanText(false), 2000);
                          } catch {
                            // ignore clipboard errors
                          }
                        }}
                        disabled={!activePage.extractedText}
                        className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-lg disabled:opacity-40"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        {copiedScanText ? 'Copied!' : 'Copy Text'}
                      </button>
                    </div>
                  </div>
                  <textarea
                    value={activePage.extractedText}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPages((prev) =>
                        prev.map((p) => (p.id === activePage.id ? { ...p, extractedText: val } : p)),
                      );
                    }}
                    rows={5}
                    placeholder="No text recognized on this scan..."
                    className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 leading-relaxed focus:outline-none focus:bg-white focus:border-blue-500"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Front-most Post-Capture Crop & Adjustment Layer (z-[70] — always in front of live camera & app chrome) */}
      {reviewingPage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Crop and adjust captured scan"
          className="fixed inset-0 z-[70] bg-slate-950 text-white flex flex-col"
        >
          {/* Top Bar */}
          <div className="px-4 py-3 bg-black/90 border-b border-white/15 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const removeId = reviewingPage.id;
                  setReviewingPageId(null);
                  setPages((prev) => prev.filter((p) => p.id !== removeId));
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-300 border border-rose-500/40 hover:bg-rose-500/15"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {cameraActive ? 'Retake' : 'Delete'}
              </button>
              <div className="inline-flex rounded-lg bg-white/10 p-0.5 border border-white/15">
                <button
                  type="button"
                  onClick={() => setReviewMode('crop')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                    reviewMode === 'crop' ? 'bg-blue-600 text-white' : 'text-white/75 hover:text-white'
                  }`}
                >
                  Adjust Crop
                </button>
                <button
                  type="button"
                  onClick={() => setReviewMode('preview')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                    reviewMode === 'preview' ? 'bg-blue-600 text-white' : 'text-white/75 hover:text-white'
                  }`}
                >
                  A4 Preview
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleRotatePage90(reviewingPage)}
                disabled={processing}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white border border-white/25 hover:border-white disabled:opacity-50"
              >
                <RotateCw className="w-3.5 h-3.5" />
                90°
              </button>
              <button
                type="button"
                onClick={() => rewarpPage(reviewingPage.id, defaultCorners(), reviewingPage.filter)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white/85 border border-white/25 hover:border-white"
              >
                Reset
              </button>
            </div>
          </div>

          {/* Center Interactive Crop or Preview Canvas (generous padding so edge handles never clip) */}
          <div className="flex-1 min-h-0 flex items-center justify-center p-6 sm:p-8 overflow-hidden relative">
            {reviewMode === 'crop' ? (
              <div
                ref={reviewCropStageRef}
                onPointerMove={(e) => updateDraggedCornerForPage(reviewingPage, reviewCropStageRef.current, e)}
                onPointerUp={() => void commitDraggedCornerForPage(reviewingPage)}
                onPointerCancel={() => void commitDraggedCornerForPage(reviewingPage)}
                className="relative inline-flex items-center justify-center max-w-full max-h-full touch-none select-none overflow-visible"
              >
                <img
                  src={reviewingPage.rawDataUrl}
                  alt="Adjust scan crop"
                  draggable={false}
                  className="relative z-0 max-w-full max-h-[calc(100dvh-235px)] w-auto h-auto block pointer-events-none select-none rounded-sm"
                />
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 z-10 w-full h-full pointer-events-none"
                >
                  <polygon
                    points={`${reviewingPage.corners.topLeft.x},${reviewingPage.corners.topLeft.y} ${reviewingPage.corners.topRight.x},${reviewingPage.corners.topRight.y} ${reviewingPage.corners.bottomRight.x},${reviewingPage.corners.bottomRight.y} ${reviewingPage.corners.bottomLeft.x},${reviewingPage.corners.bottomLeft.y}`}
                    fill="rgba(37, 99, 235, 0.18)"
                    stroke="#60A5FA"
                    strokeWidth="0.9"
                  />
                </svg>
                {(
                  ['topLeft', 'topRight', 'bottomRight', 'bottomLeft'] as Array<keyof QuadCorners>
                ).map((key) => {
                  const pt = reviewingPage.corners[key];
                  const isDragging = draggingCorner === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        latestCornersRef.current = reviewingPage.corners;
                        reviewCropStageRef.current?.setPointerCapture(e.pointerId);
                        setDraggingCorner(key);
                      }}
                      style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                      className="absolute z-20 -translate-x-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing focus:outline-none"
                      aria-label={`Adjust ${key} corner`}
                    >
                      <span
                        className={`block rounded-full border-[3px] border-white shadow-xl transition-transform ${
                          isDragging
                            ? 'w-7 h-7 bg-blue-400 scale-110 ring-4 ring-blue-400/50'
                            : 'w-6 h-6 bg-blue-600'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center justify-center max-w-full max-h-full">
                <img
                  src={reviewingPage.flattenedDataUrl}
                  alt="Flattened A4 preview"
                  className="max-w-full max-h-[calc(100dvh-235px)] w-auto h-auto rounded-lg shadow-2xl border border-white/20 bg-white"
                />
              </div>
            )}
          </div>

          {/* Bottom Filter & Action Dock */}
          <div className="px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-black/95 border-t border-white/15 space-y-3 shrink-0">
            <div className="flex items-center justify-center gap-1.5 overflow-x-auto">
              {(
                [
                  { id: 'original', label: 'Original' },
                  { id: 'flat', label: 'Flat Paper' },
                  { id: 'color', label: 'Color' },
                  { id: 'bw', label: 'B&W Ink' },
                ] as Array<{ id: ScanFilter; label: string }>
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => rewarpPage(reviewingPage.id, reviewingPage.corners, f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                    reviewingPage.filter === f.id
                      ? 'border-emerald-400 bg-emerald-600 text-white'
                      : 'border-white/20 bg-white/5 text-white/80 hover:border-white/40'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 max-w-xl mx-auto">
              {cameraActive ? (
                <>
                  <button
                    type="button"
                    onClick={() => setReviewingPageId(null)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-white/10 border border-white/25 hover:bg-white/20"
                  >
                    <Camera className="w-4 h-4" />
                    Keep &amp; Scan Next
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReviewingPageId(null);
                      stopCamera();
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700"
                  >
                    <Check className="w-4 h-4" />
                    Done ({pages.length})
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setReviewingPageId(null)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700"
                >
                  <Check className="w-4 h-4" />
                  Apply &amp; Return
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
