import React, { Component,type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
}

export class TweetErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(): State {
    // Update state so the next render will show the fallback UI.
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Uncaught Tweet error:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="p-4 border border-red-100 bg-red-50 text-red-600 rounded-lg text-xs text-center">
          <p className="font-semibold">Unable to load Tweet</p>
          <p className="text-[10px] mt-1 text-red-500">It may have been deleted, set to private, or blocked by an ad-blocker.</p>
        </div>
      );
    }

    return this.props.children;
  }
}