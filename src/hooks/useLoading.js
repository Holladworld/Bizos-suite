/**
 * useLoading Hook - Loading state management
 */

import { useState, useCallback, useRef } from 'react'

/**
 * useLoading - Manages loading states with timeout protection
 */
export function useLoading(initialState = false, timeout = 30000) {
  const [isLoading, setIsLoading] = useState(initialState)
  const [error, setError] = useState(null)
  const timeoutRef = useRef(null)

  const startLoading = useCallback(() => {
    setIsLoading(true)
    setError(null)

    // Auto timeout protection
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(() => {
      if (isLoading) {
        setIsLoading(false)
        setError('Operation timed out. Please try again.')
      }
    }, timeout)

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [timeout, isLoading])

  const stopLoading = useCallback(() => {
    setIsLoading(false)
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
  }, [])

  const setLoadingError = useCallback((err) => {
    setError(err?.message || 'An error occurred')
    setIsLoading(false)
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
  }, [])

  const reset = useCallback(() => {
    setIsLoading(false)
    setError(null)
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
  }, [])

  const withLoading = useCallback(async (fn) => {
    startLoading()
    try {
      const result = await fn()
      stopLoading()
      return result
    } catch (err) {
      setLoadingError(err)
      throw err
    }
  }, [startLoading, stopLoading, setLoadingError])

  return {
    isLoading,
    error,
    startLoading,
    stopLoading,
    setLoadingError,
    reset,
    withLoading,
    isError: !!error,
  }
}

/**
 * useAsync - Async operation with loading and error states
 */
export function useAsync(initialData = null) {
  const [data, setData] = useState(initialData)
  const { isLoading, error, withLoading, reset } = useLoading()

  const execute = useCallback(async (asyncFn) => {
    const result = await withLoading(async () => {
      const res = await asyncFn()
      setData(res)
      return res
    })
    return result
  }, [withLoading])

  return {
    data,
    setData,
    isLoading,
    error,
    execute,
    reset,
  }
}

/**
 * useDebouncedLoading - Debounced loading state for rapid operations
 */
export function useDebouncedLoading(delay = 300) {
  const [isLoading, setIsLoading] = useState(false)
  const timeoutRef = useRef(null)

  const startLoading = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(() => {
      setIsLoading(true)
    }, delay)
  }, [delay])

  const stopLoading = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    setIsLoading(false)
  }, [])

  return {
    isLoading,
    startLoading,
    stopLoading,
  }
}

export default {
  useLoading,
  useAsync,
  useDebouncedLoading,
}