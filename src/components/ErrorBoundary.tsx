import React from 'react';
import { AlertTriangle, RefreshCw, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode; onResetState?: () => void },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode; onResetState?: () => void }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('Launchpad ErrorBoundary caught error:', error.message);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#070B1A] p-6 text-white">
          <div className="w-full max-w-md rounded-3xl border border-rose-500/30 bg-slate-900/90 p-7 text-center space-y-4 shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h1 className="font-display text-xl font-bold">Something drifted off course</h1>
            <p className="text-xs leading-relaxed text-slate-300">
              Launchpad encountered an unexpected view error. Reloading restores your saved workspace safely.
            </p>
            <div className="flex flex-wrap justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 text-xs font-semibold text-white hover:bg-cyan-400 transition"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reload Launchpad</span>
              </button>
              {this.props.onResetState && (
                <button
                  type="button"
                  onClick={() => {
                    this.props.onResetState?.();
                    this.setState({ hasError: false });
                  }}
                  className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-semibold text-slate-200 hover:bg-white/10 transition"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset Local Cache</span>
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
