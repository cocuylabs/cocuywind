/**
 * Theme names are what a restaurant owner reads in the palette library
 * (waitless plan 042, E4): no product or brand names, and no two palettes
 * sharing a name in the same language.
 */
import { describe, it, expect } from 'vitest'
import es from '../src/i18n/theme-labels.es.json'
import en from '../src/i18n/theme-labels.en.json'
import pt from '../src/i18n/theme-labels.pt.json'
import { themes, communityThemes, recommendedThemes } from '../src/themes/index.js'
import { themeLabel } from '../src/labels.js'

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

describe('theme labels cover the library', () => {
  const all = [...themes, ...communityThemes, ...recommendedThemes].map(t => t.name)

  it.each([['es', es], ['en', en], ['pt', pt]] as const)('every theme has a %s label and no label is orphaned', (_lang, labels) => {
    const keys = Object.keys(labels)
    expect(all.filter(name => !keys.includes(name))).toEqual([])
    expect(keys.filter(key => !all.includes(key))).toEqual([])
  })

  it('themeLabel falls back to English, then to the machine name', () => {
    expect(themeLabel('clasico', 'es')).toBe(es.clasico)
    expect(themeLabel('clasico', 'fr')).toBe(en.clasico)
    expect(themeLabel('custom-blue', 'es')).toBe('custom-blue')
  })
})
