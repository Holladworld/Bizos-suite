/**
 * useAnimation Hook - Animation utilities for scroll, entrance, and exit animations
 */

import { useState, useEffect, useRef, useCallback } from 'react'

/**
 * useIntersectionObserver - Triggers animation when element enters viewport
 */
export function useIntersectionObserver(options = {}) {
  const [isVisible, setIsVisible] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true)
        // Optionally unobserve after first trigger
        if (options.once !== false) {
          observer.unobserve(element)
        }
      } else if (options.once === false) {
        setIsVisible(false)
      }
    }, {
      threshold: options.threshold || 0.1,
      rootMargin: options.rootMargin || '0px',
    })

    observer.observe(element)

    return () => {
      if (element) observer.unobserve(element)
    }
  }, [options.threshold, options.rootMargin, options.once])

  return [ref, isVisible]
}

/**
 * useEntranceAnimation - Controls element entrance with timing
 */
export function useEntranceAnimation(delay = 0, duration = 300) {
  const [isVisible, setIsVisible] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(true)
    }, delay)

    return () => clearTimeout(timer)
  }, [delay])

  const style = {
    opacity: isVisible ? 1 : 0,
    transform: isVisible ? 'translateY(0)' : 'translateY(16px)',
    transition: `opacity ${duration}ms ease, transform ${duration}ms ease`,
  }

  return [ref, style]
}

/**
 * useExitAnimation - Controls element exit with timing
 */
export function useExitAnimation(onComplete, duration = 300) {
  const [isExiting, setIsExiting] = useState(false)
  const ref = useRef(null)

  const triggerExit = useCallback(() => {
    setIsExiting(true)
    setTimeout(() => {
      onComplete?.()
    }, duration)
  }, [duration, onComplete])

  const style = {
    opacity: isExiting ? 0 : 1,
    transform: isExiting ? 'translateY(-16px)' : 'translateY(0)',
    transition: `opacity ${duration}ms ease, transform ${duration}ms ease`,
  }

  return [ref, style, triggerExit]
}

/**
 * useStaggeredAnimation - Staggered animation for list items
 */
export function useStaggeredAnimation(items = [], baseDelay = 50) {
  const itemRefs = useRef([])

  useEffect(() => {
    itemRefs.current = itemRefs.current.slice(0, items.length)
  }, [items.length])

  const getItemStyle = (index) => {
    const delay = index * baseDelay
    return {
      opacity: 0,
      transform: 'translateY(20px)',
      animation: `fadeInUp 0.4s ease ${delay}ms forwards`,
    }
  }

  return { itemRefs, getItemStyle }
}

/**
 * useScrollProgress - Tracks scroll progress for animations
 */
export function useScrollProgress() {
  const [progress, setProgress] = useState(0)
  const [direction, setDirection] = useState('down')

  useEffect(() => {
    let lastScrollY = window.scrollY

    const handleScroll = () => {
      const scrollY = window.scrollY
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight
      const value = maxScroll > 0 ? scrollY / maxScroll : 0

      setProgress(Math.min(Math.max(value, 0), 1))
      setDirection(scrollY > lastScrollY ? 'down' : 'up')
      lastScrollY = scrollY
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return { progress, direction }
}

/**
 * useAnimationPreset - Pre-built animation presets
 */
export const animationPresets = {
  fadeIn: {
    enter: { opacity: 0 },
    visible: { opacity: 1 },
    exit: { opacity: 0 },
  },
  slideUp: {
    enter: { opacity: 0, transform: 'translateY(20px)' },
    visible: { opacity: 1, transform: 'translateY(0)' },
    exit: { opacity: 0, transform: 'translateY(-20px)' },
  },
  slideDown: {
    enter: { opacity: 0, transform: 'translateY(-20px)' },
    visible: { opacity: 1, transform: 'translateY(0)' },
    exit: { opacity: 0, transform: 'translateY(20px)' },
  },
  slideLeft: {
    enter: { opacity: 0, transform: 'translateX(20px)' },
    visible: { opacity: 1, transform: 'translateX(0)' },
    exit: { opacity: 0, transform: 'translateX(-20px)' },
  },
  slideRight: {
    enter: { opacity: 0, transform: 'translateX(-20px)' },
    visible: { opacity: 1, transform: 'translateX(0)' },
    exit: { opacity: 0, transform: 'translateX(20px)' },
  },
  scale: {
    enter: { opacity: 0, transform: 'scale(0.9)' },
    visible: { opacity: 1, transform: 'scale(1)' },
    exit: { opacity: 0, transform: 'scale(0.9)' },
  },
  bounce: {
    enter: { opacity: 0, transform: 'scale(0.3)' },
    visible: { opacity: 1, transform: 'scale(1)' },
    exit: { opacity: 0, transform: 'scale(0.3)' },
  },
}

export default {
  useIntersectionObserver,
  useEntranceAnimation,
  useExitAnimation,
  useStaggeredAnimation,
  useScrollProgress,
  animationPresets,
}