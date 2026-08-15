/**
 * Security - Central export for all security utilities
 */

export * from './csrf'
export * from './sanitize'
export * from './rate-limit'

// Security headers for production
export function getSecurityHeaders() {
  return {
    'Content-Security-Policy': [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net https://unpkg.com https://*.supabase.co",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: https: https://*.supabase.co https://images.pexels.com",
      "connect-src 'self' https://*.supabase.co https://api.paystack.co",
      "frame-src 'self' https://*.supabase.co https://paystack.com",
      "worker-src 'self' blob:",
      "manifest-src 'self'",
    ].join('; '),
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': [
      'geolocation=()',
      'microphone=()',
      'camera=()',
      'payment=()',
    ].join(', '),
  }
}

// Validate environment variables
export function validateEnv() {
  const required = [
    'VITE_SUPABASE_URL',
    'VITE_SUPABASE_ANON_KEY',
  ]
  
  const missing = required.filter(key => !import.meta.env[key])
  
  if (missing.length > 0) {
    console.error(`Missing required environment variables: ${missing.join(', ')}`)
    return false
  }
  
  return true
}

// Security check for production
export function securityCheck() {
  const checks = {
    // Check if running in production
    isProduction: import.meta.env.PROD,
    
    // Check if Supabase is configured
    hasSupabase: !!import.meta.env.VITE_SUPABASE_URL && !!import.meta.env.VITE_SUPABASE_ANON_KEY,
    
    // Check if HTTPS (in production)
    isHttps: import.meta.env.PROD ? window.location.protocol === 'https:' : true,
    
    // Check for secure cookies
    hasSecureCookies: document.cookie.includes('Secure'),
  }
  
  const allPass = Object.values(checks).every(v => v === true)
  
  return { ...checks, allPass }
}

export default {
  getSecurityHeaders,
  validateEnv,
  securityCheck,
}