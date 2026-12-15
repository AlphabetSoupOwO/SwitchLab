import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent as ReactMouseEvent, type RefObject } from 'react';
import { acousticEngine } from '../audio/acousticEngine';

export function useTouchSwitchPress(
  padRef: RefObject<HTMLDivElement | null>,
  onPressDown: () => void,
  onPressUp: () => void
) {
  const [isPressed, setIsPressed] = useState(false);
  const isPressedRef = useRef(false);
  const activeTouchIdRef = useRef<number | null>(null);
  const mouseDownRef = useRef(false);
  const keyboardDownRef = useRef(false);
  const onPressDownRef = useRef(onPressDown);
  const onPressUpRef = useRef(onPressUp);
  onPressDownRef.current = onPressDown;
  onPressUpRef.current = onPressUp;

  const pressDown = useCallback(() => {
    if (isPressedRef.current) return;
    isPressedRef.current = true;
    setIsPressed(true);
    onPressDownRef.current();
  }, []);

  const releaseUp = useCallback(() => {
    if (!isPressedRef.current) return;
    isPressedRef.current = false;
    setIsPressed(false);
    onPressUpRef.current();
  }, []);

  const releaseAllInputs = useCallback(() => {
    activeTouchIdRef.current = null;
    mouseDownRef.current = false;
    keyboardDownRef.current = false;
    releaseUp();
  }, [releaseUp]);

  useEffect(() => {
    const pad = padRef.current;
    if (!pad) return;

    const handleTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      acousticEngine.unlockFromGesture();
      if (activeTouchIdRef.current !== null || e.changedTouches.length === 0) return;
      activeTouchIdRef.current = e.changedTouches[0].identifier;
      mouseDownRef.current = false;
      pressDown();
    };

    const handleTouchEnd = (e: TouchEvent) => {
      const trackedId = activeTouchIdRef.current;
      if (trackedId === null) return;
      const endedTracked =
        e.touches.length === 0 ||
        Array.from(e.changedTouches).some((t) => t.identifier === trackedId);
      if (!endedTracked) return;
      activeTouchIdRef.current = null;
      if (!mouseDownRef.current && !keyboardDownRef.current) releaseUp();
    };

    const handleMouseUp = (e: MouseEvent) => {
      if (e.button !== 0 || !mouseDownRef.current) return;
      mouseDownRef.current = false;
      if (activeTouchIdRef.current === null && !keyboardDownRef.current) releaseUp();
    };

    const handleBlurOrHide = () => {
      if (isPressedRef.current) releaseAllInputs();
    };

    pad.addEventListener('touchstart', handleTouchStart, { passive: false });
    window.addEventListener('touchend', handleTouchEnd, { capture: true, passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { capture: true, passive: true });
    window.addEventListener('mouseup', handleMouseUp, { capture: true, passive: true });
    window.addEventListener('blur', handleBlurOrHide);
    document.addEventListener('visibilitychange', handleBlurOrHide);

    return () => {
      pad.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd, { capture: true });
      window.removeEventListener('touchcancel', handleTouchEnd, { capture: true });
      window.removeEventListener('mouseup', handleMouseUp, { capture: true });
      window.removeEventListener('blur', handleBlurOrHide);
      document.removeEventListener('visibilitychange', handleBlurOrHide);
      activeTouchIdRef.current = null;
      mouseDownRef.current = false;
      keyboardDownRef.current = false;
      if (isPressedRef.current) {
        isPressedRef.current = false;
        onPressUpRef.current();
      }
    };
  }, [padRef, pressDown, releaseAllInputs, releaseUp]);

  const handleMouseDown = useCallback((e: ReactMouseEvent<HTMLElement>) => {
    if (e.button !== 0 || activeTouchIdRef.current !== null) return;
    e.preventDefault();
    acousticEngine.unlockFromGesture();
    mouseDownRef.current = true;
    pressDown();
  }, [pressDown]);

  const handleKeyDown = useCallback((e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (!e.repeat && !keyboardDownRef.current) {
      keyboardDownRef.current = true;
      pressDown();
    }
  }, [pressDown]);

  const handleKeyUp = useCallback((e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (keyboardDownRef.current) {
      keyboardDownRef.current = false;
      if (activeTouchIdRef.current === null && !mouseDownRef.current) releaseUp();
    }
  }, [releaseUp]);

  return {
    isPressed,
    handleMouseDown,
    handleKeyDown,
    handleKeyUp,
    releaseAllInputs,
  };
}
