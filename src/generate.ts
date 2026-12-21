import type { Theme, StoredTheme } from './types.js'
import { patternToCssVars } from './patterns.js'
import { FONT_ADJUSTMENTS } from './fonts.js'
import { TOKEN_TO_CSS_VAR, TOKEN_KEYS } from './tokens.js'
import { serializeTheme, validateStoredTheme } from './serialize.js'

export { generateThemeVariables, resolveTokens } from './tokens.js'

/**
 * Strips the 'em' unit from a fontSize string and returns the unitless scale factor.
 * '1.2em' → '1.2', '0.82em' → '0.82'. Returns undefined if input is undefined.
 */
function toScale(fontSize: string | undefined): string | undefined {
  return fontSize ? fontSize.replace('em', '') : undefined
}

/**
 * Decorative layers (patterns, background images) are noise for users who ask
 * the OS for higher contrast, and they fight the system palette under forced
 * colors — switch them off in both cases.
 */
const A11Y_MEDIA_BLOCK = [
  '@media (forced-colors: active), (prefers-contrast: more) {',
  '  :root {',
  '    --pattern-image: none;',
  '    --bg-image: none;',
  '  }',
  '}',
]

/**
 * Theme-aware shadow color per mode. Light mode tints the shadow with the
 * theme's foreground (subtle hue-matched depth instead of flat gray); dark
 * mode uses near-black at higher strength — light-tinted shadows read as
 * glows on dark surfaces.
 */
export const SHADOW_COLOR: Record<'light' | 'dark', string> = {
  light: 'color-mix(in oklch, var(--foreground) 15%, transparent)',
  dark: 'color-mix(in oklch, black 50%, transparent)',
}

/**
 * Elevation scale — all steps reference `--shadow-color`, so `.dark` only
 * needs to override that one var. Consumers use them directly
 * (`box-shadow: var(--shadow-md)`) or via Tailwind's `shadow-*` utilities
 * (mapped in the emitted `@theme inline` block).
 */
export const SHADOW_SCALE: Record<string, string> = {
  '--shadow-sm': '0 1px 2px 0 var(--shadow-color)',
  '--shadow-md': '0 4px 8px -2px var(--shadow-color), 0 2px 4px -2px var(--shadow-color)',
  '--shadow-lg': '0 12px 24px -6px var(--shadow-color), 0 4px 8px -4px var(--shadow-color)',
  '--shadow-xl': '0 24px 48px -12px var(--shadow-color)',
}

export type ColorMode = 'light' | 'dark'

export interface ThemeCssVarsOptions {
  /**
   * Whether the background pattern is on. Off emits the explicit off-values
   * (`none` / `auto` / `0 0`) so a snapshot applied inline clears a stale
   * pattern. Default true.
   */
  pattern?: boolean
}

/**
 * Every CSS custom property a StoredTheme sets, for one color mode — the one
 * place that maps a theme to CSS. `storedThemeToCSS` (the saved page) is
 * built from it, and a live preview applies the same map inline, so the two
 * cannot drift.
 *
 * Returns null when the theme fails `validateStoredTheme`.
 */
export function themeCssVars(
  stored: StoredTheme,
  mode: ColorMode,
  options?: ThemeCssVarsOptions,
): Record<string, string> | null {
  if (!validateStoredTheme(stored).valid) return null
  const { styles, fonts, pattern, radius } = stored
  const vars: Record<string, string> = {}

  for (const key of TOKEN_KEYS) vars[TOKEN_TO_CSS_VAR[key]] = styles[mode][key]

  vars['--radius'] = radius
  vars['--radius-sm'] = 'calc(var(--radius) - 4px)'
  vars['--radius-md'] = 'var(--radius)'
  vars['--radius-lg'] = 'calc(var(--radius) + 4px)'
  vars['--radius-xl'] = 'calc(var(--radius) + 8px)'

  if (fonts.body) {
    vars['--font-body'] = fonts.body
    vars['--font-sans'] = 'var(--font-body)'
    const adj = FONT_ADJUSTMENTS[fonts.body]
    if (adj?.fontSize)      vars['--font-body-scale'] = toScale(adj.fontSize) as string
    if (adj?.letterSpacing) vars['--font-body-tracking'] = adj.letterSpacing
  }
  if (fonts.heading) {
    vars['--font-heading'] = fonts.heading
    const adj = FONT_ADJUSTMENTS[fonts.heading]
    if (adj?.fontSize)      vars['--font-heading-scale'] = toScale(adj.fontSize) as string
    if (adj?.letterSpacing) vars['--font-heading-tracking'] = adj.letterSpacing
  }

  const patternVars = patternToCssVars(options?.pattern === false ? undefined : pattern, { mode })
  vars['--pattern-image'] = patternVars['--pattern-image']
  vars['--pattern-size'] = patternVars['--pattern-size']
  vars['--pattern-position'] = patternVars['--pattern-position'] ?? '0 0'

  vars['--bg-image'] = stored.backgroundImage ?? 'none'

  vars['--shadow-color'] = SHADOW_COLOR[mode]
  Object.assign(vars, SHADOW_SCALE)

  return vars
}

function declarations(vars: Record<string, string>): string[] {
  return Object.entries(vars).map(([cssVar, value]) => `  ${cssVar}: ${value};`)
}

/**
 * Runtime CSS for a StoredTheme: `:root` holds the light values, `.dark` only
 * what changes. Ideal for Astro SSR: `<style set:html={storedThemeToCSS(stored)} />`.
 *
 * Returns '' when the theme fails `validateStoredTheme` — the value comes from
 * a database and ends up inside a <style> element.
 */
export function storedThemeToCSS(stored: StoredTheme): string {
  const light = themeCssVars(stored, 'light')
  const dark = themeCssVars(stored, 'dark')
  if (!light || !dark) return ''

  const darkOnly = Object.fromEntries(Object.entries(dark).filter(([key, value]) => light[key] !== value))

  const lines = [':root {', ...declarations(light), '}', '']
  if (stored.fonts.body) lines.push(':root { font-family: var(--font-body); }', '')
  lines.push('h1, h2, h3, h4, h5, h6 { font-family: var(--font-heading, inherit); }', '')
  lines.push('.dark {', ...declarations(darkOnly), '}', '')
  lines.push(...A11Y_MEDIA_BLOCK)
  return lines.join('\n')
}

/** Runtime CSS for an in-memory Theme — `storedThemeToCSS(serializeTheme(theme))`. */
export function generateCSS(theme: Theme): string {
  return storedThemeToCSS(serializeTheme(theme))
}

/**
 * Tailwind v4 mapping from the theme's CSS vars to utilities (`bg-primary`,
 * `rounded-lg`, `shadow-md`, `font-heading`…). It is build-time CSS: put it in
 * the app's stylesheet that Tailwind compiles — `@theme` does nothing inside
 * a runtime <style>, which is why the emitters above leave it out.
 */
export const TAILWIND_THEME_BRIDGE = [
  '@theme inline {',
  ...TOKEN_KEYS.map(key => `  ${TOKEN_TO_CSS_VAR[key].replace('--', '--color-')}: var(${TOKEN_TO_CSS_VAR[key]});`),
  '  --radius-sm: calc(var(--radius) - 4px);',
  '  --radius-md: var(--radius);',
  '  --radius-lg: calc(var(--radius) + 4px);',
  '  --radius-xl: calc(var(--radius) + 8px);',
  ...Object.keys(SHADOW_SCALE).map(cssVar => `  ${cssVar}: var(${cssVar});`),
  '  --font-sans: var(--font-body);',
  '  --font-heading: var(--font-heading);',
  '}',
].join('\n')
