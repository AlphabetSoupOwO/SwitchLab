import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
}

export class StudioErrorBoundary extends Component<{ children: ReactNode }, State> {
  public state: State = { hasError: false };

  public static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('SwitchLab render boundary caught error:', error, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ hasError: false });
  };

  public render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="min-h-screen bg-canvas text-ink flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-surface border border-line rounded-lg p-6 space-y-4 text-center studio-card">
          <h1 className="text-lg font-bold text-ink">View Recovery</h1>
          <p className="text-sm text-muted leading-relaxed">
            A display glitch interrupted this studio view. Click below to restore your session without losing saved presets.
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="px-4 py-2 text-xs font-semibold rounded-md bg-[#B45309] dark:bg-[#F59E0B] text-[#FAF8F5] dark:text-[#0B0D10] hover:bg-[#9A4108] dark:hover:bg-[#FBBF24] inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restore Studio View
          </button>
        </div>
      </div>
    );
  }
}
