import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ErrorMessage } from './Feedback';
import { Button } from './Button';
import { brand } from '../../config/brand';

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[${brand.name}] Tool crashed:`, error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      const chunkFailed = /dynamically imported module|Loading chunk|Failed to fetch/i.test(this.state.error.message);
      return (
        <div className="card space-y-4 p-6">
          <ErrorMessage>
            {chunkFailed
              ? 'This tool could not be loaded. You may be offline, or the site was just updated.'
              : 'Something went wrong in this tool. Your data was not sent anywhere.'}
          </ErrorMessage>
          <Button onClick={() => (chunkFailed ? window.location.reload() : this.setState({ error: null }))}>
            {chunkFailed ? 'Reload page' : 'Try again'}
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
