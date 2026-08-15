/**
 * CSRF Protection - Token generation and validation
 */

// CSRF token storage key
const CSRF_TOKEN_KEY = 'bizos_csrf_token'
const CSRF_HEADER = 'X-CSRF-Token'

// Generate a secure random token
export function generateCSRFToken() {
  if (typeof crypto === 'undefined') {
    // Fallback for older browsers
    return Math.random().toString(36).substring(2, 15) + 
           Math.random().toString(36).substring(2, 15)
  }
  
  const array = new Uint8Array(32)
  crypto.getRandomValues(array)
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('')
}

// Get or create CSRF token
export function getCSRFToken() {
  try {
    let token = localStorage.getItem(CSRF_TOKEN_KEY)
    if (!token) {
      token = generateCSRFToken()
      localStorage.setItem(CSRF_TOKEN_KEY, token)
    }
    return token
  } catch {
    // localStorage may not be available
    return generateCSRFToken()
  }
}

// Validate CSRF token
export function validateCSRFToken(token) {
  if (!token) return false
  const stored = getCSRFToken()
  return token === stored && token.length >= 32
}

// Add CSRF token to fetch requests
export function addCSRFTokenToRequest(request) {
  const token = getCSRFToken()
  if (!request.headers) {
    request.headers = {}
  }
  request.headers[CSRF_HEADER] = token
  return request
}

// CSRF token middleware for fetch
export function withCSRF(fetchFn) {
  return async function(url, options = {}) {
    const token = getCSRFToken()
    const headers = {
      ...options.headers,
      [CSRF_HEADER]: token,
    }
    
    // For state-changing methods, include token in body as well
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(options.method || 'GET')) {
      if (options.body && typeof options.body === 'string') {
        try {
          const body = JSON.parse(options.body)
          body._csrf = token
          options.body = JSON.stringify(body)
        } catch {
          // Not JSON, ignore
        }
      }
    }
    
    return fetchFn(url, { ...options, headers })
  }
}

// React hook for CSRF
export function useCSRF() {
  const token = getCSRFToken()
  
  const getHeaders = () => ({
    [CSRF_HEADER]: token,
  })
  
  const validate = (incomingToken) => validateCSRFToken(incomingToken)
  
  return { token, getHeaders, validate }
}

export default {
  generateCSRFToken,
  getCSRFToken,
  validateCSRFToken,
  addCSRFTokenToRequest,
  withCSRF,
  useCSRF,
}