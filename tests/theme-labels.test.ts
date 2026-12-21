/**
 * Theme names are what a restaurant owner reads in the palette library
 * (waitless plan 042, E4): no product or brand names, and no two palettes
 * sharing a name in the same language.
 */
import { describe, it, expect } from 'vitest'
import es from '../src/i18n/theme-labels.es.json'
import en from '../src/i18n/theme-labels.en.json'
import pt from '../src/i18n/theme-labels.pt.json'

const BRANDS = /\b(T3|Twitter|Supabase|Claude|Doom|Catppuccin|Kodama|Shadcn|Wikipedia|Bain|Aryze|Aldo Rebelo|Autoblog|Linear)\b/i

describe.each([['es', es], ['en', en], ['pt', pt]] as const)('theme labels (%s)', (_lang, labels) => {
  const values = Object.values(labels as Record<string, string>)

  it('has no brand or product names', () => {
    expect(values.filter(v => BRANDS.test(v))).toEqual([])
  })

  it('has no duplicate names', () => {
    const seen = new Map<string, number>()
    for (const v of values) seen.set(v, (seen.get(v) ?? 0) + 1)
    expect([...seen].filter(([, n]) => n > 1).map(([v]) => v)).toEqual([])
  })
})
