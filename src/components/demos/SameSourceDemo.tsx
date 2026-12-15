import { Pause, Play, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useIsDarkTheme } from '../../hooks/useThemeMode';
import { playDemoWithMods } from './demoAudio';
import { useDemoAutoPlay } from './useDemoAutoPlay';

const SWITCH_A_ID = 'cherry-mx-black-hyperglide';
const SWITCH_B_ID = 'gateron-oil-king';
const MATCHED_RIG = { caseFoam: 75, plateMaterial: 'polycarbonate' as const, mountStyle: 'gasket' as const, peFoam: 25 };
const MIXED_RIG_B = { caseFoam: 0, plateMaterial: 'brass' as const, mountStyle: 'tray' as const, peFoam: 0, tapeMod: 0 };

export function SameSourceDemo() {
  const [manualMatched, setManualMatched] = useState(true);
  const [playingSlot, setPlayingSlot] = useState<'A' | 'B' | null>(null);
  const timersRef = useRef<number[]>([]);
  const { autoState, autoIndex, phase, stopAuto, toggleAuto } = useDemoAutoPlay(2, 2600, 1400);
  const matched = autoState ? autoIndex === 1 : manualMatched;
  const isDark = useIsDarkTheme();

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const playSingleSlot = (slot: 'A' | 'B', isMatched = matched) => {
    clearTimers();
    setPlayingSlot(slot);
    if (slot === 'A') {
      playDemoWithMods(MATCHED_RIG, SWITCH_A_ID);
    } else {
      playDemoWithMods(isMatched ? MATCHED_RIG : MIXED_RIG_B, SWITCH_B_ID);
    }
    const doneId = window.setTimeout(() => setPlayingSlot(null), 320);
    timersRef.current.push(doneId);
  };

  const playAbComparison = (isMatched = matched) => {
    clearTimers();
    setPlayingSlot('A');
    playDemoWithMods(MATCHED_RIG, SWITCH_A_ID);
    const t1 = window.setTimeout(() => {
      setPlayingSlot('B');
      playDemoWithMods(isMatched ? MATCHED_RIG : MIXED_RIG_B, SWITCH_B_ID);
    }, 520);
    const t2 = window.setTimeout(() => setPlayingSlot(null), 920);
    timersRef.current.push(t1, t2);
  };

  const cyan = isDark ? '#06B6D4' : '#0E7490';
  const amber = isDark ? '#F59E0B' : '#B45309';
  const rose = isDark ? '#FB7185' : '#BE123C';
  const emerald = isDark ? '#34D399' : '#047857';
  const pulse = Math.sin(phase * Math.PI * 2);

  return (
    <div className="space-y-3 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-xs font-semibold text-ink">Why Same-Provider Matching Matters</span>
          <button
            type="button"
            onClick={toggleAuto}
            className={`px-2 py-0.5 text-[11px] font-medium rounded border flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
              autoState
                ? 'border-indigo-accent/40 bg-indigo-soft text-indigo-accent'
                : 'border-line bg-canvas text-muted hover:text-ink'
            }`}
          >
            {autoState ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {autoState ? 'Auto-Demo' : 'Play Loop'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-0.5 rounded bg-canvas border border-line max-w-full">
          <button
            type="button"
            onClick={() => {
              stopAuto();
              setManualMatched(false);
              playAbComparison(false);
            }}
            className={`px-2.5 py-1 text-xs rounded whitespace-nowrap transition-colors ${!matched ? 'bg-rose-soft text-rose-accent font-semibold' : 'text-muted hover:text-ink'}`}
          >
            Mixed Sources
          </button>
          <button
            type="button"
            onClick={() => {
              stopAuto();
              setManualMatched(true);
              playAbComparison(true);
            }}
            className={`px-2.5 py-1 text-xs rounded whitespace-nowrap transition-colors ${matched ? 'bg-[#0E7490] dark:bg-[#06B6D4] text-[#FAF8F5] dark:text-[#0B0D10] font-semibold' : 'text-muted hover:text-ink'}`}
          >
            Matched Source
          </button>
        </div>
      </div>

      <div className="bg-canvas border border-line rounded-md p-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs min-w-0">
        <div className={`p-2.5 rounded bg-surface border space-y-1.5 min-w-0 transition-colors ${playingSlot === 'A' ? 'border-[#F59E0B] ring-1 ring-[#F59E0B]/40' : 'border-line'}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <span className="font-mono font-semibold text-amber-accent truncate">Switch A · MX Black</span>
            <button
              type="button"
              onClick={() => { stopAuto(); playSingleSlot('A'); }}
              className="px-2 py-0.5 text-[11px] font-medium rounded border border-line-strong bg-canvas text-ink-2 hover:border-[#F59E0B] flex items-center gap-1 whitespace-nowrap"
            >
              <Volume2 className="w-3 h-3 text-amber-accent" />
              Hear A
            </button>
          </div>
          <svg viewBox="0 0 140 34" className="w-full h-8">
            <path d={`M4 17 Q24 ${6 + pulse * 6} 44 17 T84 17 T124 17 L136 17`} fill="none" stroke={amber} strokeWidth="2" />
          </svg>
          <div className="text-ink-3">Mic: Neumann Overhead · PC Plate</div>
        </div>

        <div className={`p-2.5 rounded bg-surface border space-y-1.5 min-w-0 transition-colors ${
          playingSlot === 'B'
            ? matched ? 'border-[#06B6D4] ring-1 ring-[#06B6D4]/40' : 'border-[#E11D48] ring-1 ring-[#E11D48]/40'
            : matched ? 'border-[#0891B2]/40' : 'border-[#E11D48]/40'
        }`}>
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <span className="font-mono font-semibold truncate" style={{ color: matched ? emerald : rose }}>Switch B · Oil King</span>
            <button
              type="button"
              onClick={() => { stopAuto(); playSingleSlot('B'); }}
              className="px-2 py-0.5 text-[11px] font-medium rounded border border-line-strong bg-canvas text-ink-2 hover:border-[#06B6D4] flex items-center gap-1 whitespace-nowrap"
            >
              <Volume2 className="w-3 h-3" style={{ color: matched ? cyan : rose }} />
              Hear B
            </button>
          </div>
          <svg viewBox="0 0 140 34" className="w-full h-8">
            {matched ? (
              <path d={`M4 17 Q24 ${6 + pulse * 6} 44 17 T84 17 T124 17 L136 17`} fill="none" stroke={cyan} strokeWidth="2" />
            ) : (
              <path d={`M4 17 L16 ${4 - pulse * 5} L28 30 L42 ${5 + pulse * 5} L58 29 L72 6 L88 28 L104 8 L120 26 L136 17`} fill="none" stroke={rose} strokeWidth="2" />
            )}
          </svg>
          <div className="text-ink-3">{matched ? 'Aligned Rig: Overhead · PC Plate' : 'Mismatched: Close Mic · Hollow Brass'}</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted min-w-0">
        <span className="w-full sm:w-auto sm:flex-1 min-w-0">
          {matched
            ? 'Hear MX Black (A) then Oil King (B) on the exact same PC rig—only the true switch difference stands out.'
            : 'Hear MX Black (A) on a soft PC rig vs Oil King (B) on a hollow brass rig—mismatched hardware masks the switch.'}
        </span>
        <button
          type="button"
          onClick={() => { stopAuto(); playAbComparison(); }}
          className="px-3 py-1.5 rounded bg-panel border border-line-strong text-cyan-accent hover:border-cyan-accent flex items-center gap-1.5 shrink-0 font-medium whitespace-nowrap"
        >
          <Volume2 className="w-3.5 h-3.5" />
          {playingSlot ? `Playing ${playingSlot}...` : 'Hear A vs B Example'}
        </button>
      </div>
    </div>
  );
}
