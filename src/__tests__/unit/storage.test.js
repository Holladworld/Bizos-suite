import { describe, it, expect, vi, beforeEach } from 'vitest'

const { uploadMock } = vi.hoisted(() => ({ uploadMock: vi.fn() }))
vi.mock('../../lib/supabase', () => ({
  supabase: { storage: { from: () => ({ upload: uploadMock }) } },
}))

import { STORAGE_LIMITS, validateFile, uploadFile } from '../../lib/storage'

const pdf = (name = 'test.pdf', contents = '%PDF-1.4 test content') =>
  new File([contents], name, { type: 'application/pdf' })

describe('Storage validation', () => {
  it('rejects files larger than 10MB', async () => {
    const file = new File(['x'.repeat(11 * 1024 * 1024)], 'large.pdf', { type: 'application/pdf' })
    await expect(validateFile(file)).rejects.toThrow('exceeds 10MB limit')
  })

  it('rejects empty files', async () => {
    await expect(validateFile(new File([], 'empty.pdf', { type: 'application/pdf' }))).rejects.toThrow('File is empty')
  })

  it('rejects disallowed file types', async () => {
    const file = new File(['content'], 'malware.exe', { type: 'application/x-msdownload' })
    await expect(validateFile(file)).rejects.toThrow('not allowed')
  })

  it('accepts a valid PDF', async () => {
    await expect(validateFile(pdf())).resolves.toBe(true)
  })

  it('accepts a valid PNG', async () => {
    const signature = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    const file = new File([signature], 'image.png', { type: 'image/png' })
    await expect(validateFile(file)).resolves.toBe(true)
  })

  it('rejects path traversal file names', async () => {
    await expect(validateFile(pdf('../malicious.pdf'))).rejects.toThrow('invalid characters')
  })

  it('exports the configured size limit', () => {
    expect(STORAGE_LIMITS.MAX_FILE_SIZE).toBe(10 * 1024 * 1024)
  })
})

describe('Storage upload', () => {
  beforeEach(() => uploadMock.mockReset())

  it('uploads a valid file to the company path', async () => {
    uploadMock.mockResolvedValue({ data: { path: 'company-123/documents/file.pdf' }, error: null })
    const result = await uploadFile(pdf(), 'company-123', 'documents', 'test.pdf')
    expect(result.path).toBe('company-123/documents/file.pdf')
    expect(uploadMock).toHaveBeenCalledOnce()
    expect(uploadMock.mock.calls[0][0]).toMatch(/^company-123\/documents\//)
  })

  it('sanitizes file names before upload', async () => {
    uploadMock.mockResolvedValue({ data: { path: 'safe' }, error: null })
    const file = pdf('Bad <script> File.pdf')
    const result = await uploadFile(file, 'company-123', 'documents', null)
    expect(result.fileName).not.toContain('<script>')
    expect(result.fileName).toMatch(/^[a-z0-9.-]+$/)
  })

  it('reports duplicate file names', async () => {
    uploadMock.mockResolvedValue({ data: null, error: { message: 'duplicate key' } })
    await expect(uploadFile(pdf(), 'company-123', 'documents', null)).rejects.toThrow('A file with this name already exists')
  })
})
