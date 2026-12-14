import type { KeyRole } from '../audio/acousticEngine';
import { PROMPT_CATEGORIES, TYPING_PASSAGES, getPassagesByCategory, type PromptCategory, type TypingPassage } from './typingPrompts';

export { PROMPT_CATEGORIES, TYPING_PASSAGES, getPassagesByCategory, type PromptCategory, type TypingPassage };
export const SAMPLE_PROMPTS = TYPING_PASSAGES.map((p) => p.text);

export interface KeyDef {
  code: string;
  label: string;
  width?: string;
  role: KeyRole;
}

export const KEY_ROWS: KeyDef[][] = [
  [
    { code: 'KeyQ', label: 'Q', role: 'alpha' },
    { code: 'KeyW', label: 'W', role: 'alpha' },
    { code: 'KeyE', label: 'E', role: 'alpha' },
    { code: 'KeyR', label: 'R', role: 'alpha' },
    { code: 'KeyT', label: 'T', role: 'alpha' },
    { code: 'KeyY', label: 'Y', role: 'alpha' },
    { code: 'KeyU', label: 'U', role: 'alpha' },
    { code: 'KeyI', label: 'I', role: 'alpha' },
    { code: 'KeyO', label: 'O', role: 'alpha' },
    { code: 'KeyP', label: 'P', role: 'alpha' },
    { code: 'Backspace', label: 'Bksp', width: 'md:w-16', role: 'modifier' },
  ],
  [
    { code: 'KeyA', label: 'A', role: 'alpha' },
    { code: 'KeyS', label: 'S', role: 'alpha' },
    { code: 'KeyD', label: 'D', role: 'alpha' },
    { code: 'KeyF', label: 'F', role: 'alpha' },
    { code: 'KeyG', label: 'G', role: 'alpha' },
    { code: 'KeyH', label: 'H', role: 'alpha' },
    { code: 'KeyJ', label: 'J', role: 'alpha' },
    { code: 'KeyK', label: 'K', role: 'alpha' },
    { code: 'KeyL', label: 'L', role: 'alpha' },
    { code: 'Enter', label: 'Enter', width: 'md:w-20', role: 'modifier' },
  ],
  [
    { code: 'ShiftLeft', label: 'Shift', width: 'md:w-20', role: 'modifier' },
    { code: 'KeyZ', label: 'Z', role: 'alpha' },
    { code: 'KeyX', label: 'X', role: 'alpha' },
    { code: 'KeyC', label: 'C', role: 'alpha' },
    { code: 'KeyV', label: 'V', role: 'alpha' },
    { code: 'KeyB', label: 'B', role: 'alpha' },
    { code: 'KeyN', label: 'N', role: 'alpha' },
    { code: 'KeyM', label: 'M', role: 'alpha' },
    { code: 'Space', label: 'Spacebar (6.25u)', width: 'md:w-56', role: 'space' },
  ],
];

const LEFT_HAND_CHARS = new Set('qwertasdfgzxcvb12345'.split(''));

export function isLeftHandChar(ch: string): boolean {
  return LEFT_HAND_CHARS.has(ch.toLowerCase());
}

export function getKeyCodeForChar(ch: string): string {
  if (ch === ' ') return 'Space';
  if (/^[a-zA-Z]$/.test(ch)) return `Key${ch.toUpperCase()}`;
  if (ch === '\n') return 'Enter';
  if (ch === ',' || ch === '<') return 'KeyM';
  if (ch === '.' || ch === '>') return 'KeyL';
  if (ch === ';' || ch === ':') return 'KeyL';
  if (ch === "'" || ch === '"' || ch === '’') return 'KeyK';
  if (ch === '-' || ch === '/') return 'KeyP';
  return 'KeyJ';
}

export function getRoleForCode(code: string): KeyRole {
  if (code === 'Space') return 'space';
  if (code.includes('Shift') || code === 'Enter' || code === 'Backspace' || code === 'Tab') return 'modifier';
  return 'alpha';
}
