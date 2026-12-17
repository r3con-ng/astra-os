import { Component, Fragment } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
  appName?: string;
}

interface State {
  hasError: boolean;
  message: string;
  resetKey: number;
}

/**
 * App-level crash isolation: one failed app renders a retry panel inside its
 * own window while the rest of the desktop keeps running.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '', resetKey: 0 };

  static getDerivedStateFromError(error: unknown): Partial<State> {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Unexpected error',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[Astra] App error boundary caught an error', error, info.componentStack);
  }

  retry = () => {
    this.setState((prev) => ({ hasError: false, message: '', resetKey: prev.resetKey + 1 }));
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="app-crash" role="alert">
          <span className="app-crash-icon">
            <AlertTriangle size={24} aria-hidden="true" />
          </span>
          <h3>{this.props.appName ?? 'This app'} hit a snag</h3>
          <p>The rest of the desktop is unaffected. You can retry, or close this window and reopen it.</p>
          <code className="app-crash-detail">{this.state.message}</code>
          <button type="button" className="btn-soft" onClick={this.retry}>
            <RotateCcw size={15} aria-hidden="true" /> Retry
          </button>
        </div>
      );
    }
    return <Fragment key={this.state.resetKey}>{this.props.children}</Fragment>;
  }
}
