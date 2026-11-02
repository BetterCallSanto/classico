import React from 'react';
import { AlertCircle, RefreshCw, Home } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Classico Uncaught Application Error:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleReset = () => {
    try {
      localStorage.removeItem('classico_fallback_session');
      localStorage.removeItem('classico_user_avatar');
    } catch (e) {
      // ignore
    }
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#000000] text-white flex items-center justify-center p-6 selection:bg-white selection:text-black">
          <div className="w-full max-w-md bg-[#131315] border border-[#27272A] rounded-3xl p-6 sm:p-8 text-center shadow-2xl space-y-5 animate-fadeIn">
            <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 mx-auto flex items-center justify-center">
              <AlertCircle className="w-7 h-7" />
            </div>

            <div>
              <h2 className="text-xl font-black text-white tracking-tight mb-1">
                Something went wrong
              </h2>
              <p className="text-xs text-[#71717A] leading-relaxed">
                An unexpected error occurred while rendering the portal. You can safely reload the page or reset the local cache.
              </p>
            </div>

            {this.state.error?.message && (
              <div className="p-3 bg-[#1C1C1F] border border-[#2A2A2E] rounded-2xl text-[11px] text-rose-300 font-mono text-left overflow-x-auto max-h-28">
                {this.state.error.message}
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full btn-white py-2.5 text-xs font-bold flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reload App</span>
              </button>
              <button
                type="button"
                onClick={this.handleReset}
                className="w-full py-2.5 rounded-full bg-[#1C1C1F] hover:bg-[#25252A] text-xs font-bold text-[#A1A1AA] hover:text-white transition-colors flex items-center justify-center gap-2 border border-[#27272A]"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Reset & Sign In</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
