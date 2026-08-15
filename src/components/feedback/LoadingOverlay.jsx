/**
 * LoadingOverlay Component - Full page loading overlay
 * Uses existing Spinner from ui/
 */

import React from 'react'
import { Spinner } from '../ui'

const LoadingOverlay = ({
  open = false,
  message = 'Loading...',
  variant = 'primary',
  size = 'lg',
  transparent = false,
  className = '',
  ...props
}) => {
  if (!open) return null

  return (
    <div
      className={`
        fixed inset-0 z-50 flex flex-col items-center justify-center
        ${transparent ? 'bg-transparent' : 'bg-background/80 backdrop-blur-sm'}
        animate-fade-in
        ${className}
      `}
      {...props}
    >
      <Spinner 
        size={size} 
        variant={variant}
        showLabel={true}
        label={message}
        className="mb-2"
      />
      {message && (
        <p className="text-sm text-muted mt-2">{message}</p>
      )}
    </div>
  )
}

// Inline loading overlay for sections
export const SectionLoading = ({ loading, children, message = 'Loading...' }) => {
  if (!loading) return children

  return (
    <div className="relative min-h-[200px]">
      <div className="absolute inset-0 flex items-center justify-center">
        <Spinner size="md" label={message} showLabel />
      </div>
      <div className="opacity-30 pointer-events-none">
        {children}
      </div>
    </div>
  )
}

// Button loading overlay
export const ButtonLoading = ({ loading, children }) => {
  if (!loading) return children

  return (
    <span className="inline-flex items-center gap-2">
      <Spinner size="sm" variant="current" />
      {children}
    </span>
  )
}

LoadingOverlay.displayName = 'LoadingOverlay'

export default LoadingOverlay