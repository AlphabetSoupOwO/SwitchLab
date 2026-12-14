import { useEffect, useRef } from 'react';
import type { KeyRole } from '../audio/acousticEngine';
import { getKeyCodeForChar, getRoleForCode, isLeftHandChar } from '../data/typingDeck';

interface UseAutoTypeDemoParams {
  autoTyping: boolean;
  typedText: string;
  promptText: string;
  startTime: number | null;
  onAdvancePrompt: () => void;
  onSentenceBoundary?: () => void;
  onSetTypedText: React.Dispatch<React.SetStateAction<string>>;
  onSetStartTime: (t: number) => void;
  onSetKeystrokes: React.Dispatch<React.SetStateAction<number>>;
  onSetPressedCodes: React.Dispatch<React.SetStateAction<Set<string>>>;
  onKeyDownSound: (role: KeyRole) => void;
  onKeyUpSound: (role: KeyRole) => void;
}

const FAST_LETTERS = new Set('etaoinshrl'.split(''));

function computeHumanDelayMs(prevCh: string, ch: string, idx: number): number {
  const wave = Math.sin(idx * 0.24) * 14 + Math.cos(idx * 0.09) * 10;
  const jitter = (Math.random() - 0.5) * 30;
  if (ch === ' ') {
    const breath = prevCh === ',' || prevCh === ';' ? 55 : Math.random() < 0.14 ? 65 : 0;
    return Math.max(92, Math.round(132 + wave * 0.6 + breath + jitter));
  }
  if (prevCh === '.' || prevCh === '!' || prevCh === '?') return Math.round(360 + Math.random() * 160);
  if (prevCh === ',' || prevCh === ';' || prevCh === ':') return Math.round(205 + Math.random() * 95);
  let base = 98;
  const lower = ch.toLowerCase();
  if (FAST_LETTERS.has(lower)) base -= 11;
  if (prevCh && /[a-zA-Z]/.test(prevCh) && /[a-zA-Z]/.test(ch)) {
    if (prevCh.toLowerCase() === lower) base += 22;
    else if (isLeftHandChar(prevCh) !== isLeftHandChar(ch)) base -= 17;
    else base += 9;
  }
  if (/^[A-Z]$/.test(ch)) base += 42;
  else if (!/^[a-zA-Z]$/.test(ch)) base += 48;
  return Math.max(54, Math.min(260, Math.round(base + wave + jitter)));
}

function computeHoldMs(role: KeyRole, delayMs: number): number {
  const cadenceScale = Math.min(1.25, Math.max(0.85, delayMs / 105));
  const base = role === 'space' ? 74 : role === 'modifier' ? 68 : 54;
  return Math.round((base + Math.random() * 20) * cadenceScale);
}

export function useAutoTypeDemo({
  autoTyping,
  typedText,
  promptText,
  startTime,
  onAdvancePrompt,
  onSentenceBoundary,
  onSetTypedText,
  onSetStartTime,
  onSetKeystrokes,
  onSetPressedCodes,
  onKeyDownSound,
  onKeyUpSound,
}: UseAutoTypeDemoParams) {
  const releaseTimersRef = useRef<Map<string, number>>(new Map());
  const wasAutoRef = useRef(false);
  const onKeyUpRef = useRef(onKeyUpSound);
  const onKeyDownRef = useRef(onKeyDownSound);
  const onAdvanceRef = useRef(onAdvancePrompt);
  const onSentenceRef = useRef(onSentenceBoundary);
  onKeyUpRef.current = onKeyUpSound;
  onKeyDownRef.current = onKeyDownSound;
  onAdvanceRef.current = onAdvancePrompt;
  onSentenceRef.current = onSentenceBoundary;

  useEffect(() => {
    if (!autoTyping) {
      if (wasAutoRef.current) {
        wasAutoRef.current = false;
        releaseTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
        releaseTimersRef.current.clear();
        onSetPressedCodes(new Set());
      }
      return;
    }
    wasAutoRef.current = true;

    const nextIdx = typedText.length;
    if (nextIdx >= promptText.length) {
      const pause = window.setTimeout(() => onAdvanceRef.current(), 920);
      return () => window.clearTimeout(pause);
    }

    const ch = promptText[nextIdx];
    const prevCh = nextIdx > 0 ? promptText[nextIdx - 1] : '';
    const code = getKeyCodeForChar(ch);
    const role = getRoleForCode(code);
    const needsShift = /^[A-Z]$/.test(ch);
    const delayMs = computeHumanDelayMs(prevCh, ch, nextIdx);
    const holdMs = computeHoldMs(role, delayMs);

    const strokeTimer = window.setTimeout(() => {
      if (!startTime) onSetStartTime(Date.now());
      onSetKeystrokes((k) => k + 1);
      onSetTypedText((prev) => prev + ch);

      const press = (keyCode: string, keyRole: KeyRole, durationMs: number) => {
        const existing = releaseTimersRef.current.get(keyCode);
        if (existing) window.clearTimeout(existing);
        onSetPressedCodes((prev) => new Set(prev).add(keyCode));
        const t = window.setTimeout(() => {
          releaseTimersRef.current.delete(keyCode);
          onSetPressedCodes((prev) => {
            if (!prev.has(keyCode)) return prev;
            const next = new Set(prev);
            next.delete(keyCode);
            return next;
          });
          onKeyUpRef.current(keyRole);
        }, durationMs);
        releaseTimersRef.current.set(keyCode, t);
      };

      if (needsShift) press('ShiftLeft', 'modifier', holdMs + 34);
      press(code, role, holdMs);
      onKeyDownRef.current(role);

      if ((ch === '.' || ch === '!' || ch === '?') && nextIdx < promptText.length - 4) {
        onSentenceRef.current?.();
      }
    }, delayMs);

    return () => window.clearTimeout(strokeTimer);
  }, [autoTyping, typedText, promptText, startTime, onSetTypedText, onSetStartTime, onSetKeystrokes, onSetPressedCodes]);

  useEffect(() => {
    const timers = releaseTimersRef.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    };
  }, []);
}
