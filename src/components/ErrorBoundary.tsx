import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
  message: string;
}

/**
 * Prevents WebGL or Three.js runtime errors from blanking the entire UI.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('3D Scene ErrorBoundary caught:', error, info);
  }

  private handleReload = () => {
    this.setState({ hasError: false, message: '' });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="error-fallback" role="alert">
          <div className="error-fallback__card">
            <span className="eyebrow">RENDER FALLBACK</span>
            <h2>{this.props.fallbackTitle ?? '3D Viewport Unavailable'}</h2>
            <p>{this.state.message}</p>
            <button type="button" className="btn btn--primary" onClick={this.handleReload}>
              Retry Scene
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
