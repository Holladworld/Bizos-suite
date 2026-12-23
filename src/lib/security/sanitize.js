/**
 * Input Sanitization - Defense in depth against XSS and injection
 */

// HTML entity encoding
export function escapeHtml(text) {
  if (!text) return ''
  
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
    '/': '&#047;',
    '`': '&#096;',
    '=': '&#061;',
  }
  
  return String(text).replace(/[&<>"'`=/]/g, (char) => map[char] || char)
}

// Decode HTML entities
export function unescapeHtml(text) {
  if (!text) return ''
  
  const map = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#039;': "'",
    '&#047;': '/',
    '&#096;': '`',
    '&#061;': '=',
  }
  
  return String(text).replace(/&amp;|&lt;|&gt;|&quot;|&#039;|&#047;|&#096;|&#061;/g, 
    (entity) => map[entity] || entity
  )
}

// Sanitize string for safe display
export function sanitizeString(input, options = {}) {
  const { maxLength = 1000, allowHtml = false } = options
  
  if (!input) return ''
  
  let text = String(input)
  
  // Truncate
  if (text.length > maxLength) {
    text = text.substring(0, maxLength) + '...'
  }
  
  // Escape HTML if not allowed
  if (!allowHtml) {
    text = escapeHtml(text)
  }
  
  return text
}

// Sanitize object recursively
export function sanitizeObject(obj, options = {}) {
  if (!obj) return obj
  
  const { maxLength = 1000, allowHtml = false, fields = null } = options
  
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item, options))
  }
  
  if (typeof obj === 'object' && obj !== null) {
    const result = {}
    for (const [key, value] of Object.entries(obj)) {
      // Skip fields that should not be sanitized
      if (fields && !fields.includes(key)) {
        result[key] = value
        continue
      }
      
      if (typeof value === 'string') {
        result[key] = sanitizeString(value, { maxLength, allowHtml })
      } else if (typeof value === 'object' && value !== null) {
        result[key] = sanitizeObject(value, options)
      } else {
        result[key] = value
      }
    }
    return result
  }
  
  return obj
}

// Sanitize URL
export function sanitizeUrl(url) {
  if (!url) return ''
  
  // Only allow http/https protocols
  const sanitized = String(url)
  if (sanitized.startsWith('http://') || sanitized.startsWith('https://')) {
    return sanitized
  }
  
  // Relative URLs are allowed
  if (sanitized.startsWith('/')) {
    return sanitized
  }
  
  return ''
}

// Sanitize email
export function sanitizeEmail(email) {
  if (!email) return ''
  
  // Remove any dangerous characters
  const sanitized = String(email)
    .replace(/[<>]/g, '')
    .trim()
  
  // Basic email format check
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sanitized)) {
    return ''
  }
  
  return sanitized
}

// Sanitize phone number
export function sanitizePhone(phone) {
  if (!phone) return ''
  
  // Keep only digits, plus, and dash
  return String(phone)
    .replace(/[^+\d\s-]/g, '')
    .trim()
}

// Sanitize file name
export function sanitizeFileName(fileName) {
  if (!fileName) return ''
  
  // Remove path traversal and dangerous characters
  return String(fileName)
    .replace(/[^a-zA-Z0-9.\s-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .substring(0, 200)
}

// SQL injection prevention - escape single quotes
export function escapeSql(text) {
  if (!text) return ''
  return String(text).replace(/'/g, "''")
}

// Prevent prototype pollution
export function preventPrototypePollution(obj) {
  if (typeof obj !== 'object' || obj === null) return obj
  
  // Remove __proto__ and constructor
  const safe = {}
  for (const [key, value] of Object.entries(obj)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      continue
    }
    if (typeof value === 'object' && value !== null) {
      safe[key] = preventPrototypePollution(value)
    } else {
      safe[key] = value
    }
  }
  return safe
}

// Sanitize form data
export function sanitizeFormData(data, schema = {}) {
  const sanitized = {}
  
  for (const [key, value] of Object.entries(data)) {
    const rule = schema[key] || {}
    const { type = 'string', maxLength = 1000, allowHtml = false } = rule
    
    if (value === null || value === undefined) {
      sanitized[key] = value
      continue
    }
    
    switch (type) {
      case 'string':
        sanitized[key] = sanitizeString(value, { maxLength, allowHtml })
        break
      case 'email':
        sanitized[key] = sanitizeEmail(value)
        break
      case 'phone':
        sanitized[key] = sanitizePhone(value)
        break
      case 'url':
        sanitized[key] = sanitizeUrl(value)
        break
      case 'number':
        sanitized[key] = Number(value)
        break
      case 'boolean':
        sanitized[key] = Boolean(value)
        break
      case 'object':
        sanitized[key] = sanitizeObject(value, { maxLength, allowHtml })
        break
      default:
        sanitized[key] = value
    }
  }
  
  return preventPrototypePollution(sanitized)
}

export const sanitizeText = (input, options = {}) => sanitizeString(input, options)

export default {
  escapeHtml,
  unescapeHtml,
  sanitizeString,
  sanitizeObject,
  sanitizeUrl,
  sanitizeEmail,
  sanitizePhone,
  sanitizeFileName,
  escapeSql,
  preventPrototypePollution,
  sanitizeFormData,
}