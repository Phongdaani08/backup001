'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    // Update state so the next render will show the fallback UI.
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an unhandled error:', error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen w-full items-center justify-center bg-[#f8fafc] p-6 select-none">
          <div 
            className="w-full max-w-[520px] rounded-2xl border border-slate-100 bg-white p-8 shadow-[0_8px_30px_rgb(0,0,0,0.03)] text-center"
            style={{ fontFamily: 'var(--font-sans, Arial, Helvetica, sans-serif)' }}
          >
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-rose-50 text-rose-500">
              <svg 
                xmlns="http://www.w3.org/2000/svg" 
                fill="none" 
                viewBox="0 0 24 24" 
                strokeWidth={2} 
                stroke="currentColor" 
                className="h-8 w-8"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" 
                />
              </svg>
            </div>
            
            <h1 className="text-2xl font-bold tracking-tight text-[#0c1f38] mb-3">
              Something went wrong
            </h1>
            
            <p className="text-sm text-slate-500 mb-8 max-w-sm mx-auto leading-relaxed">
              An unexpected error occurred while loading this view. Our team has been notified.
            </p>

            {this.state.error?.message && (
              <div className="mb-6 rounded-lg bg-slate-50 p-3 text-left font-mono text-[11px] text-slate-600 break-all border border-slate-100">
                <strong>Error:</strong> {this.state.error.message}
              </div>
            )}

            <button
              onClick={this.handleReload}
              className="w-full h-11 bg-[#051b34] hover:bg-[#082544] text-white font-semibold rounded-lg transition-colors duration-200 cursor-pointer text-sm"
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
export default ErrorBoundary;
