import { AlertTriangle, CheckCircle2, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { playDemoWithMods } from './demoAudio';
import { buildOscilloscopePath } from './demoPhysics';
import { DemoSegmentButton, DemoSegmentGroup, DemoShell } from './DemoShell';
import { useDemoPalette } from './demoTheme';
import { useDemoAutoPlay } from './useDemoAutoPlay';

const SWITCH_A_ID = 'cherry-mx-black-hyperglide';
const SWITCH_B_ID = 'gateron-oil-king';
const MATCHED_RIG = { caseFoam: 75, plateMaterial: 'polycarbonate' as const, mountStyle: 'gasket' as const, peFoam: 25 };
const MIXED_RIG_B = { caseFoam: 0, plateMaterial: 'brass' as const, mountStyle: 'tray' as const, peFoam: 0, tapeMod: 0 };

export function SameSourceDemo() {
  const [manualMatched, setManualMatched] = useState(true);
  const [playingSlot, setPlayingSlot] = useState<'A' | 'B' | null>(null);
  const timersRef = useRef<number[]>([]);
  const { autoState, autoIndex, phase, stopAuto, toggleAuto } = useDemoAutoPlay(2, 2100, 1050);
  const matched = autoState ? autoIndex === 1 : manualMatched;
  const p = useDemoPalette();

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
    const doneId = window.setTimeout(() => setPlayingSlot(null), 360);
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
    const t2 = window.setTimeout(() => setPlayingSlot(null), 940);
    timersRef.current.push(t1, t2);
  };

  const waveA = buildOscilloscopePath(6, 174, 24, phase * 1.4, 0.08, 12, 34);
  const waveB = buildOscilloscopePath(6, 174, 24, phase * 1.4 + 0.15, matched ? 0.08 : 0.9, matched ? 12 : 17, 34);

  return (
    <div className="space-y-3 min-w-0">
    <DemoShell
      title="Same-Source Matching"
      subtitle="Why comparing two switches on identical mics and plates reveals real differences"
      autoState={autoState}
      onToggleAuto={toggleAuto}
      stageTagLeft={matched ? 'MATCHED RIG · FAIR A/B TEST' : 'MIXED RIGS · CONFOUNDED AUDIO'}
      stageTagRight={matched ? 'VERIFIED PARITY' : 'HARDWARE BIAS'}
      controls={
        <DemoSegmentGroup>
          <DemoSegmentButton
            active={!matched}
            danger
            onClick={() => {
              stopAuto();
              setManualMatched(false);
              playAbComparison(false);
            }}
          >
            Mixed Sources
          </DemoSegmentButton>
          <DemoSegmentButton
            active={matched}
            onClick={() => {
              stopAuto();
              setManualMatched(true);
              playAbComparison(true);
            }}
          >
            Matched Source
          </DemoSegmentButton>
        </DemoSegmentGroup>
      }
      stageChildren={
        <div className="w-full h-full grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch content-center min-w-0 px-1">
          {/* Rig A */}
          <div
            className={`p-3 rounded-xl bg-surface border flex flex-col justify-between gap-2 transition-colors min-w-0 ${
              playingSlot === 'A' ? 'border-amber-accent ring-1 ring-amber-mid' : 'border-line'
            }`}
          >
            <div className="flex items-center justify-between gap-2 min-w-0">
              <div className="min-w-0">
                <div className="font-mono text-xs font-bold text-amber-accent truncate">A · Cherry MX Black</div>
                <div className="text-[11px] text-muted truncate">Overhead mic · Gasket PC plate</div>
              </div>
              <button
                type="button"
                onClick={() => { stopAuto(); playSingleSlot('A'); }}
                className="px-2.5 py-1 text-[11px] font-medium rounded-lg border border-line-strong bg-canvas text-ink-2 hover:border-amber-accent flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
              >
                <Volume2 className="w-3 h-3 text-amber-accent shrink-0" />
                Hear A
              </button>
            </div>

            <div className="rounded-lg bg-canvas border border-line-soft px-2 py-1.5">
              <svg viewBox="0 0 180 48" className="w-full h-11" aria-hidden="true">
                <line x1="4" y1="24" x2="176" y2="24" stroke={p.housingEdge} strokeWidth="0.8" strokeDasharray="2 3" />
                <path d={waveA} fill="none" stroke={p.accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>

            <div className="flex items-center gap-1.5 font-mono text-[10.5px] text-ink-3">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-accent shrink-0" />
              <span>Reference Rig · Case Foam 75%</span>
            </div>
          </div>

          {/* Rig B */}
          <div
            className={`p-3 rounded-xl bg-surface border flex flex-col justify-between gap-2 transition-colors min-w-0 ${
              playingSlot === 'B'
                ? matched ? 'border-amber-accent ring-1 ring-amber-mid' : 'border-rose-accent ring-1 ring-rose-accent/40'
                : matched ? 'border-amber-mid/60' : 'border-rose-accent/45'
            }`}
          >
            <div className="flex items-center justify-between gap-2 min-w-0">
              <div className="min-w-0">
                <div className={`font-mono text-xs font-bold truncate ${matched ? 'text-amber-tint' : 'text-rose-accent'}`}>
                  B · Gateron Oil King
                </div>
                <div className="text-[11px] text-muted truncate">
                  {matched ? 'Overhead mic · Gasket PC plate' : 'Close mic · Hollow tray brass'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => { stopAuto(); playSingleSlot('B'); }}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border bg-canvas flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                  matched
                    ? 'border-line-strong text-ink-2 hover:border-amber-accent'
                    : 'border-rose-accent/40 text-rose-accent hover:border-rose-accent'
                }`}
              >
                <Volume2 className={`w-3 h-3 shrink-0 ${matched ? 'text-amber-accent' : 'text-rose-accent'}`} />
                Hear B
              </button>
            </div>

            <div className={`rounded-lg border px-2 py-1.5 ${matched ? 'bg-canvas border-line-soft' : 'bg-rose-soft/35 border-rose-accent/25'}`}>
              <svg viewBox="0 0 180 48" className="w-full h-11" aria-hidden="true">
                <line x1="4" y1="24" x2="176" y2="24" stroke={matched ? p.housingEdge : p.danger} strokeOpacity={matched ? 1 : 0.35} strokeWidth="0.8" strokeDasharray="2 3" />
                <path d={waveB} fill="none" stroke={matched ? p.accent : p.danger} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>

            <div className={`flex items-center gap-1.5 font-mono text-[10.5px] ${matched ? 'text-ink-3' : 'text-rose-accent'}`}>
              {matched ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-accent shrink-0" />
                  <span>Matched Rig · Case Foam 75%</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-accent shrink-0" />
                  <span>Mismatched Rig · Hollow 0% Foam</span>
                </>
              )}
            </div>
          </div>
        </div>
      }
      stageClassName="min-h-[256px] sm:h-[228px]"
      description={
        matched
          ? 'Both switches share the exact same board, mic distance, and plate—so the subtle difference you hear comes purely from the switch itself.'
          : 'Mismatched microphones and hollow brass plates overwhelm the switch character, making accurate side-by-side comparisons impossible.'
      }
      metricBadge={matched ? 'Comparison parity: Matched hardware & mic distance' : 'Comparison warning: Different board acoustics mask the switch'}
      audioLabel={playingSlot ? `Playing ${playingSlot}...` : 'Hear A vs B'}
      onPlayAudio={() => { stopAuto(); playAbComparison(); }}
    />
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px] leading-snug min-w-0">
      <div className="p-2.5 rounded-lg bg-canvas border border-line-soft space-y-0.5 min-w-0">
        <div className="font-mono text-[10px] font-semibold text-ink-2">Scraped Audio</div>
        <p className="text-muted">Shared single-rig mic &amp; board WAV recording. Best for real A/B comparisons, though rigs are non-lab.</p>
      </div>
      <div className="p-2.5 rounded-lg bg-canvas border border-line-soft space-y-0.5 min-w-0">
        <div className="font-mono text-[10px] font-semibold text-ink-2">Curated Ref</div>
        <p className="text-muted">Curated spec reference: no raw WAV attached, so playback uses SwitchLab Physical DSP. Different archives (e.g., SwitchDB vs. Keybumps) count separately.</p>
      </div>
      <div className="p-2.5 rounded-lg bg-canvas border border-line-soft space-y-0.5 min-w-0">
        <div className="font-mono text-[10px] font-semibold text-amber-tint">DSP · No WAV</div>
        <p className="text-muted">SwitchLab Physical DSP is an engine fallback used when no shared WAV rig exists—not a mismatched recording archive.</p>
      </div>
    </div>
    </div>
  );
}
