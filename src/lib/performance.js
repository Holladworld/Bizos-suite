/**
 * Performance Monitoring - Track and optimize app performance
 */

// Web Vitals monitoring
export function reportWebVitals(metric) {
  // Send to analytics or logging service
  console.debug('[Performance]', metric.name, metric.value)
  
  // You can send to analytics service
  // if (window.gtag) {
  //   window.gtag('event', metric.name, {
  //     value: Math.round(metric.name === 'CLS' ? metric.value * 1000 : metric.value),
  //     metric_id: metric.id,
  //     metric_value: metric.value,
  //     metric_delta: metric.delta,
  //   })
  // }
}

// Performance marks for timing
export const perf = {
  mark: (name) => {
    if (typeof performance !== 'undefined') {
      performance.mark(name)
    }
  },
  
  measure: (name, startMark, endMark) => {
    if (typeof performance !== 'undefined') {
      try {
        performance.measure(name, startMark, endMark)
        const measure = performance.getEntriesByName(name)[0]
        return measure?.duration || 0
      } catch {
        return 0
      }
    }
    return 0
  },
  
  clear: (name) => {
    if (typeof performance !== 'undefined') {
      performance.clearMarks(name)
    }
  },
}

// Component render tracking
export function trackRender(componentName) {
  if (typeof performance !== 'undefined' && process.env.NODE_ENV === 'development') {
    const start = `${componentName}-start`
    const end = `${componentName}-end`
    perf.mark(start)
    
    return () => {
      perf.mark(end)
      const duration = perf.measure(componentName, start, end)
      if (duration > 100) {
        console.warn(`[Performance] ${componentName} rendered in ${duration.toFixed(0)}ms`)
      }
      perf.clear(start)
      perf.clear(end)
    }
  }
  return () => {}
}

// Image optimization helper
export function getOptimizedImageUrl(url, width = 800, quality = 80) {
  if (!url) return ''
  
  // For Supabase storage images
  if (url.includes('supabase.co')) {
    return `${url}?width=${width}&quality=${quality}`
  }
  
  // For external images (if using a service like Cloudinary)
  // return `https://res.cloudinary.com/.../q_auto,f_auto,w_${width}/${url}`
  
  return url
}

// Lazy load helper
export function lazyLoad(callback) {
  if (typeof IntersectionObserver !== 'undefined') {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            observer.disconnect()
            callback()
          }
        })
      },
      { rootMargin: '200px' }
    )
    return observer
  }
  // Fallback: load immediately
  callback()
  return null
}

// Memory usage monitoring
export function getMemoryUsage() {
  if (typeof performance !== 'undefined' && performance.memory) {
    const { usedJSHeapSize, totalJSHeapSize, jsHeapSizeLimit } = performance.memory
    return {
      used: Math.round(usedJSHeapSize / 1024 / 1024),
      total: Math.round(totalJSHeapSize / 1024 / 1024),
      limit: Math.round(jsHeapSizeLimit / 1024 / 1024),
      percent: Math.round((usedJSHeapSize / jsHeapSizeLimit) * 100),
    }
  }
  return null
}

// Network speed estimation
export function estimateNetworkSpeed() {
  if (typeof navigator !== 'undefined' && navigator.connection) {
    const { effectiveType, downlink, rtt } = navigator.connection
    return {
      type: effectiveType || 'unknown',
      speed: downlink || 0,
      latency: rtt || 0,
      isSlow: effectiveType === 'slow-2g' || effectiveType === '2g' || (downlink && downlink < 1),
    }
  }
  return { type: 'unknown', speed: 0, latency: 0, isSlow: false }
}

// Cache busting
export function cacheBust(url) {
  const separator = url.includes('?') ? '&' : '?'
  return `${url}${separator}v=${Date.now()}`
}

export default {
  reportWebVitals,
  perf,
  trackRender,
  getOptimizedImageUrl,
  lazyLoad,
  getMemoryUsage,
  estimateNetworkSpeed,
  cacheBust,
}