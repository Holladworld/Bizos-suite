// src/__tests__/unit/validation.test.js
// Form validation tests

import { describe, it, expect } from 'vitest'
import { 
  validateField,
  validateForm,
  schemas,
  rules,
  patterns
} from '../../utils/validation'

describe('Validation Tests', () => {
  describe('Patterns', () => {
    it('should validate email pattern', () => {
      expect(patterns.email.test('test@yopmail.com')).toBe(true)
      expect(patterns.email.test('founder-123@yopmail.com')).toBe(true)
      expect(patterns.email.test('invalid')).toBe(false)
      expect(patterns.email.test('missing@domain')).toBe(false)
    })

    it('should validate Nigerian phone pattern', () => {
      expect(patterns.nigerianPhone.test('+2348012345678')).toBe(true)
      expect(patterns.nigerianPhone.test('08012345678')).toBe(true)
      expect(patterns.nigerianPhone.test('1234567890')).toBe(false)
    })

    it('should validate Nigerian BVN pattern', () => {
      expect(patterns.nigerianBVN.test('12345678901')).toBe(true)
      expect(patterns.nigerianBVN.test('1234567890')).toBe(false)
    })
  })

  describe('Rules', () => {
    it('required rule should validate', () => {
      const result = rules.required('value')
      expect(result.valid).toBe(true)
      
      const emptyResult = rules.required('')
      expect(emptyResult.valid).toBe(false)
      expect(emptyResult.message).toBe('This field is required')
    })

    it('minLength rule should validate', () => {
      const min5 = rules.minLength(5)
      expect(min5('hello').valid).toBe(true)
      expect(min5('hi').valid).toBe(false)
      expect(min5('hi').message).toBe('Must be at least 5 characters')
    })

    it('maxLength rule should validate', () => {
      const max5 = rules.maxLength(5)
      expect(max5('hello').valid).toBe(true)
      expect(max5('hello world').valid).toBe(false)
      expect(max5('hello world').message).toBe('Must be at most 5 characters')
    })

    it('email rule should validate', () => {
      const result = rules.email('test@yopmail.com')
      expect(result.valid).toBe(true)
      
      const invalidResult = rules.email('invalid')
      expect(invalidResult.valid).toBe(false)
      expect(invalidResult.message).toBe('Please enter a valid email address')
    })

    it('confirmed rule should validate', () => {
      const confirmed = rules.confirmed('password')
      expect(confirmed('pass123', { password: 'pass123' }).valid).toBe(true)
      expect(confirmed('pass456', { password: 'pass123' }).valid).toBe(false)
      expect(confirmed('pass456', { password: 'pass123' }).message).toBe('Does not match password')
    })
  })

  describe('validateField', () => {
    it('should validate field with multiple rules', () => {
      const validators = [rules.required, rules.minLength(3)]
      const result = validateField('hello', validators)
      expect(result.valid).toBe(true)
      expect(result.error).toBeNull()
    })

    it('should return error for invalid field', () => {
      const validators = [rules.required, rules.minLength(3)]
      const result = validateField('hi', validators)
      expect(result.valid).toBe(false)
      expect(result.error).toBe('Must be at least 3 characters')
    })
  })

  describe('validateForm', () => {
    it('should validate login form', () => {
      const values = {
        email: 'test@yopmail.com',
        password: 'ValidPass123!'
      }
      const result = validateForm(values, schemas.login)
      expect(result.isValid).toBe(true)
      expect(result.errors).toEqual({})
    })

    it('should reject invalid login form', () => {
      const values = {
        email: 'invalid',
        password: '123'
      }
      const result = validateForm(values, schemas.login)
      expect(result.isValid).toBe(false)
      expect(result.errors).toHaveProperty('email')
      expect(result.errors).toHaveProperty('password')
    })

    it('should validate registration form with yopmail', () => {
      const values = {
        name: 'Test User',
        email: 'founder-123@yopmail.com',
        password: 'ValidPass123!',
        confirmPassword: 'ValidPass123!'
      }
      const result = validateForm(values, schemas.register)
      expect(result.isValid).toBe(true)
    })

    it('should reject mismatched passwords', () => {
      const values = {
        name: 'Test User',
        email: 'test@yopmail.com',
        password: 'ValidPass123!',
        confirmPassword: 'DifferentPass123!'
      }
      const result = validateForm(values, schemas.register)
      expect(result.isValid).toBe(false)
      expect(result.errors).toHaveProperty('confirmPassword')
    })

    it('should validate company form', () => {
      const values = {
        name: 'Acme Inc',
        email: 'contact@acme.com',
        phone: '+2348012345678',
        address: '123 Main St, Lagos',
        country: 'Nigeria'
      }
      const result = validateForm(values, schemas.company)
      expect(result.isValid).toBe(true)
    })
  })

  describe('Helpers', () => {
    it('getFieldError should return error for field', () => {
      const errors = { email: 'Invalid email' }
      expect(getFieldError(errors, 'email')).toBe('Invalid email')
      expect(getFieldError(errors, 'name')).toBeNull()
    })

    it('hasFieldError should check if field has error', () => {
      const errors = { email: 'Invalid email' }
      expect(hasFieldError(errors, 'email')).toBe(true)
      expect(hasFieldError(errors, 'name')).toBe(false)
    })

    it('getFieldState should return validation state', () => {
      const errors = { email: 'Invalid email' }
      const touched = { email: true }
      const state = getFieldState(errors, 'email', touched)
      expect(state.isInvalid).toBe(true)
      expect(state.isTouched).toBe(true)
      expect(state.error).toBe('Invalid email')
    })
  })
})

// Import helpers for the test
import { getFieldError, hasFieldError, getFieldState } from '../../utils/validation'