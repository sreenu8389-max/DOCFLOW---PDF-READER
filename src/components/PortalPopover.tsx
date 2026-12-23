import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface PortalPopoverProps {
  open: boolean;
  anchorRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  role?: 'menu' | 'dialog';
  ariaLabel: string;
  align?: 'end' | 'start';
  offsetY?: number;
  className?: string;
  noTranslate?: boolean;
  children: React.ReactNode;
}

interface PopoverCoords {
  top: number;
  left: number;
  maxHeight: number;
}

/**
 * Renders dropdown menus and popovers into document.body using fixed viewport
 * coordinates so parent containers with overflow-x-auto, overflow-hidden, or
 * backdrop-blur can never clip or trap them.
 */
export const PortalPopover: React.FC<PortalPopoverProps> = ({
  open,
  anchorRef,
  onClose,
  role = 'menu',
  ariaLabel,
  align = 'end',
  offsetY = 8,
  className = '',
  noTranslate = false,
  children,
}) => {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<PopoverCoords | null>(null);

  useLayoutEffect(() => {
    if (!open || typeof window === 'undefined') {
      setCoords(null);
      return;
    }

    const updatePosition = () => {
      const anchor = anchorRef.current;
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      const panelEl = panelRef.current;
      const panelWidth = panelEl?.offsetWidth || 260;
      const panelHeight = panelEl?.offsetHeight || 280;
      const viewportW = window.innerWidth;
      const viewportH = window.innerHeight;
      const margin = 10;

      const isRtl = document.documentElement.dir === 'rtl';
      const alignEnd = align === 'end';
      // In LTR, align='end' aligns panel right edge to anchor right edge.
      // In RTL, flip cleanly so it stays anchored on-screen.
      let left =
        alignEnd !== isRtl ? rect.right - panelWidth : rect.left;

      if (left + panelWidth > viewportW - margin) {
        left = Math.max(margin, viewportW - panelWidth - margin);
      }
      if (left < margin) {
        left = margin;
      }

      const spaceBelow = viewportH - rect.bottom - offsetY - margin;
      const spaceAbove = rect.top - offsetY - margin;

      let top = rect.bottom + offsetY;
      let maxHeight = Math.max(180, spaceBelow);

      if (spaceBelow < Math.min(panelHeight, 220) && spaceAbove > spaceBelow) {
        maxHeight = Math.max(180, spaceAbove);
        top = Math.max(margin, rect.top - offsetY - Math.min(panelHeight, maxHeight));
      }

      setCoords({
        top: Math.round(top),
        left: Math.round(left),
        maxHeight: Math.round(maxHeight),
      });
    };

    updatePosition();
    const rafId = window.requestAnimationFrame(updatePosition);
    window.addEventListener('resize', updatePosition, { passive: true });
    window.addEventListener('scroll', updatePosition, { capture: true, passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, anchorRef, align, offsetY]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (anchorRef.current?.contains(target)) return;
      if (panelRef.current?.contains(target)) return;
      onClose();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };

    document.addEventListener('mousedown', handlePointerDown, true);
    document.addEventListener('touchstart', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown, true);
      document.removeEventListener('touchstart', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open, anchorRef, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={panelRef}
      role={role}
      aria-label={ariaLabel}
      data-no-translate={noTranslate ? 'true' : undefined}
      style={{
        position: 'fixed',
        top: coords ? `${coords.top}px` : '-9999px',
        left: coords ? `${coords.left}px` : '-9999px',
        maxHeight: coords ? `${coords.maxHeight}px` : undefined,
        zIndex: 9999,
      }}
      className={className}
    >
      {children}
    </div>,
    document.body,
  );
};
