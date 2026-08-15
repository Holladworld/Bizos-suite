// src/__tests__/unit/storage.test.js
// File storage and validation tests

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { STORAGE_LIMITS, validateFile, uploadFile } from '../../lib/storage'

describe('Storage Tests', () => {
  describe('File Validation', () => {
    it('should reject files larger than 10MB', () => {
      const largeFile = new File(['x'.repeat(11 * 1024 * 1024)], 'large.pdf', { type: 'application/pdf' })
      
      expect(async () => {
        await validateFile(largeFile)
      }).rejects.toThrow('exceeds 10MB limit')
    })

    it('should reject empty files', () => {
      const emptyFile = new File([], 'empty.pdf', { type: 'application/pdf' })
      
      expect(async () => {
        await validateFile(emptyFile)
      }).rejects.toThrow('File is empty')
    })

    it('should reject disallowed file types', () => {
      const badFile = new File(['content'], 'malware.exe', { type: 'application/x-msdownload' })
      
      expect(async () => {
        await validateFile(badFile)
      }).rejects.toThrow('not allowed')
    })

    it('should accept valid PDF files', () => {
      const pdfFile = new File(['%PDF-1.4 test content'], 'test.pdf', { type: 'application/pdf' })
      
      expect(async () => {
        await validateFile(pdfFile)
      }).resolves.toBe(true)
    })

    it('should accept valid image files', () => {
      const imageFile = new File(['\x89PNG\r\n\x1a\n'], 'test.png', { type: 'image/png' })
      
      expect(async () => {
        await validateFile(imageFile)
      }).resolves.toBe(true)
    })

    it('should reject files with dangerous names', () => {
      const dangerousFile = new File(['content'], '../malicious.pdf', { type: 'application/pdf' })
      
      expect(async () => {
        await validateFile(dangerousFile)
      }).rejects.toThrow('invalid characters')
    })
  })

  describe('File Upload', () => {
    it('should upload valid file', async () => {
      const file = new File(['test content'], 'test.pdf', { type: 'application/pdf' })
      const result = await uploadFile(file, 'company-123', 'documents', 'test.pdf')
      
      expect(result).toBeDefined()
      expect(result.path).toBeDefined()
    })

    it('should sanitize file names', async () => {
      const file = new File(['content'], 'Bad <script> File.pdf', { type: 'application/pdf' })
      const result = await uploadFile(file, 'company-123', 'documents', null)
      
      expect(result.fileName).not.toContain('<script>')
      expect(result.fileName).toMatch(/^[a-z0-9.\s-]+$/)
    })

    it('should prevent duplicate file names', async () => {
      const file = new File(['content'], 'duplicate.pdf', { type: 'application/pdf' })
      
      // First upload should succeed
      await uploadFile(file, 'company-123', 'documents', null)
      
      // Second upload should fail or have different name
      expect(async () => {
        await uploadFile(file, 'company-123', 'documents', null)
      }).rejects.toThrow()
    })
  })
})