/**
 * useNotification Hook - Enhanced notification management
 */

import { useCallback } from 'react'
import { useToast } from '../lib/ToastContext'

/**
 * useNotification - Enhanced toast with types and auto-dismiss
 */
export function useNotification() {
  const { toast: baseToast } = useToast()

  const showNotification = useCallback((message, type = 'info', options = {}) => {
    const { duration = 4000, position = 'bottom-right', action = null } = options

    // Use the base toast
    return baseToast(message, type, duration)
  }, [baseToast])

  const success = useCallback((message, options) => {
    return showNotification(message, 'success', options)
  }, [showNotification])

  const error = useCallback((message, options) => {
    return showNotification(message, 'error', options)
  }, [showNotification])

  const warning = useCallback((message, options) => {
    return showNotification(message, 'warning', options)
  }, [showNotification])

  const info = useCallback((message, options) => {
    return showNotification(message, 'info', options)
  }, [showNotification])

  // Promise-based notifications
  const promise = useCallback(async (promiseFn, { loading, success, error: errorMsg }) => {
    const loadingId = showNotification(loading, 'info', { duration: 0 })

    try {
      const result = await promiseFn()
      showNotification(success, 'success', { duration: 4000 })
      return result
    } catch (err) {
      showNotification(errorMsg || err?.message || 'Something went wrong', 'error', { duration: 6000 })
      throw err
    }
  }, [showNotification])

  // Form validation notification
  const formError = useCallback((errors) => {
    const firstError = Object.values(errors)[0]
    if (firstError) {
      showNotification(firstError, 'error', { duration: 5000 })
      return true
    }
    return false
  }, [showNotification])

  return {
    showNotification,
    success,
    error,
    warning,
    info,
    promise,
    formError,
  }
}

export default useNotification