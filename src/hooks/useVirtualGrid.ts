import { startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface UseVirtualGridOptions {
  itemCount: number;
  estimatedRowHeight: number;
  gap?: number;
  overscanRows?: number;
  scrollContainerRef?: RefObject<HTMLElement | null>;
  breakpoints?: { twoCol: number; threeCol: number };
}

export function useVirtualGrid<T extends HTMLElement = HTMLDivElement>({
  itemCount,
  estimatedRowHeight,
  gap = 16,
  overscanRows = 3,
  scrollContainerRef,
  breakpoints = { twoCol: 560, threeCol: 920 },
}: UseVirtualGridOptions) {
  const nodeRef = useRef<T | null>(null);
  const [containerEl, setContainerEl] = useState<T | null>(null);
  const containerRef = useCallback((node: T | null) => {
    nodeRef.current = node;
    setContainerEl(node);
  }, []);

  const [columns, setColumns] = useState(1);
  const [windowState, setWindowState] = useState({ startRow: 0, endRow: 10 });
  const windowRef = useRef(windowState);
  windowRef.current = windowState;

  useIsomorphicLayoutEffect(() => {
    if (!containerEl) return;
    const updateCols = (width: number) => {
      if (width <= 0) return;
      const next = width >= breakpoints.threeCol ? 3 : width >= breakpoints.twoCol ? 2 : 1;
      setColumns((prev) => (prev === next ? prev : next));
    };
    updateCols(containerEl.clientWidth);
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) updateCols(entry.contentRect.width);
    });
    ro.observe(containerEl);
    return () => ro.disconnect();
  }, [containerEl, breakpoints.twoCol, breakpoints.threeCol]);

  const totalRows = Math.max(0, Math.ceil(itemCount / columns));
  const stride = estimatedRowHeight + gap;

  const computeVisibleRows = useCallback((forceReset = false) => {
    const el = nodeRef.current;
    if (!el || totalRows === 0) {
      if (windowRef.current.startRow !== 0 || windowRef.current.endRow !== 0) {
        setWindowState({ startRow: 0, endRow: 0 });
      }
      return;
    }

    const scroller = scrollContainerRef?.current;
    let scrollOffset = 0;
    let viewportHeight = 900;

    if (scroller) {
      const scrollerRect = scroller.getBoundingClientRect();
      const gridRect = el.getBoundingClientRect();
      scrollOffset = Math.max(0, scrollerRect.top - gridRect.top);
      viewportHeight = scroller.clientHeight || 700;
    } else if (typeof window !== 'undefined') {
      const rect = el.getBoundingClientRect();
      scrollOffset = Math.max(0, -rect.top);
      viewportHeight = window.innerHeight || 900;
    }

    const visibleStart = Math.max(0, Math.floor(scrollOffset / stride));
    const visibleRows = Math.max(1, Math.ceil(viewportHeight / stride));
    const visibleEnd = Math.min(totalRows, visibleStart + visibleRows);

    const cur = windowRef.current;
    const topSafe = cur.startRow === 0 || visibleStart >= cur.startRow + 1;
    const bottomSafe = cur.endRow >= totalRows || visibleEnd <= cur.endRow - 2;
    const clampedValid = cur.endRow <= totalRows;

    if (!forceReset && clampedValid && topSafe && bottomSafe) {
      return;
    }

    const overscanBefore = Math.max(2, overscanRows);
    const overscanAfter = Math.max(5, overscanRows + 3);
    const nextStart = Math.max(0, visibleStart - overscanBefore);
    const nextEnd = Math.min(totalRows, visibleEnd + overscanAfter);

    if (cur.startRow === nextStart && cur.endRow === nextEnd) return;
    startTransition(() => {
      setWindowState({ startRow: nextStart, endRow: nextEnd });
    });
  }, [totalRows, stride, overscanRows, scrollContainerRef]);

  useEffect(() => {
    computeVisibleRows(true);
    const target: EventTarget | null = scrollContainerRef?.current || (typeof window !== 'undefined' ? window : null);
    if (!target) return;

    let raf = 0;
    const onScrollOrResize = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        computeVisibleRows(false);
      });
    };

    target.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      target.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [containerEl, computeVisibleRows, scrollContainerRef]);

  const startIndex = Math.min(itemCount, windowState.startRow * columns);
  const endIndex = Math.min(itemCount, windowState.endRow * columns);
  const totalHeight = totalRows > 0 ? totalRows * stride - gap : 0;
  const offsetY = windowState.startRow * stride;

  return useMemo(
    () => ({
      containerRef,
      columns,
      startIndex,
      endIndex,
      totalHeight,
      offsetY,
    }),
    [containerRef, columns, startIndex, endIndex, totalHeight, offsetY]
  );
}
