/**
 * WCAG 2.2 AA contrast for the themes that are ours.
 *
 * builtin + claude themes must pass every pair in `contrastReport` — text
 * 4.5:1, ring and main button 3:1 — in both modes: fix the theme, don't flag
 * it. tweakcn ports are exact copies (Apache 2.0) and community themes are
 * user-submitted, so their results are data (`THEME_CONTRAST`, see
 * contrast-snapshot.test.ts) and consumers repair them with
 * `ensureThemeContrast` before use.
 */
import { describe, it, expect } from 'vitest'
import { builtinThemes, claudeThemes } from '../src/themes/index.js'
import { contrastReport } from '../src/contrast.js'
import type { Theme } from '../src/types.js'

function failures(themes: Theme[]): string[] {
  const out: string[] = []
  for (const theme of themes) {
    const report = contrastReport(theme)
    for (const mode of ['light', 'dark'] as const) {
      for (const pair of report[mode]) {
        if (!pair.passes) out.push(`${theme.name}.${mode}:${pair.fg}/${pair.bg} ${pair.ratio.toFixed(2)}`)
      }
    }
  }
  return out
}

describe('WCAG AA contrast — builtin themes', () => {
  it('every pair passes in both modes', () => {
    expect(failures(builtinThemes)).toEqual([])
  })
})

describe('WCAG AA contrast — claude themes', () => {
  it('every pair passes in both modes', () => {
    expect(failures(claudeThemes)).toEqual([])
  })
})
