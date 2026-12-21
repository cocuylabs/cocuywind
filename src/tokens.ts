import { resolveColor } from './colors.js'
import type { ThemeTokens, ResolvedTokens } from './types.js'

/** Maps camelCase token names to CSS custom property names */
export const TOKEN_TO_CSS_VAR: Record<keyof ThemeTokens, string> = {
  background:          '--background',
  foreground:          '--foreground',
  card:                '--card',
  cardForeground:      '--card-foreground',
  popover:             '--popover',
  popoverForeground:   '--popover-foreground',
  primary:             '--primary',
  primaryForeground:   '--primary-foreground',
  secondary:           '--secondary',
  secondaryForeground: '--secondary-foreground',
  muted:               '--muted',
  mutedForeground:     '--muted-foreground',
  accent:              '--accent',
  accentForeground:    '--accent-foreground',
  destructive:         '--destructive',
  destructiveForeground: '--destructive-foreground',
  border:              '--border',
  input:               '--input',
  ring:                '--ring',
}

export const TOKEN_KEYS = Object.keys(TOKEN_TO_CSS_VAR) as (keyof ThemeTokens)[]

/**
 * Resolves all ThemeTokens to a flat Record of CSS var → CSS value.
 */
export function generateThemeVariables(tokens: ThemeTokens): Record<string, string> {
  const result: Record<string, string> = {}
  for (const key of TOKEN_KEYS) {
    result[TOKEN_TO_CSS_VAR[key]] = resolveColor(tokens[key])
  }
  return result
}

/** Resolve all tokens in a ThemeTokens to their CSS values */
export function resolveTokens(tokens: ThemeTokens): ResolvedTokens {
  const result: ResolvedTokens = {}
  for (const key of TOKEN_KEYS) {
    result[key] = resolveColor(tokens[key])
  }
  return result
}
