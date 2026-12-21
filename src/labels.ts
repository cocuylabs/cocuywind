import en from './i18n/theme-labels.en.json'
import es from './i18n/theme-labels.es.json'
import pt from './i18n/theme-labels.pt.json'

export type ThemeLabelLocale = 'en' | 'es' | 'pt'

/** Display names by theme `name`, per locale — the only place theme names live. */
export const THEME_LABELS: Record<ThemeLabelLocale, Record<string, string>> = { en, es, pt }

/**
 * Display name of a theme. Unknown locales fall back to English, and a theme
 * with no entry (a custom or stolen one) shows its machine `name`.
 */
export function themeLabel(name: string, locale: string = 'en'): string {
  const lang = locale.slice(0, 2) as ThemeLabelLocale
  return THEME_LABELS[lang]?.[name] ?? THEME_LABELS.en[name] ?? name
}
