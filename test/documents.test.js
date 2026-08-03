import { describe, it, expect } from 'vitest'
import { governanceDocs, DOC_CATEGORIES, CATEGORY_ACCESS } from '../src/data/seed'

describe('Document Templates', () => {
  it('has 24 or more governance document templates', () => {
    expect(governanceDocs.length).toBeGreaterThanOrEqual(24)
  })

  it('covers all 5 categories', () => {
    const categories = new Set(governanceDocs.map((d) => d.tier))
    expect(categories.size).toBe(5)
    expect(categories.has(1)).toBe(true)
    expect(categories.has(2)).toBe(true)
    expect(categories.has(3)).toBe(true)
    expect(categories.has(4)).toBe(true)
    expect(categories.has(5)).toBe(true)
  })

  it('has unique document IDs', () => {
    const ids = governanceDocs.map((d) => d.id)
    const uniqueIds = new Set(ids)
    expect(uniqueIds.size).toBe(ids.length)
  })

  it('marks critical documents correctly', () => {
    const critical = governanceDocs.filter((d) => d.critical)
    expect(critical.length).toBeGreaterThanOrEqual(2)
    expect(critical.some((d) => d.id === 'founder-agmt')).toBe(true)
    expect(critical.some((d) => d.id === 'ip-assign')).toBe(true)
  })

  it('DOC_CATEGORIES has 5 categories with icons', () => {
    expect(DOC_CATEGORIES.length).toBe(5)
    DOC_CATEGORIES.forEach((cat) => {
      expect(cat.id).toBeDefined()
      expect(cat.name).toBeDefined()
      expect(cat.icon).toBeDefined()
    })
  })

  it('CATEGORY_ACCESS defines tiers correctly', () => {
    expect(CATEGORY_ACCESS.seed).toEqual([1, 2])
    expect(CATEGORY_ACCESS.growth).toEqual([1, 2, 3])
    expect(CATEGORY_ACCESS.enterprise).toEqual([1, 2, 3, 4, 5])
  })

  it('every document has a valid status', () => {
    const validStatuses = ['uploaded', 'pending', 'missing', 'draft', 'awaiting', 'verified', 'rejected', 'archived']
    governanceDocs.forEach((d) => {
      expect(validStatuses).toContain(d.status)
    })
  })
})
