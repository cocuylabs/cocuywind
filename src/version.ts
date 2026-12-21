/**
 * The published package version, baked in at build time by tsup (`define`).
 * Builds are deterministic — no date or commit hash — so rebuilding never
 * changes the output. 'dev' when running from source (vitest, playground).
 *
 * Consumers surface it (a <meta> tag, the preview message) to tell which
 * build is live.
 */
declare const __COCUYWIND_VERSION__: string | undefined

export const COCUYWIND_VERSION: string =
  typeof __COCUYWIND_VERSION__ !== 'undefined' ? __COCUYWIND_VERSION__ : 'dev'
