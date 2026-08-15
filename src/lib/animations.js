/**
 * Animations - Animation utilities and presets
 */

// Animation keyframes as CSS strings
export const keyframes = {
  fadeIn: `
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(4px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `,
  fadeInUp: `
    @keyframes fadeInUp {
      from { opacity: 0; transform: translateY(16px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `,
  fadeInDown: `
    @keyframes fadeInDown {
      from { opacity: 0; transform: translateY(-16px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `,
  slideIn: `
    @keyframes slideIn {
      from { opacity: 0; transform: translateX(20px); }
      to { opacity: 1; transform: translateX(0); }
    }
  `,
  scaleIn: `
    @keyframes scaleIn {
      from { opacity: 0; transform: scale(0.9); }
      to { opacity: 1; transform: scale(1); }
    }
  `,
  bounceIn: `
    @keyframes bounceIn {
      0% { opacity: 0; transform: scale(0.3); }
      50% { opacity: 1; transform: scale(1.05); }
      70% { transform: scale(0.9); }
      100% { transform: scale(1); }
    }
  `,
  shimmer: `
    @keyframes shimmer {
      0% { background-position: -200% 0; }
      100% { background-position: 200% 0; }
    }
  `,
  progress: `
    @keyframes progress {
      from { width: 0%; }
      to { width: var(--progress, 100%); }
    }
  `,
  pulse: `
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }
  `,
  spin: `
    @keyframes spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
  `,
  float: `
    @keyframes float {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-6px); }
    }
  `,
  glow: `
    @keyframes glow {
      0%, 100% { box-shadow: 0 0 20px rgba(93, 42, 134, 0.2); }
      50% { box-shadow: 0 0 40px rgba(93, 42, 134, 0.4); }
    }
  `,
  success: `
    @keyframes success {
      0% { transform: scale(0); opacity: 0; }
      50% { transform: scale(1.2); }
      100% { transform: scale(1); opacity: 1; }
    }
  `,
  shake: `
    @keyframes shake {
      0%, 100% { transform: translateX(0); }
      25% { transform: translateX(-8px); }
      75% { transform: translateX(8px); }
    }
  `,
}

// Animation variants for components
export const animationVariants = {
  // Page transitions
  page: {
    enter: {
      opacity: 0,
      transform: 'translateY(12px)',
    },
    active: {
      opacity: 1,
      transform: 'translateY(0)',
      transition: 'opacity 0.3s ease, transform 0.3s ease',
    },
    exit: {
      opacity: 0,
      transform: 'translateY(-12px)',
      transition: 'opacity 0.2s ease, transform 0.2s ease',
    },
  },

  // Card animations
  card: {
    enter: {
      opacity: 0,
      transform: 'translateY(16px)',
    },
    active: {
      opacity: 1,
      transform: 'translateY(0)',
      transition: 'opacity 0.3s ease, transform 0.3s ease',
    },
    hover: {
      transform: 'translateY(-4px)',
      boxShadow: '0 12px 24px -8px rgba(0,0,0,0.12)',
      transition: 'transform 0.25s ease, box-shadow 0.25s ease',
    },
  },

  // List item animations
  listItem: {
    enter: (index) => ({
      opacity: 0,
      transform: 'translateY(12px)',
      transition: `opacity 0.3s ease ${index * 50}ms, transform 0.3s ease ${index * 50}ms`,
    }),
    active: {
      opacity: 1,
      transform: 'translateY(0)',
    },
  },

  // Modal animations
  modal: {
    overlay: {
      enter: { opacity: 0 },
      active: { opacity: 1, transition: 'opacity 0.25s ease' },
      exit: { opacity: 0, transition: 'opacity 0.2s ease' },
    },
    content: {
      enter: { opacity: 0, transform: 'scale(0.95)' },
      active: {
        opacity: 1,
        transform: 'scale(1)',
        transition: 'opacity 0.3s ease, transform 0.3s ease',
      },
      exit: {
        opacity: 0,
        transform: 'scale(0.95)',
        transition: 'opacity 0.2s ease, transform 0.2s ease',
      },
    },
  },

  // Button animations
  button: {
    idle: {
      transform: 'scale(1)',
    },
    hover: {
      transform: 'scale(1.02)',
      transition: 'transform 0.15s ease',
    },
    active: {
      transform: 'scale(0.98)',
      transition: 'transform 0.1s ease',
    },
    loading: {
      opacity: 0.7,
      pointerEvents: 'none',
    },
  },

  // Toast animations
  toast: {
    enter: {
      opacity: 0,
      transform: 'translateX(20px)',
    },
    active: {
      opacity: 1,
      transform: 'translateX(0)',
      transition: 'opacity 0.3s ease, transform 0.3s ease',
    },
    exit: {
      opacity: 0,
      transform: 'translateX(20px)',
      transition: 'opacity 0.2s ease, transform 0.2s ease',
    },
  },
}

// Animation classes as CSS strings
export const animationClasses = {
  // Fade animations
  'fade-in': 'animate-fade-in',
  'fade-in-up': 'animate-fade-in-up',
  'fade-in-down': 'animate-fade-in-down',
  'fade-out': 'animate-fade-out',

  // Slide animations
  'slide-in': 'animate-slide-in',
  'slide-out': 'animate-slide-out',
  'slide-up': 'animate-slide-up',
  'slide-down': 'animate-slide-down',

  // Scale animations
  'scale-in': 'animate-scale-in',
  'scale-out': 'animate-scale-out',

  // Special animations
  'bounce-in': 'animate-bounce-in',
  shimmer: 'shimmer',
  pulse: 'animate-pulse',
  spin: 'animate-spin',
  float: 'animate-float',
  glow: 'animate-glow',
  success: 'animate-success',
  shake: 'animate-shake',

  // Progress
  progress: 'animate-progress',
}

// Helper function to get animation class
export function getAnimationClass(name) {
  return animationClasses[name] || ''
}

// Helper function to get animation variant
export function getAnimationVariant(name) {
  return animationVariants[name] || {}
}

// Staggered animation helper
export function getStaggeredDelay(index, baseDelay = 50) {
  return `${index * baseDelay}ms`
}

// Reduced motion check
export function prefersReducedMotion() {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// Animation utility for React components
export function withAnimation(WrappedComponent, variant = 'fade-in') {
  return function AnimatedComponent(props) {
    const className = props.className || ''
    const animClass = getAnimationClass(variant)

    return (
      <WrappedComponent
        {...props}
        className={`${animClass} ${className}`}
      />
    )
  }
}

export default {
  keyframes,
  animationVariants,
  animationClasses,
  getAnimationClass,
  getAnimationVariant,
  getStaggeredDelay,
  prefersReducedMotion,
  withAnimation,
}