// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { useSessionTimeout } from '../src/hooks/useSessionTimeout'
import { renderHook, act } from '@testing-library/react'

describe('Session Timeout', () => {
  it('initializes with warning hidden', () => {
    const { result } = renderHook(() => useSessionTimeout({}))
    expect(result.current.showWarning).toBe(false)
  })

  it('reset function sets warning to false', () => {
    const { result } = renderHook(() => useSessionTimeout({}))
    act(() => {
      result.current.setShowWarning(true)
    })
    expect(result.current.showWarning).toBe(true)
    act(() => {
      result.current.reset()
    })
    expect(result.current.showWarning).toBe(false)
  })
})
