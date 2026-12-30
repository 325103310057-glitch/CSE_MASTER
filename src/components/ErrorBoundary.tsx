import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error) {
    console.error('CSE MASTER UI Boundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#07090F] text-[#E6E9F2] flex items-center justify-center p-6">
          <div className="max-w-md w-full border border-slate-800 bg-[#0D111A] rounded-2xl p-8">
            <h2 className="text-xl font-semibold text-white font-display">Something went wrong</h2>
            <p className="mt-2 text-sm text-slate-400">
              The interface encountered an unexpected problem. You can reload to restore your workspace.
            </p>
            <p className="mt-4 text-xs font-mono text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg p-3 break-words">
              {this.state.message}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-6 w-full py-2.5 px-4 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm font-medium text-white transition-colors"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
