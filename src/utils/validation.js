/**
 * Validation - Form validation schemas and utilities
 */

// Common validation patterns
export const patterns = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phone: /^\+?[\d\s-]{8,}$/,
  url: /^https?:\/\/[^\s]+$/,
  uuid: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  alphanumeric: /^[a-zA-Z0-9\s]+$/,
  numeric: /^\d+$/,
  decimal: /^\d+(\.\d{1,2})?$/,
  nigerianPhone: /^(\+234|0)[789]\d{9}$/,
  nigerianBVN: /^\d{11}$/,
}

// Validation rules
export const rules = {
  required: (value) => ({
    valid: value !== undefined && value !== null && String(value).trim() !== '',
    message: 'This field is required',
  }),
  
  minLength: (min) => (value) => ({
    valid: String(value).length >= min,
    message: `Must be at least ${min} characters`,
  }),
  
  maxLength: (max) => (value) => ({
    valid: String(value).length <= max,
    message: `Must be at most ${max} characters`,
  }),
  
  email: (value) => ({
    valid: patterns.email.test(String(value)),
    message: 'Please enter a valid email address',
  }),
  
  phone: (value) => ({
    valid: patterns.phone.test(String(value)),
    message: 'Please enter a valid phone number',
  }),
  
  url: (value) => ({
    valid: value == null || String(value).trim() === '' || patterns.url.test(String(value)),
    message: 'Please enter a valid URL',
  }),
  
  numeric: (value) => ({
    valid: patterns.numeric.test(String(value)),
    message: 'Must be a number',
  }),
  
  decimal: (value) => ({
    valid: patterns.decimal.test(String(value)),
    message: 'Must be a valid decimal number',
  }),
  
  min: (min) => (value) => ({
    valid: Number(value) >= min,
    message: `Must be at least ${min}`,
  }),
  
  max: (max) => (value) => ({
    valid: Number(value) <= max,
    message: `Must be at most ${max}`,
  }),
  
  pattern: (pattern, message) => (value) => ({
    valid: pattern.test(String(value)),
    message: message || 'Invalid format',
  }),
  
  confirmed: (field) => (value, values) => ({
    valid: value === values?.[field],
    message: `Does not match ${field}`,
  }),
}

// Validate a single field
export function validateField(value, validators, values = {}) {
  const results = validators.map(fn => fn(value, values))
  const error = results.find(r => !r.valid)
  return {
    valid: !error,
    error: error?.message || null,
  }
}

// Validate form
export function validateForm(values, schema) {
  const errors = {}
  let isValid = true

  Object.keys(schema).forEach((field) => {
    const validators = schema[field]
    const result = validateField(values[field], validators, values)
    if (!result.valid) {
      errors[field] = result.error
      isValid = false
    }
  })

  return { isValid, errors }
}

// Common schemas
export const schemas = {
  // Login form
  login: {
    email: [rules.required, rules.email],
    password: [rules.required, rules.minLength(8)],
  },

  // Registration form
  register: {
    name: [rules.required, rules.minLength(2), rules.maxLength(100)],
    email: [rules.required, rules.email],
    password: [rules.required, rules.minLength(8), rules.maxLength(50)],
    confirmPassword: [
      rules.required,
      rules.confirmed('password'),
    ],
  },

  // Company profile
  company: {
    name: [rules.required, rules.minLength(2), rules.maxLength(100)],
    email: [rules.required, rules.email],
    phone: [rules.required, rules.phone],
    website: [rules.url],
    address: [rules.required, rules.minLength(5)],
    country: [rules.required],
  },

  // Document upload
  document: {
    title: [rules.required, rules.minLength(3), rules.maxLength(200)],
    category: [rules.required],
    file: [rules.required],
  },

  // Transaction
  transaction: {
    description: [rules.required, rules.minLength(3), rules.maxLength(200)],
    amount: [rules.required, rules.decimal, rules.min(0)],
    date: [rules.required],
    category: [rules.required],
  },

  // Investor token
  token: {
    investorEmail: [rules.required, rules.email],
    investorName: [rules.required, rules.minLength(2)],
    expiresIn: [rules.required, rules.min(1)],
  },

  // Agent request
  agentRequest: {
    documentName: [rules.required, rules.minLength(3)],
    companyName: [rules.required],
    email: [rules.required, rules.email],
    phone: [rules.phone],
    message: [rules.maxLength(1000)],
  },
}

// Helper to get field error
export function getFieldError(errors, field) {
  return errors?.[field] || null
}

// Helper to check if field has error
export function hasFieldError(errors, field) {
  return !!getFieldError(errors, field)
}

// Helper to get field validation state
export function getFieldState(errors, field, touched = {}) {
  const hasError = hasFieldError(errors, field)
  const isTouched = !!touched[field]
  
  return {
    error: hasError ? errors[field] : null,
    isTouched,
    isValid: isTouched && !hasError,
    isInvalid: isTouched && hasError,
  }
}

export default {
  patterns,
  rules,
  validateField,
  validateForm,
  schemas,
  getFieldError,
  hasFieldError,
  getFieldState,
}