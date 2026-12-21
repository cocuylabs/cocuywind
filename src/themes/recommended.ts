import { ensureThemeContrast } from '../contrast.js'
import type { Theme } from '../types.js'
import { FONTS } from '../fonts.js'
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
/*
 * Each one is a complete look — colours, type and shape — so picking a
 * recommended theme never inherits whatever fonts the source palette had.
 */
const RECOMMENDED_SOURCES = [
  { name: 'clasico',     source: 'default',      body: FONTS.INTER,        heading: FONTS.PLAYFAIR,         radius: '0.5rem' },
  { name: 'trattoria',   source: 'tw-red',       body: FONTS.LORA,         heading: FONTS.DM_SERIF,         radius: '0.25rem' },
  { name: 'parrilla',    source: 'terracotta',   body: FONTS.DM_SANS,      heading: FONTS.BEBAS_NEUE,       radius: '0.25rem' },
  { name: 'huerta',      source: 'forest',       body: FONTS.NUNITO,       heading: FONTS.FRAUNCES,         radius: '0.75rem' },
  { name: 'marisqueria', source: 'ocean',        body: FONTS.MANROPE,      heading: FONTS.JOSEFIN_SANS,     radius: '0.75rem' },
  { name: 'cafe',        source: 'mocha-mousse', body: FONTS.PLUS_JAKARTA, heading: FONTS.INSTRUMENT_SERIF, radius: '1rem' },
  { name: 'taqueria',    source: 'tangerine',    body: FONTS.POPPINS,      heading: FONTS.RIGHTEOUS,        radius: '0.75rem' },
  { name: 'bistro',      source: 'graphite',     body: FONTS.GEIST,        heading: FONTS.CORMORANT,        radius: '0.125rem' },
] as const

const LIBRARY: Theme[] = [...builtinThemes, ...claudeThemes, ...tweakcnThemes]

function deriveRecommended({ name, source, body, heading, radius }: (typeof RECOMMENDED_SOURCES)[number]): Theme {
  const base = LIBRARY.find(theme => theme.name === source)
  if (!base) throw new Error(`cocuywind: recommended theme "${name}" points at missing theme "${source}"`)
  return { ...ensureThemeContrast(base).theme, name, fonts: { body, heading }, radius }
}

export const recommendedThemes: Theme[] = RECOMMENDED_SOURCES.map(deriveRecommended)

/** The library theme each recommended one was derived from, by name. */
export const recommendedThemeSources: Record<string, string> = Object.fromEntries(
  RECOMMENDED_SOURCES.map(({ name, source }) => [name, source]),
)
