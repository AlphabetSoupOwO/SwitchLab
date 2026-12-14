import { AudioLines, Eye, Play } from 'lucide-react';
import { acousticEngine } from '../../audio/acousticEngine';
import type { SwitchTriviaQuestion, TriviaAudioClip } from '../../utils/switchTriviaAudio';

interface SwitchTriviaQuestionCardProps {
  question: SwitchTriviaQuestion;
  playingClipId: string | null;
  hintsLeft: number;
  hintOpen: boolean;
  isAnswered: boolean;
  onPlayClip: (clip: TriviaAudioClip, mode: 'key' | 'burst') => void;
  onUseHint: () => void;
}

export function SwitchTriviaQuestionCard({
  question, playingClipId, hintsLeft, hintOpen, isAnswered, onPlayClip, onUseHint,
}: SwitchTriviaQuestionCardProps) {
  const multiClip = question.audioClips.length > 1;

  return (
    <div className="p-4 rounded-lg bg-canvas border border-line space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm font-semibold text-ink">{question.prompt}</p>
        {!multiClip && question.audioClips[0] && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onPlayClip(question.audioClips[0], 'key')}
              className="px-3 py-1.5 min-h-[38px] sm:min-h-0 text-xs font-semibold rounded border border-[#F59E0B]/60 bg-amber-soft text-amber-tint flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5" fill="currentColor" /> Keystroke
            </button>
            <button
              type="button"
              onClick={() => onPlayClip(question.audioClips[0], 'burst')}
              className="px-3 py-1.5 min-h-[38px] sm:min-h-0 text-xs font-semibold rounded border border-[#06B6D4]/55 bg-cyan-soft text-cyan-tint flex items-center gap-1.5"
            >
              <AudioLines className="w-3.5 h-3.5 text-cyan-accent" /> Burst
            </button>
          </div>
        )}
      </div>

      {multiClip && (
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${question.audioClips.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-2.5`}>
          {question.audioClips.map((clip) => {
            const isPlaying = playingClipId === clip.id;
            return (
              <div
                key={clip.id}
                className={`p-2.5 rounded-md border transition-colors flex items-center justify-between gap-2 ${
                  isPlaying ? 'border-[#06B6D4] bg-[#06B6D4]/12' : 'border-line bg-surface'
                }`}
              >
                <span className="text-xs font-bold text-ink">{clip.label}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onPlayClip(clip, 'key')}
                    title={`Play ${clip.label} single stroke`}
                    className="px-2.5 py-1.5 min-h-[34px] sm:min-h-0 text-[11px] font-semibold rounded border border-[#F59E0B]/55 bg-amber-soft text-amber-tint flex items-center gap-1"
                  >
                    <Play className="w-3 h-3" fill="currentColor" /> Hit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (clip.keyRole === 'space') {
                        acousticEngine.playAuditionCycle(clip.sw, clip.mods, clip.sw.providers[0], 'space');
                      } else {
                        onPlayClip(clip, 'burst');
                      }
                    }}
                    title={`Play ${clip.label} burst`}
                    className="px-2.5 py-1.5 min-h-[34px] sm:min-h-0 text-[11px] font-semibold rounded border border-[#06B6D4]/55 bg-cyan-soft text-cyan-tint flex items-center gap-1"
                  >
                    <AudioLines className="w-3 h-3 text-cyan-accent" /> {clip.keyRole === 'space' ? 'Space' : 'Burst'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {question.clues.map((c) => (
          <div key={c.label} className="p-2.5 rounded border border-line-soft bg-surface">
            <div className="text-[10px] font-mono uppercase text-subtle">{c.label}</div>
            <div className="text-xs font-semibold text-ink capitalize mt-0.5">{c.value}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        {!hintOpen ? (
          <button
            type="button"
            disabled={hintsLeft <= 0 || isAnswered}
            onClick={onUseHint}
            className="px-3 py-1.5 text-xs font-semibold rounded border border-line-strong bg-surface text-cyan-accent hover:border-[#06B6D4] disabled:opacity-40 flex items-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5" /> Use Hint ({hintsLeft} left)
          </button>
        ) : (
          <div className="px-3 py-2 rounded border border-[#06B6D4]/45 bg-cyan-soft/50 text-xs text-ink-2">
            <strong className="text-cyan-accent">Hint:</strong> {question.hintText}
          </div>
        )}
      </div>
    </div>
  );
}
