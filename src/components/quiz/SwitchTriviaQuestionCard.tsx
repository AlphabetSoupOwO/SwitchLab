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
    <div className="p-4 rounded-xl bg-canvas border border-line space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <p className="text-sm font-semibold text-ink leading-snug">{question.prompt}</p>
        {!multiClip && question.audioClips[0] && (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onPlayClip(question.audioClips[0], 'key')}
              className="h-8 px-3 text-xs font-medium rounded-lg border border-line-strong bg-surface text-ink hover:border-amber-mid flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Play className="w-3 h-3 shrink-0" fill="currentColor" /> Keystroke
            </button>
            <button
              type="button"
              onClick={() => onPlayClip(question.audioClips[0], 'burst')}
              className="h-8 px-3 text-xs font-medium rounded-lg border border-line bg-surface text-ink-2 hover:text-ink hover:border-line-strong flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <AudioLines className="w-3 h-3 shrink-0" /> Burst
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
                className={`p-2.5 rounded-lg border transition-colors flex items-center justify-between gap-2 ${
                  isPlaying ? 'border-amber-accent bg-surface-active' : 'border-line bg-surface'
                }`}
              >
                <span className="text-xs font-semibold text-ink">{clip.label}</span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onPlayClip(clip, 'key')}
                    title={`Play ${clip.label} single stroke`}
                    className="h-7 px-2 text-[11px] font-medium rounded-md border border-line-strong bg-canvas text-ink hover:border-amber-mid flex items-center gap-1 transition-colors"
                  >
                    <Play className="w-2.5 h-2.5 shrink-0" fill="currentColor" /> Hit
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
                    className="h-7 px-2 text-[11px] font-medium rounded-md border border-line bg-canvas text-muted hover:text-ink hover:border-line-strong flex items-center gap-1 transition-colors"
                  >
                    <AudioLines className="w-2.5 h-2.5 shrink-0" /> {clip.keyRole === 'space' ? 'Space' : 'Burst'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {question.clues.map((c) => (
          <div key={c.label} className="p-2.5 rounded-lg border border-line-soft bg-surface space-y-0.5">
            <div className="text-[11px] text-subtle">{c.label}</div>
            <div className="text-xs font-medium text-ink-2 leading-snug">{c.value}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        {!hintOpen ? (
          <button
            type="button"
            disabled={hintsLeft <= 0 || isAnswered}
            onClick={onUseHint}
            className="h-8 px-3 text-xs font-medium rounded-lg border border-line bg-surface text-muted hover:text-ink hover:border-line-strong disabled:opacity-40 flex items-center gap-1.5 transition-colors"
          >
            <Eye className="w-3.5 h-3.5 shrink-0" /> Hint ({hintsLeft} left)
          </button>
        ) : (
          <div className="px-3 py-2 rounded-lg border border-line-strong bg-surface-active text-xs text-ink-2 leading-relaxed">
            <strong className="text-amber-tint font-medium">Hint:</strong> {question.hintText}
          </div>
        )}
      </div>
    </div>
  );
}
