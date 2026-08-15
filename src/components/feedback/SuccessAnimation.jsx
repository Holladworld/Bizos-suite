/**
 * ErrorBoundary Component - Catches and handles errors gracefully
 */

import React from 'react'
import { AlertTriangle, RefreshCw, Home } from 'lucide-react'
import { Button, Card } from '../ui'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo })
    
    // Log to error tracking service
    console.error('ErrorBoundary caught an error:', error, errorInfo)
    
    // You can send to Sentry or similar here
    // if (window.Sentry) {
    //   window.Sentry.captureException(error, { extra: errorInfo })
    // }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null, errorInfo: null })
    this.props.onRetry?.()
  }

  handleHome = () => {
    window.location.href = '/'
  }

  render() {
    const { hasError, error } = this.state
    const { children, fallback, showDetails = false } = this.props

    if (!hasError) {
      return children
    }

    // Custom fallback
    if (fallback) {
      return fallback
    }

    return (
      <div className="min-h-[400px] flex items-center justify-center p-8">
        <Card className="max-w-lg w-full p-8 text-center">
          <div className="w-16 h-16 bg-error-soft rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle size={28} className="text-error" />
          </div>
          
          <h2 className="text-xl font-bold text-ink mb-2">
            Something went wrong
          </h2>
          
          <p className="text-sm text-muted mb-6">
            We're sorry, but something unexpected happened. Our team has been notified.
          </p>

          {showDetails && error && (
            <div className="mb-6 p-4 bg-neutral-50 border border-neutral-200 rounded-lg text-left">
              <p className="text-xs font-mono text-neutral-600 break-all">
                {error.message || error.toString()}
              </p>
              {this.state.errorInfo && (
                <details className="mt-2">
                  <summary className="text-xs text-muted cursor-pointer">Stack trace</summary>
                  <pre className="text-[10px] font-mono text-neutral-500 mt-2 overflow-x-auto">
                    {this.state.errorInfo.componentStack}
                  </pre>
                </details>
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button
              variant="primary"
              onClick={this.handleRetry}
              icon={<RefreshCw size={16} />}
            >
              Try Again
            </Button>
            <Button
              variant="secondary"
              onClick={this.handleHome}
              icon={<Home size={16} />}
            >
              Go Home
            </Button>
          </div>
        </Card>
      </div>
    )
  }
}

// HOC for wrapping components with error boundary
export function withErrorBoundary(WrappedComponent, options = {}) {
  return function WithErrorBoundary(props) {
    return (
      <ErrorBoundary {...options}>
        <WrappedComponent {...props} />
      </ErrorBoundary>
    )
  }
}

export default ErrorBoundary