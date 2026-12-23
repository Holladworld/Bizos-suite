import { describe, it, expect } from 'vitest'
import { calculateScore, getScoreLabel } from '../../lib/governanceScore'

const required = [
  { label: 'CAC Certificate', category: 1, critical: true },
  { label: 'Memorandum', category: 1, critical: false },
  { label: 'Bank Statement', category: 2, critical: false },
]

describe('Governance scoring', () => {
  it('scores against required documents rather than only uploaded rows', () => {
    const score = calculateScore([{ document_name: 'CAC Certificate', status: 'Verified' }], required)
    expect(score.overall).toBe(50)
    expect(score.corporate_structure).toBe(67)
    expect(score.core_financials).toBe(0)
  })

  it('gives partial credit for submitted but unverified documents', () => {
    const score = calculateScore([
      { document_name: 'CAC Certificate', status: 'Uploaded' },
      { document_name: 'Memorandum', status: 'Verified' },
      { document_name: 'Bank Statement', status: 'Rejected' },
    ], required)
    expect(score.overall).toBe(50)
  })

  it('gives partial credit to staff uploads awaiting founder review', () => {
    const score = calculateScore([{ document_name: 'CAC Certificate', status: 'Draft Pending Review' }], [required[0]])
    expect(score.overall).toBe(50)
  })

  it('treats status values case-insensitively', () => {
    expect(calculateScore([{ document_name: 'CAC Certificate', status: 'verified' }], [required[0]]).overall).toBe(100)
  })

  it('returns zero when no requirements exist', () => {
    expect(calculateScore([], []).overall).toBe(0)
  })

  it('keeps the public score labels stable', () => {
    expect(getScoreLabel(75)).toBe('Venture-Grade')
    expect(getScoreLabel(50)).toBe('Building')
  })
})
