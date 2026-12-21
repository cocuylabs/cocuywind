// ─── Types ────────────────────────────────────────────────────────────────────
export type {
  TailwindColor,
  TailwindShade,
  TailwindToken,
  RawColor,
  ColorToken,
  ThemeTokens,
  ThemeFonts,
  PatternType,
  ThemePattern,
  Theme,
  ResolvedTokens,
  StoredTheme,
} from './types.js'
export { raw, PATTERN_TYPES } from './types.js'

// ─── Version ──────────────────────────────────────────────────────────────────
export { COCUYWIND_VERSION } from './version.js'

// ─── Colors ───────────────────────────────────────────────────────────────────
export { TAILWIND_COLORS, resolveColor } from './colors.js'

// ─── CSS Generation ───────────────────────────────────────────────────────────
export {
  generateCSS,
  generateThemeVariables,
  storedThemeToCSS,
  themeCssVars,
  resolveTokens,
  SHADOW_COLOR,
  SHADOW_SCALE,
  TAILWIND_THEME_BRIDGE,
} from './generate.js'
export type { ColorMode, ThemeCssVarsOptions } from './generate.js'

// ─── Factory ──────────────────────────────────────────────────────────────────
export { createTheme, extendTheme, defineTheme } from './factory.js'
export type { CreateThemeConfig } from './factory.js'

// ─── Contrast ─────────────────────────────────────────────────────────────────
export {
  contrastRatio,
  meetsContrast,
  ensureContrast,
  ensureThemeContrast,
  contrastReport,
  parseColorToRgb,
  relativeLuminance,
  CONTRAST_AA_TEXT,
  CONTRAST_AA_LARGE_TEXT,
  CONTRAST_AA_UI,
} from './contrast.js'
export type {
  Rgb,
  ContrastMode,
  ContrastOptions,
  ContrastPair,
  ContrastReport,
  ContrastAdjustment,
  ContrastRepair,
} from './contrast.js'

// ─── Vividness ────────────────────────────────────────────────────────────────
export { adjustVividness, VIVIDNESS_PRESETS } from './vividness.js'
export type { VividnessPreset, AdjustVividnessOptions } from './vividness.js'

// ─── Serialization ────────────────────────────────────────────────────────────
export {
  serializeTheme,
  deserializeTheme,
  validateStoredTheme,
  parseStoredTheme,
  isSafeColor,
  isSafeFontFamily,
  isSafeRadius,
  isSafeBackgroundImage,
} from './serialize.js'
export type { ThemeValidationResult } from './serialize.js'

// ─── Theme Stealing ───────────────────────────────────────────────────────────
export {
  themeFromCSSVars,
  themeFromCSS,
  themeFromSnippetOutput,
  browserSnippet,
  bookmarkletUrl,
} from './steal.js'
export type { StealMeta } from './steal.js'

// ─── TweakCN Theme Stealing ───────────────────────────────────────────────────
export {
  themeFromTweakCNItem,
  fetchTweakCNTheme,
  fetchTweakCNRegistry,
  fetchAllTweakCNThemes,
  tweakcnSnippet,
  tweakcnBookmarkletUrl,
} from './steal-tweakcn.js'
export type { TweakCNThemeItem, TweakCNRegistryEntry } from './steal-tweakcn.js'

// ─── Fonts ────────────────────────────────────────────────────────────────────
export { FONTS, FONT_ADJUSTMENTS, googleFontsUrl } from './fonts.js'
export type { FontFamily, FontKey, FontAdjustment } from './fonts.js'

// ─── Patterns ─────────────────────────────────────────────────────────────────
export {
  generatePattern,
  patternToCssVars,
  PATTERN_TINT_OPACITY_MULTIPLIER,
  PATTERN_MAX_EFFECTIVE_OPACITY,
} from './patterns.js'
export type { PatternStyle, PatternCssVars, PatternCssVarsOptions } from './patterns.js'

// ─── i18n ─────────────────────────────────────────────────────────────────────
export { THEME_LABELS, themeLabel } from './labels.js'
export type { ThemeLabelLocale } from './labels.js'
export { default as themeCategoryLabelsEn } from './i18n/theme-category-labels.en.json'
export { default as themeCategoryLabelsEs } from './i18n/theme-category-labels.es.json'
export { default as themeCategoryLabelsPt } from './i18n/theme-category-labels.pt.json'

// ─── Themes ───────────────────────────────────────────────────────────────────
export { themes, builtinThemes, tweakcnThemes, communityThemes, tailwindBasicThemes, claudeThemes, recommendedThemes, recommendedThemeSources } from './themes/index.js'
export { THEME_CONTRAST } from './themes/contrast.js'
export type { ThemeContrast } from './themes/contrast.js'

// Built-in themes
export {
  defaultTheme,
  oceanTheme,
  forestTheme,
  sunsetTheme,
  midnightTheme,
  roseTheme,
  amberTheme,
  indigoTheme,
  tealTheme,
  candyTheme,
} from './themes/builtin/index.js'

// TweakCN themes
export {
  modernMinimalTheme,
  violetBloomTheme,
  t3ChatTheme,
  twitterTheme,
  mochaMousseTheme,
  bubblegumTheme,
  amethystHazeTheme,
  notebookTheme,
  doom64Theme,
  catppuccinTheme,
  graphiteTheme,
  perpetuityTheme,
  kodamaGroveTheme,
  cosmicNightTheme,
  tangerineTheme,
  quantumRoseTheme,
  natureTheme,
  boldTechTheme,
  elegantLuxuryTheme,
  amberMinimalTheme,
  supabaseTheme,
  neoBrutalismTheme,
  solarDuskTheme,
  claymorphismTheme,
  cyberpunkTheme,
  pastelDreamsTheme,
  cleanSlateTheme,
  caffeineTheme,
  oceanBreezeTheme,
  retroArcadeTheme,
  midnightBloomTheme,
  candylandTheme,
  northernLightsTheme,
  vintagePaperTheme,
  sunsetHorizonTheme,
  starryNightTheme,
  claudeTheme,
} from './themes/tweakcn/index.js'
