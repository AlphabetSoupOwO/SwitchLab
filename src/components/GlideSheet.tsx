import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface GlideSheetProps {
  open: boolean;
  onClose: () => void;
  ariaLabel: string;
  headerContent: ReactNode;
  footerContent?: ReactNode;
  layout?: 'center' | 'side';
  maxWidthClass?: string;
  focalGlow?: boolean;
  independentColumns?: boolean;
  scrollResetKey?: string | number;
  children: ReactNode;
}

export function GlideSheet({
  open,
  onClose,
  ariaLabel,
  headerContent,
  footerContent,
  layout = 'center',
  maxWidthClass,
  focalGlow = true,
  independentColumns = false,
  scrollResetKey,
  children,
}: GlideSheetProps) {
  const scrollBodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || scrollResetKey === undefined) return;
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
  }, [open, scrollResetKey]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const isCenter = layout === 'center';
  const backdropAlign = isCenter ? 'items-end sm:items-center justify-center p-0 sm:p-5 lg:p-6' : 'items-end md:items-stretch justify-end';
  const panelSize = isCenter
    ? `w-full ${maxWidthClass || 'max-w-5xl'} h-[96dvh] sm:h-[88dvh] rounded-t-2xl sm:rounded-2xl border`
    : `w-full ${maxWidthClass || 'md:max-w-2xl'} h-[95dvh] md:h-full rounded-t-2xl md:rounded-none border-t md:border-t-0 md:border-l`;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`fixed inset-0 z-50 isolate bg-black/72 flex ${backdropAlign}`}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
    >
      <div
        className={`relative ${panelSize} bg-surface border-line-strong flex flex-col overflow-hidden studio-float-shadow ${
          focalGlow ? 'glow-border-focal' : ''
        }`}
      >
        <div className={`${isCenter ? 'sm:hidden' : 'md:hidden'} w-9 h-1 rounded-full bg-subtle/40 mx-auto mt-1.5 shrink-0`} aria-hidden="true" />

        <div className="px-3.5 sm:px-6 py-2.5 sm:py-3.5 border-b border-line bg-surface flex items-start justify-between gap-2.5 shrink-0">
          <div className="min-w-0 flex-1">{headerContent}</div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${ariaLabel}`}
            className="min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] -mr-1.5 -mt-1 flex items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-canvas/70 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div
          ref={scrollBodyRef}
          className={`flex-1 min-h-0 studio-scroll px-3.5 sm:px-6 py-3 sm:py-5 ${
            independentColumns
              ? 'overflow-y-auto space-y-4 lg:space-y-0 lg:overflow-hidden lg:flex lg:flex-col lg:gap-4'
              : 'overflow-y-auto space-y-4 sm:space-y-5'
          }`}
        >
          {children}
        </div>

        {footerContent && (
          <div className={`px-3.5 sm:px-6 py-2 sm:py-3 border-t border-line bg-canvas shrink-0 pb-[calc(0.5rem+env(safe-area-inset-bottom))] ${isCenter ? 'sm:pb-3' : 'md:pb-3'}`}>
            {footerContent}
          </div>
        )}
      </div>
    </div>
  );
}
