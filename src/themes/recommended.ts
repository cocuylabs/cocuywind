import { ensureThemeContrast } from '../contrast.js'
import type { Theme } from '../types.js'
import { builtinThemes, claudeThemes } from './builtin/index.js'
import { tweakcnThemes } from './tweakcn/index.js'

/**
 * Eight themes a restaurant can start from, named after kitchens instead of
 * colours or products (waitless plan 042, E4). Each is derived from a library
 * theme and passed through `ensureThemeContrast`, so every text pair — button
 * text included — is AA in both modes. The source themes stay untouched:
 * tweakcn ports are exact copies and are not ours to edit, which is why the
 * fix lives here and not in `tangerine.ts`.
 */
const RECOMMENDED_SOURCES = [
  { name: 'clasico', label: 'Clásico', source: 'default' },
  { name: 'trattoria', label: 'Trattoria', source: 'tw-red' },
  { name: 'parrilla', label: 'Parrilla', source: 'terracotta' },
  { name: 'huerta', label: 'Huerta', source: 'forest' },
  { name: 'marisqueria', label: 'Marisquería', source: 'ocean' },
  { name: 'cafe', label: 'Café', source: 'mocha-mousse' },
  { name: 'taqueria', label: 'Taquería', source: 'tangerine' },
  { name: 'bistro', label: 'Bistró', source: 'graphite' },
] as const

const LIBRARY: Theme[] = [...builtinThemes, ...claudeThemes, ...tweakcnThemes]

function deriveRecommended({ name, label, source }: (typeof RECOMMENDED_SOURCES)[number]): Theme {
  const base = LIBRARY.find(theme => theme.name === source)
  if (!base) throw new Error(`cocuywind: recommended theme "${name}" points at missing theme "${source}"`)
  return { ...ensureThemeContrast(base), name, label }
}

export const recommendedThemes: Theme[] = RECOMMENDED_SOURCES.map(deriveRecommended)

/** The library theme each recommended one was derived from, by name. */
export const recommendedThemeSources: Record<string, string> = Object.fromEntries(
  RECOMMENDED_SOURCES.map(({ name, source }) => [name, source]),
)
