/**
 * `THEME_CONTRAST` is data, generated from `contrastReport`. Regenerate with
 * `pnpm contrast:snapshot` after adding or changing a theme.
 */
import { describe, it, expect } from 'vitest'
import { writeFileSync } from 'node:fs'
import { themes, communityThemes, recommendedThemes } from '../src/themes/index.js'
import { THEME_CONTRAST } from '../src/themes/contrast.js'
import { contrastReport } from '../src/contrast.js'

const SNAPSHOT = new URL('../src/themes/contrast.generated.json', import.meta.url)

function live(): Record<string, { light: boolean; dark: boolean }> {
  const entries = [...themes, ...communityThemes, ...recommendedThemes]
    .map(theme => [theme.name, contrastReport(theme).passes] as const)
    .sort(([a], [b]) => a.localeCompare(b))
  return Object.fromEntries(entries)
}

describe('THEME_CONTRAST', () => {
  it('matches contrastReport for every theme', () => {
    const current = live()
    if (process.env.UPDATE_CONTRAST) writeFileSync(SNAPSHOT, JSON.stringify(current, null, 2) + '\n')
    else expect(THEME_CONTRAST).toEqual(current)
  })
})
