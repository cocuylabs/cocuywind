import { describe, it, expect } from 'vitest'
import { serializeTheme, deserializeTheme, validateStoredTheme, parseStoredTheme } from '../src/serialize.js'
import { themes, communityThemes, recommendedThemes } from '../src/themes/index.js'
import { oceanTheme } from '../src/themes/builtin/ocean.js'
import { claudeTheme } from '../src/themes/tweakcn/claude.js'
import { createTheme } from '../src/factory.js'

describe('serializeTheme', () => {
  it('produces a StoredTheme with resolved CSS values', () => {
    const stored = serializeTheme(oceanTheme)
    expect(stored.name).toBe('ocean')
    expect(stored.styles.light).toBeDefined()
    expect(stored.styles.dark).toBeDefined()
    expect(stored.radius).toBe('0.5rem')
  })

  it('resolves TailwindToken refs to oklch values in styles', () => {
    const stored = serializeTheme(oceanTheme)
    // All values should be CSS color strings, not TailwindToken strings
    for (const value of Object.values(stored.styles.light)) {
      expect(value).not.toMatch(/^(slate|blue|red|white|black)$/)
      expect(value).not.toMatch(/^[a-z]+-\d+$/)
    }
  })

  it('stores 19 color tokens in light and dark', () => {
    const stored = serializeTheme(oceanTheme)
    expect(Object.keys(stored.styles.light)).toHaveLength(19)
    expect(Object.keys(stored.styles.dark)).toHaveLength(19)
  })

  it('preserves raw oklch values for tweakcn themes', () => {
    const stored = serializeTheme(claudeTheme)
    expect(stored.styles.light.primary).toBe('oklch(0.6471 0.1408 43.64)')
  })

  it('includes a default pattern when none specified', () => {
    const stored = serializeTheme(oceanTheme)
    expect(stored.pattern).toEqual({ type: 'none' })
  })

  it('includes an empty fonts object when none specified', () => {
    const stored = serializeTheme(oceanTheme)
    expect(stored.fonts).toEqual({})
  })
})

describe('deserializeTheme', () => {
  it('restores name', () => {
    const stored = serializeTheme(oceanTheme)
    const restored = deserializeTheme(stored)
    expect(restored.name).toBe(oceanTheme.name)
  })

  it('restores all 19 light and dark tokens', () => {
    const stored = serializeTheme(oceanTheme)
    const restored = deserializeTheme(stored)
    expect(Object.keys(restored.light)).toHaveLength(19)
    expect(Object.keys(restored.dark)).toHaveLength(19)
  })

  it('restores radius', () => {
    const stored = serializeTheme(oceanTheme)
    const restored = deserializeTheme(stored)
    expect(restored.radius).toBe(oceanTheme.radius)
  })
})

describe('serialize → deserialize roundtrip', () => {
  it('is lossless for a builtin theme', () => {
    const stored = serializeTheme(oceanTheme)
    const restored = deserializeTheme(stored)
    const reStored = serializeTheme(restored)

    // The re-serialized styles should match
    expect(reStored.styles.light).toEqual(stored.styles.light)
    expect(reStored.styles.dark).toEqual(stored.styles.dark)
    expect(reStored.radius).toBe(stored.radius)
  })

  it('is lossless for a tweakcn theme', () => {
    const stored = serializeTheme(claudeTheme)
    const restored = deserializeTheme(stored)
    const reStored = serializeTheme(restored)
    expect(reStored.styles.light).toEqual(stored.styles.light)
    expect(reStored.styles.dark).toEqual(stored.styles.dark)
  })

  it('is lossless for a createTheme-generated theme', () => {
    const theme = createTheme({ name: 'test', primary: 'violet', neutral: 'zinc' })
    const stored = serializeTheme(theme)
    const restored = deserializeTheme(stored)
    const reStored = serializeTheme(restored)
    expect(reStored.styles.light).toEqual(stored.styles.light)
    expect(reStored.styles.dark).toEqual(stored.styles.dark)
  })
})

describe('validateStoredTheme — every value that reaches CSS has a safe shape', () => {
  const base = serializeTheme(oceanTheme)

  it('accepts every library theme', () => {
    const invalid = [...themes, ...communityThemes, ...recommendedThemes]
      .map(theme => [theme.name, validateStoredTheme(serializeTheme(theme)).errors] as const)
      .filter(([, errors]) => errors.length > 0)
    expect(invalid).toEqual([])
  })

  it.each([
    ['a color that breaks out of the declaration', { styles: { ...base.styles, light: { ...base.styles.light, primary: 'red;} body{display:none' } } }],
    ['a color that closes the style element', { styles: { ...base.styles, dark: { ...base.styles.dark, ring: '#fff</style><script>' } } }],
    ['an unknown style key', { styles: { ...base.styles, light: { ...base.styles.light, 'x:y;}': 'red' } } }],
    ['a font with a semicolon', { fonts: { body: 'Inter; } body { display: none' } }],
    ['a radius that is not a length', { radius: '1rem; color: red' }],
    ['an unknown pattern type', { pattern: { type: 'evil' } }],
    ['a pattern opacity above 1', { pattern: { type: 'dots', opacity: 3 } }],
    ['a javascript background image', { backgroundImage: "url('javascript:alert(1)')" }],
    ['a background image that breaks out of url()', { backgroundImage: "url('https://a.b/x');}*{color:red" }],
  ])('rejects %s', (_label, patch) => {
    expect(validateStoredTheme({ ...base, ...patch }).valid).toBe(false)
    expect(parseStoredTheme(JSON.stringify({ ...base, ...patch }))).toBeNull()
  })

  it('accepts an https background image and round-trips through JSON', () => {
    const withBg = { ...base, backgroundImage: "url('https://x.supabase.co/storage/v1/object/public/a/b%20c.webp')" }
    expect(parseStoredTheme(JSON.stringify(withBg))).toEqual(withBg)
  })

  it('parseStoredTheme returns null for missing or broken JSON', () => {
    expect(parseStoredTheme(null)).toBeNull()
    expect(parseStoredTheme('{not json')).toBeNull()
  })
})
