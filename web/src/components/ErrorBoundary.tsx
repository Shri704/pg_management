import React from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';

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
    return {
      hasError: true,
      message: error?.message || 'Something unexpected happened.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('PG Mate recovered from UI error:', error, info);
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] pg-ambient-bg flex items-center justify-center p-5">
          <div className="w-full max-w-sm gform-card border-t-[6px] border-t-[#D1A450] p-6 text-center space-y-4 animate-scale-in">
            <div className="w-14 h-14 rounded-2xl bg-[#D1A450]/20 border border-[#D1A450]/45 text-[#F2D7A4] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-lg font-black text-[#FFF5E1]">PG Mate Recovered</h2>
              <p className="text-xs text-[#F2D7A4]/85 mt-1">
                A temporary issue occurred. Tap below to reload smoothly.
              </p>
            </div>
            <button
              onClick={this.handleReload}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs flex items-center justify-center gap-2 shadow-lg transition"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reload App</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
