import type { Theme, StoredTheme, ThemeFonts, ThemePattern } from './types.js'
import { PATTERN_TYPES } from './types.js'
import { resolveTokens, TOKEN_KEYS } from './tokens.js'
import { resolveColor } from './colors.js'
import { parseColorToRgb } from './contrast.js'

export interface ThemeValidationResult {
  valid: boolean
  errors: string[]
}

/*
 * A StoredTheme is written by a dashboard user and later interpolated into a
 * <style> element on a public page, so every value that reaches CSS is checked
 * against a strict shape — never a blocklist. None of these allow `;`, `{`,
 * `}`, `<`, `>` or `\`, which is what it takes to leave a declaration.
 */
const MAX_VALUE_LENGTH = 200
// Full system font stacks (emoji fallbacks included) run past 300 characters.
const MAX_FONT_LENGTH = 500
const SAFE_FONT = /^[A-Za-z0-9 '",.()_-]+$/
const SAFE_RADIUS = /^\d*\.?\d+(rem|px|em|%)?$/
const SAFE_VAR_REF = /^var\(--[a-z0-9-]+\)$/
const SAFE_BG_IMAGE =
  /^url\((['"]?)(https?:\/\/[^'"()\s<>;{}\\]+|data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+)\1\)$/
const PATTERN_TINTS = ['primary', 'secondary', 'accent'] as const
const PATTERN_SIZES = ['sm', 'md', 'lg'] as const

function isString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= MAX_VALUE_LENGTH
}

/** A resolved CSS color the contrast parser understands (oklch, hex, rgb, hsl). */
export function isSafeColor(value: unknown): value is string {
  return isString(value) && parseColorToRgb(value) !== null
}

export function isSafeFontFamily(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= MAX_FONT_LENGTH && SAFE_FONT.test(value)
}

export function isSafeRadius(value: unknown): value is string {
  return isString(value) && SAFE_RADIUS.test(value)
}

export function isSafeBackgroundImage(value: unknown): value is string {
  if (value === 'none') return true
  return typeof value === 'string' && value.length <= 4096 && SAFE_BG_IMAGE.test(value)
}

function isOpacity(value: unknown): boolean {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1
}

function isSafePatternColor(value: unknown): boolean {
  if (!isString(value)) return false
  return SAFE_VAR_REF.test(value) || parseColorToRgb(resolveColor(value as Parameters<typeof resolveColor>[0])) !== null
}

function includes<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (list as readonly string[]).includes(value)
}

function validatePattern(value: unknown, errors: string[]): void {
  if (!value || typeof value !== 'object') {
    errors.push('Missing "pattern"')
    return
  }
  const p = value as Record<string, unknown>
  if (!includes(PATTERN_TYPES, p.type)) errors.push('Invalid "pattern.type"')
  if (p.tint !== undefined && !includes(PATTERN_TINTS, p.tint)) errors.push('Invalid "pattern.tint"')
  if (p.size !== undefined && !includes(PATTERN_SIZES, p.size)) errors.push('Invalid "pattern.size"')
  if (p.opacity !== undefined && !isOpacity(p.opacity)) errors.push('Invalid "pattern.opacity"')
  if (p.darkOpacity !== undefined && !isOpacity(p.darkOpacity)) errors.push('Invalid "pattern.darkOpacity"')
  if (p.color !== undefined && !isSafePatternColor(p.color)) errors.push('Invalid "pattern.color"')
}

function validateFonts(value: unknown, errors: string[]): void {
  if (!value || typeof value !== 'object') {
    errors.push('Missing "fonts"')
    return
  }
  const f = value as Record<string, unknown>
  for (const key of Object.keys(f)) {
    if (key !== 'body' && key !== 'heading') errors.push(`Unknown "fonts.${key}"`)
    else if (f[key] !== undefined && !isSafeFontFamily(f[key])) errors.push(`Invalid "fonts.${key}"`)
  }
}

function validateStyles(value: unknown, errors: string[]): void {
  if (!value || typeof value !== 'object') {
    errors.push('Missing "styles"')
    return
  }
  const styles = value as Record<string, unknown>
  for (const mode of ['light', 'dark'] as const) {
    const tokens = styles[mode]
    if (!tokens || typeof tokens !== 'object') {
      errors.push(`Missing "styles.${mode}"`)
      continue
    }
    const t = tokens as Record<string, unknown>
    for (const key of Object.keys(t)) {
      if (!(TOKEN_KEYS as string[]).includes(key)) errors.push(`Unknown "styles.${mode}.${key}"`)
    }
    for (const key of TOKEN_KEYS) {
      if (!isSafeColor(t[key])) errors.push(`Missing or invalid color "styles.${mode}.${key}"`)
    }
  }
}

/**
 * Validates a value as a well-formed StoredTheme whose every CSS-bound value
 * has a safe shape: colors parse, fonts/radius match a strict pattern, the
 * pattern is a known type, and `backgroundImage` is an http(s) or data-image URL.
 *
 * `storedThemeToCSS` and `themeCssVars` run this themselves; call it to reject
 * a theme before saving it.
 */
export function validateStoredTheme(stored: unknown): ThemeValidationResult {
  const errors: string[] = []

  if (!stored || typeof stored !== 'object') {
    return { valid: false, errors: ['Value is not an object'] }
  }

  const s = stored as Record<string, unknown>

  if (!isString(s.name)) errors.push('Missing or invalid "name"')
  if (!isSafeRadius(s.radius)) errors.push('Missing or invalid "radius"')
  if (s.backgroundImage !== undefined && !isSafeBackgroundImage(s.backgroundImage)) {
    errors.push('Invalid "backgroundImage"')
  }
  validateStyles(s.styles, errors)
  validateFonts(s.fonts, errors)
  validatePattern(s.pattern, errors)

  return { valid: errors.length === 0, errors }
}

/**
 * Reads a StoredTheme from its JSON text (or an already-parsed value).
 * Returns null when it is missing, not JSON, or fails `validateStoredTheme`.
 */
export function parseStoredTheme(value: unknown): StoredTheme | null {
  let candidate = value
  if (typeof value === 'string') {
    try {
      candidate = JSON.parse(value)
    } catch {
      return null
    }
  }
  return validateStoredTheme(candidate).valid ? (candidate as StoredTheme) : null
}

/**
 * Theme object → StoredTheme (for DB persistence).
 * Resolves all ColorToken references to CSS values.
 */
export function serializeTheme(theme: Theme): StoredTheme {
  const stored: StoredTheme = {
    name: theme.name,
    styles: {
      light: resolveTokens(theme.light),
      dark:  resolveTokens(theme.dark),
    },
    fonts: theme.fonts ?? {},
    pattern: theme.pattern ?? { type: 'none' },
    radius: theme.radius ?? '0.5rem',
  }

  // Carry over source metadata if present (from createTheme or preset usage)
  const t = theme as Theme & {
    _source?: StoredTheme['_source']
    _presetName?: string
    _generatorConfig?: StoredTheme['_generatorConfig']
    _overlayConfig?: StoredTheme['_overlayConfig']
    _sourceName?: string
  }

  if (theme.backgroundImage) stored.backgroundImage = theme.backgroundImage
  if (t._source)          stored._source          = t._source
  if (t._presetName)      stored._presetName      = t._presetName
  if (t._generatorConfig) stored._generatorConfig = t._generatorConfig
  if (t._overlayConfig)   stored._overlayConfig   = t._overlayConfig
  if (t._sourceName)      stored._sourceName      = t._sourceName

  return stored
}

/**
 * StoredTheme → Theme object (for passing to generateCSS / ThemeProvider).
 * Stored values are already resolved CSS strings, so they're treated as RawColor.
 */
export function deserializeTheme(stored: StoredTheme): Theme {
  const { name, styles, fonts, pattern, radius } = stored

  if (!styles?.light || !styles?.dark) {
    throw new Error(`deserializeTheme: stored theme "${name}" is missing styles.light / styles.dark`)
  }

  const theme: Theme = {
    name,
    light: { ...styles.light } as unknown as Theme['light'],
    dark:  { ...styles.dark } as unknown as Theme['dark'],
    fonts: fonts as ThemeFonts,
    pattern: pattern as ThemePattern,
    radius,
  }

  const extra = theme as Theme & Partial<Pick<StoredTheme, '_sourceName' | '_presetName' | '_overlayConfig' | '_generatorConfig'>>
  if (stored.backgroundImage)   theme.backgroundImage   = stored.backgroundImage
  if (stored._sourceName)       extra._sourceName       = stored._sourceName
  if (stored._presetName)       extra._presetName       = stored._presetName
  if (stored._overlayConfig)    extra._overlayConfig    = stored._overlayConfig
  if (stored._generatorConfig)  extra._generatorConfig  = stored._generatorConfig

  return theme
}
