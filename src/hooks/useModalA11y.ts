import { useEffect, useRef, type RefObject } from 'react';

let openModalCount = 0;
let savedBodyOverflow = '';
const modalEscapeStack: Array<() => void> = [];

function acquireBodyScrollLock() {
  if (typeof document === 'undefined') return;
  if (openModalCount === 0) {
    savedBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  openModalCount += 1;
}

function releaseBodyScrollLock() {
  if (typeof document === 'undefined') return;
  openModalCount = Math.max(0, openModalCount - 1);
  if (openModalCount === 0) {
    document.body.style.overflow = savedBodyOverflow;
  }
}

export function useModalA11y(
  open: boolean,
  onClose: () => void,
  dialogRef: RefObject<HTMLElement | null>,
  customKeyHandler?: (e: KeyboardEvent) => void
) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const keyHandlerRef = useRef(customKeyHandler);
  keyHandlerRef.current = customKeyHandler;

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;

    const prevFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    acquireBodyScrollLock();

    const closeTop = () => onCloseRef.current();
    modalEscapeStack.push(closeTop);

    const rafId = window.requestAnimationFrame(() => {
      const el = dialogRef.current;
      if (el && !el.contains(document.activeElement)) {
        el.focus({ preventScroll: true });
      }
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (modalEscapeStack[modalEscapeStack.length - 1] !== closeTop) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeTop();
        return;
      }
      keyHandlerRef.current?.(e);
    };
    window.addEventListener('keydown', onKeyDown, true);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown, true);
      const idx = modalEscapeStack.lastIndexOf(closeTop);
      if (idx >= 0) modalEscapeStack.splice(idx, 1);
      releaseBodyScrollLock();
      if (prevFocused && prevFocused.isConnected) {
        prevFocused.focus({ preventScroll: true });
      }
    };
  }, [open, dialogRef]);
}
