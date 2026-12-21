/**
 * The recommended themes are the ones a restaurant is steered to (waitless
 * plan 042, E4), so "recommended" is a promise: every text pair, button text
 * included, is AA (4.5:1) and the main button stands out from the page
 * (3:1) — in both modes, since the menu can be shown light or dark.
 */
import { describe, it, expect } from 'vitest'
import { recommendedThemes } from '../src/themes/index.js'
import { resolveTokens } from '../src/generate.js'
import { contrastRatio, CONTRAST_AA_TEXT, CONTRAST_AA_UI } from '../src/contrast.js'

const TEXT_PAIRS: [string, string][] = [
  ['foreground', 'background'],
  ['cardForeground', 'card'],
  ['primaryForeground', 'primary'],
  ['secondaryForeground', 'secondary'],
  ['mutedForeground', 'muted'],
  ['accentForeground', 'accent'],
]

function failures(): string[] {
  const out: string[] = []
  for (const theme of recommendedThemes) {
    for (const mode of ['light', 'dark'] as const) {
      const t = resolveTokens(theme[mode])
      for (const [fg, bg] of TEXT_PAIRS) {
        const r = contrastRatio(t[fg], t[bg])
        if (Number.isNaN(r) || r < CONTRAST_AA_TEXT) out.push(`${theme.name}.${mode}:${fg} ${r.toFixed(2)}`)
      }
      const button = contrastRatio(t.primary, t.background)
      if (Number.isNaN(button) || button < CONTRAST_AA_UI) out.push(`${theme.name}.${mode}:primary-vs-background ${button.toFixed(2)}`)
    }
  }
  return out
}

describe('recommended themes', () => {
  it('are eight, with unique names', () => {
    expect(recommendedThemes).toHaveLength(8)
    expect(new Set(recommendedThemes.map(t => t.name)).size).toBe(8)
  })

  it('are complete looks: body font, heading font and radius', () => {
    for (const theme of recommendedThemes) {
      expect(theme.fonts?.body, theme.name).toBeTruthy()
      expect(theme.fonts?.heading, theme.name).toBeTruthy()
      expect(theme.radius, theme.name).toBeTruthy()
    }
  })

  it('pass AA text and button contrast in light and dark', () => {
    expect(failures()).toEqual([])
  })
})
