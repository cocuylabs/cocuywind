# CONSUMING.md — Integration Contract

This document is the stable contract between `cocuywind` and the apps that depend on it.
There are exactly two integration roles: **admin panel** (writes themes) and **consumer app** (reads themes).

---

## The boundary: `StoredTheme`

`StoredTheme` is the only value that crosses the wire. It is plain JSON — always pre-resolved CSS strings, never Tailwind token refs or library internals. Because a dashboard user writes it and a public page interpolates it into a `<style>` element, consumers render it only through `storedThemeToCSS` / `themeCssVars`, which validate every value first.

```
Admin panel                  Database              Consumer app
──────────────────────────   ───────────────────   ──────────────────────────
ThemePicker → onChange       StoredTheme JSON      storedThemeToCSS(stored)
  ↓                          {                       ↓
serializeTheme(theme)          styles: {           <style>{css}</style>
  ↓ save to DB                   light: {...},     + body background rule
                                 dark:  {...}        (see below)
                               },
                               fonts: {...},
                               pattern: {...},
                               backgroundImage: '…',
                               radius: '0.5rem'
                             }
```

A `StoredTheme` bundles two independent concerns that were set separately in the admin panel:

- **Palette** — the 19 color tokens + radius. These are always present.
- **Style layers** — fonts, pattern, background image. These are optional overrides set independently of the palette. Consumer apps apply them the same way regardless.

---

## Admin panel (Next.js dashboard, etc.)

### Required dependency
```
cocuywind                (runtime, a release tarball URL — the same one every consumer uses)
cocuywind/react          (runtime, for ThemePicker + ThemeProvider)
@radix-ui/react-select   (optional peer — only when you use cocuywind/react)
```

### Minimal integration

```tsx
import { ThemePicker, ThemeProvider, useTheme } from 'cocuywind/react'
import { serializeTheme, builtinThemes } from 'cocuywind'

// 1. Wrap your app
<ThemeProvider themes={builtinThemes} defaultTheme={builtinThemes[0]}>
  <App />
</ThemeProvider>

// 2. Render the picker
function ThemeSettings() {
  const { theme, setTheme } = useTheme()

  const handleSave = async (picked: Theme) => {
    setTheme(picked)                          // live preview
    const stored = serializeTheme(picked)     // resolve all tokens → CSS strings
    await db.saveTheme(stored)                // persist to DB
  }

  return (
    <ThemePicker
      themes={builtinThemes}
      value={theme}
      onChange={handleSave}
      allowCustom
    />
  )
}
```

### Palette vs. style layers

`ThemePicker` separates two independent concerns:

**Palette** — the 19 color tokens and a default radius. The user picks one from the preset swatches grid, or adjusts specific color groups on top of a preset using the custom pickers (`allowCustom`).

**Style layers** — fonts, pattern, radius override, and background image. These compose on top of any palette and are sticky: switching palettes does not reset font or pattern choices — those are the brand's choices, not the palette's. Radius resets to the preset's default when a new palette is selected.

### ThemePicker props

| Prop | Type | Default | Description |
|---|---|---|---|
| `themes` | `Theme[]` | — | Palette presets shown as swatch grid |
| `value` | `Theme` | — | Currently active theme |
| `onChange` | `(theme: Theme) => void` | — | Fires on every change (palette or style) |
| `allowCustom` | `boolean` | `false` | Show custom color pickers (primary / secondary / neutral) |
| `sections` | `ThemePickerSection[]` | `[]` | Style sections to render: `'fonts' \| 'patterns' \| 'radius' \| 'background'` |
| `locale` | `'en' \| 'es' \| 'pt'` | `'en'` | Display language for preset labels |
| `labels` | `Record<string, Record<string, string>>` | — | Preset name overrides; names default to `themeLabel(name, locale)` |
| `className` | `string` | — | CSS class on the root element |

### Custom palette controls

Custom color pickers are **overlays** on top of the active preset. Each control replaces only its own token group — the rest of the preset is preserved. Selecting **Auto** for a group restores the preset's original values for that group. Switching to a different preset resets all custom overrides.

If no preset is active (pure custom mode), the pickers build a full theme from scratch.

| Control | Token group affected | Effect |
|---|---|---|
| Primary color | `primary`, `primaryForeground`, `ring` | Sets the main interactive/brand color |
| Secondary color | `secondary`, `secondaryForeground`, `accent`, `accentForeground` | Overrides the secondary and accent color group. Auto derives from primary. |
| Neutral base | `background`, `foreground`, `card`, `cardForeground`, `popover`, `popoverForeground`, `muted`, `mutedForeground`, `border`, `input` | When set, overrides all backgrounds and surfaces with a desaturated neutral family. `none` keeps the chromatic look where surfaces inherit the primary hue. |

### Style layer controls

| Section key | Default | Effect |
|---|---|---|
| `'radius'` | 0.5rem | Sets `--radius`; component variants derive `sm/md/lg/xl` from it |
| `'fonts'` | System | `body` → `--font-body` on `:root`; `heading` → `--font-heading` on `h1–h6`. 3 system stacks + 29 Google Fonts (11 sans-serif, 9 serif, 5 display, 4 monospace). Fonts with unusual proportions emit `--font-heading-scale` / `--font-heading-tracking` CSS vars for optical correction. |
| `'patterns'` | None | Sets `--pattern-image`, `--pattern-size`, `--pattern-position` CSS vars. Exposes size (SM/MD/LG) and density (Subtle/Normal/Bold) controls when a pattern is active. |
| `'background'` | None | Text input for a CSS `background-image` value. Bare URLs are auto-wrapped in `url('…')`. Sets `--bg-image`. **cocuywind does not manage upload** — your panel handles upload/storage, then the user pastes the URL here. Pattern always overlays on top. |

### Vividness — chroma scaling

`adjustVividness(theme, factor)` scales the chroma (C) component of every OKLCH color token in a theme. It is a post-processing transform — it works on any theme type (factory-generated, TweakCN, stolen) and always returns a new `Theme` with fully resolved raw oklch values.

```ts
import { adjustVividness, VIVIDNESS_PRESETS } from 'cocuywind'

// Named presets
adjustVividness(theme, VIVIDNESS_PRESETS.playful)      // 1.30 — vivid, fun
adjustVividness(theme, VIVIDNESS_PRESETS.vivid)        // 1.15 — slightly boosted
adjustVividness(theme, VIVIDNESS_PRESETS.default)      // 1.00 — no change (short-circuits)
adjustVividness(theme, VIVIDNESS_PRESETS.professional) // 0.75 — muted, corporate
adjustVividness(theme, VIVIDNESS_PRESETS.elegant)      // 0.50 — very muted, sophisticated

// Or use a raw numeric factor
adjustVividness(theme, 0.6)
```

**What is affected:** all 19 color tokens in both `light` and `dark`. Chroma is clamped to `[0, 0.4]`, so boosts on already-saturated colors stay in gamut. Zero-chroma tokens (white, black, pure neutral grays) are immune — their chroma stays at 0 regardless of factor.

**What is not affected:** lightness (L), hue (H), radius, fonts, pattern, `_generatorConfig`, and all other theme metadata.

**`createTheme` integration:** pass `vividness` directly to the factory instead of calling `adjustVividness` afterward:

```ts
import { createTheme } from 'cocuywind'

createTheme({ name: 'ocean', primary: 'blue', vividness: 'elegant' })
createTheme({ name: 'ocean', primary: 'blue', vividness: 0.8 })
```

The factor is stored in `_generatorConfig.vividness` and the preset name (if a named preset was used) in `_generatorConfig.vividnessPreset`, enabling lossless round-trip through serialize → DB → deserialize.

**Admin panel pattern — keeping vividness sticky across palette switches:**

`adjustVividness` is a pure transform, not a persistent state. If you apply it after a palette switch, you need to track the "base" (pre-vividness) theme separately to avoid stacking transforms on re-application:

```ts
const [baseTheme, setBaseTheme] = useState(defaultTheme)
const [selectedTheme, setSelectedTheme] = useState(defaultTheme)
const [vividnessPreset, setVividnessPreset] = useState<VividnessPreset>('default')

// Called when user picks a new palette
const handleThemeChange = (theme: Theme) => {
  setBaseTheme(theme)
  const factor = VIVIDNESS_PRESETS[vividnessPreset]
  setSelectedTheme(factor !== 1.0 ? adjustVividness(theme, factor) : theme)
}

// Called when user changes vividness preset
const handleVividnessChange = (preset: VividnessPreset) => {
  setVividnessPreset(preset)
  const factor = VIVIDNESS_PRESETS[preset]
  setSelectedTheme(factor !== 1.0 ? adjustVividness(baseTheme, factor) : baseTheme)
}
```

`selectedTheme` is what gets passed to `serializeTheme()` — the adjusted values are baked into the stored CSS strings.

**Restoring vividness on load:** when deserializing a saved theme, read `_generatorConfig.vividnessPreset` to restore the UI control to the correct state. The theme's color values are already adjusted (they were saved post-transform), so set both `baseTheme` and `selectedTheme` to `deserializeTheme(stored)` — no re-adjustment needed on load.

```ts
const theme = deserializeTheme(stored)
setBaseTheme(theme)
setSelectedTheme(theme)
const storedPreset = stored._generatorConfig?.vividnessPreset
if (storedPreset && storedPreset in VIVIDNESS_PRESETS) {
  setVividnessPreset(storedPreset as VividnessPreset)
}
```

### Edit round-trip

`ThemePicker` attaches source metadata to every theme it emits. When you load a previously saved theme back into the picker (via the `value` prop), the picker reads this metadata and restores its internal state — which preset was selected, which color groups were overridden — so the user can continue editing from where they left off.

This means your CRUD edit flow works without any extra logic:

```tsx
// Create: ThemePicker starts with a default preset
// Edit: pass the stored theme back through deserializeTheme → value prop
const theme = deserializeTheme(stored)  // restores _overlayConfig / _presetName
<ThemePicker value={theme} themes={builtinThemes} onChange={handleSave} allowCustom />
```

The relevant metadata fields on `StoredTheme` (all prefixed `_` — do not depend on them in consumer apps):

| Field | Set when | Contains |
|---|---|---|
| `_source` | always | `'preset'` \| `'generated'` \| `'custom'` |
| `_presetName` | preset selected | base preset name, e.g. `'ocean'` |
| `_overlayConfig` | preset + custom overrides | `{ basePreset, primary?, secondary?, neutral? }` — only the groups that were overridden |
| `_generatorConfig` | pure custom / `createTheme()` | `{ primary, neutral?, secondary?, vividness?, vividnessPreset? }` — inputs to `createTheme()` |

### Rules
- Always call `serializeTheme(theme)` before saving — never persist a raw `Theme` object. `Theme` may contain `TailwindToken` refs (`'blue-600'`) that consumer apps cannot resolve.
- The DB column should store the full `StoredTheme` JSON, not just the styles. The `_` metadata fields are needed for edit round-trips.
- Validate on the server before saving: reject a `StoredTheme` that fails `validateStoredTheme(stored)`. Before passing a stored theme to `deserializeTheme` (e.g. loading it into the picker for editing), read it with `parseStoredTheme(json)`.
- For a live preview, apply `themeCssVars(serializeTheme(theme), mode, { pattern })` inline — it is the same map `storedThemeToCSS` writes for the saved page, so preview and page cannot drift. `pattern: false` emits explicit off-values so a stale pattern is cleared.
- `ThemeProvider` handles dark mode, localStorage persistence, and FOUC prevention automatically — do not manage CSS vars manually alongside it.
- `ThemeProvider` automatically injects a Google Fonts `<link>` tag when the active theme has a Google Font. Do not add font `<link>` tags manually for themes managed by the provider.

---

## Consumer app (Astro, React storefront, etc.)

### Required dependency
`cocuywind` (server-only is enough), at the same release the admin panel uses. Do not re-implement `storedThemeToCSS`: it is where the validation lives.

### Reading a stored theme

```ts
import { parseStoredTheme } from 'cocuywind'

const stored = parseStoredTheme(row.style) // null → render your default theme
```

`parseStoredTheme` accepts JSON text or a parsed value and returns `null` unless `validateStoredTheme` passes. The validator checks shapes, not a blocklist: every one of the 19 tokens in both modes is a color the library can parse (oklch, hex, rgb, hsl) and no other keys exist; fonts and radius match strict patterns; the pattern is a known type with in-range opacity; `backgroundImage` is an `http(s):` or `data:image` URL (local Supabase serves over http). None of those allow `;`, `{`, `}`, `<`, `>` or `\`. `storedThemeToCSS` returns `''` and `themeCssVars` returns `null` for an invalid theme, so a bad row degrades to the default theme instead of reaching the page.

### What `storedThemeToCSS` gives you

Calling `storedThemeToCSS(stored)` produces CSS that:
- Sets all 19 color tokens as CSS vars in `:root` and `.dark`
- Sets `--radius`, `--font-body`, `--font-heading`, `--pattern-image`, `--pattern-size`, `--bg-image` in `:root`
- Also sets `--font-sans: var(--font-body)` (when body font is set) for Tailwind v4 `var(--font-sans)` consumers
- Also sets `--font-body-scale`, `--font-body-tracking`, `--font-heading-scale`, `--font-heading-tracking` when the font needs optical correction (see `FONT_ADJUSTMENTS`)
- Emits `:root { font-family: var(--font-body); }` only when a body font is set
- Always emits `h1, h2, h3, h4, h5, h6 { font-family: var(--font-heading, inherit); }` (the `inherit` fallback means headings inherit body font when no heading font is set)
- Sets the radius scale `--radius-sm/md/lg/xl` and a theme-aware elevation scale: `--shadow-color` (foreground-tinted; near-black in `.dark`) and `--shadow-sm/md/lg/xl` — use `box-shadow: var(--shadow-md)`, or Tailwind `shadow-md` once your stylesheet includes `TAILWIND_THEME_BRIDGE`
- Contains no `@theme` block: that is build-time Tailwind CSS and does nothing in a runtime `<style>`. Copy `TAILWIND_THEME_BRIDGE` (an `@theme inline { … }` string) into the stylesheet Tailwind compiles
- Re-emits pattern vars in `.dark { }` when the stored pattern has `darkOpacity`
- Appends `@media (forced-colors: active), (prefers-contrast: more)` that disables `--pattern-image` / `--bg-image` for high-contrast users
- Does **not** emit a body background rule — you own that (see below)
- Is exactly `themeCssVars(stored, 'light')` in `:root` plus the keys that differ in `themeCssVars(stored, 'dark')` in `.dark`

### Astro (recommended pattern)

```astro
---
import { storedThemeToCSS, googleFontsUrl } from 'cocuywind'
const stored = await db.getTheme(tenantId)
const css = storedThemeToCSS(stored)
const fontsUrl = googleFontsUrl([stored.fonts?.body, stored.fonts?.heading].filter(Boolean))
---

{fontsUrl && <link rel="stylesheet" href={fontsUrl} />}
<style set:html={css} />
<style>
  body {
    background-color: var(--background);
    background-image: var(--pattern-image, none), var(--bg-image, none);
    background-size: var(--pattern-size, auto), cover;
    background-position: var(--pattern-position, center), center;
  }
</style>
```

### React / Next.js (SSR pattern)

```tsx
// In your layout or _document
import { storedThemeToCSS, googleFontsUrl } from 'cocuywind'

const stored = await db.getTheme(tenantId)
const css = storedThemeToCSS(stored)
const fontsUrl = googleFontsUrl([stored.fonts?.body, stored.fonts?.heading].filter(Boolean))

const bodyBg = `
  body {
    background-color: var(--background);
    background-image: var(--pattern-image, none), var(--bg-image, none);
    background-size: var(--pattern-size, auto), cover;
    background-position: var(--pattern-position, center), center;
  }
`

return (
  <html>
    <head>
      {fontsUrl && <link rel="stylesheet" href={fontsUrl} />}
      <style dangerouslySetInnerHTML={{ __html: css + bodyBg }} />
    </head>
    ...
  </html>
)
```

### Vanilla JS (client-side injection)

```ts
import { storedThemeToCSS, googleFontsUrl } from 'cocuywind'

const stored = await fetch('/api/theme').then(r => r.json())
const css = storedThemeToCSS(stored)

// Inject theme vars + font rules
const style = document.createElement('style')
style.textContent = css
document.head.appendChild(style)

// Apply background (pattern + image compose automatically)
document.body.style.cssText += `
  background-color: var(--background);
  background-image: var(--pattern-image, none), var(--bg-image, none);
  background-size: var(--pattern-size, auto), cover;
  background-position: var(--pattern-position, center), center;
`

// Load fonts if needed
const fontsUrl = googleFontsUrl([stored.fonts?.body, stored.fonts?.heading].filter(Boolean))
if (fontsUrl) {
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = fontsUrl
  document.head.appendChild(link)
}
```

### Background composition

The pattern always layers **on top of** the background image, which sits **on top of** the solid color:

```
z-order (top → bottom)
──────────────────────
pattern overlay    ← var(--pattern-image)
background image   ← var(--bg-image)
solid color        ← var(--background)  [background-color fallback]
```

Both `--pattern-image` and `--bg-image` default to `none` when not set, so the body background rule is safe to include unconditionally — it degrades to just `background-color: var(--background)` when neither is active.

### Rules
- Treat `stored.styles.light` and `stored.styles.dark` as opaque bags of CSS var values — do not read individual token keys for business logic.
- Apply the CSS as early as possible (in `<head>`) to prevent a flash of unstyled content.
- Dark mode is controlled by the `.dark` class on `<html>`. Toggle it however your app manages color scheme.
- Always include the body background rule — it is safe even when no pattern or background image is set.

---

## StoredTheme shape (stable public API)

```ts
interface StoredTheme {
  name: string                      // display name: themeLabel(name, locale)
  styles: {
    light: Record<string, string>   // 19 CSS var values, e.g. { background: 'oklch(...)' }
    dark:  Record<string, string>
  }
  radius:  string                   // e.g. '0.5rem'
  fonts?: {
    body?:    string   // applied to :root font-family
    heading?: string   // applied to h1–h6; omit to use body font for headings
  }
  pattern?: {
    type:     string   // 'none' | 'dots' | 'grid' | 'cross' | 'diagonal-lines' |
                       // 'horizontal-lines' | 'vertical-lines' | 'zigzag' |
                       // 'checkerboard' | 'triangles' | 'hexagons' | 'noise'
    size?:    string   // 'sm' | 'md' | 'lg'
    color?:   string   // CSS color or TailwindToken
    opacity?: number   // 0–1, default 0.08
  }
  /**
   * CSS background-image value — e.g. "url('https://...')".
   * cocuywind does NOT manage upload. Admin panel uploads, gets a URL,
   * stores it here. storedThemeToCSS emits it as --bg-image.
   * Pattern always renders on top of this image.
   */
  backgroundImage?: string
  // Internal fields — do not depend on these in consumer apps
  _source?:          string    // 'preset' | 'generated' | 'custom'
  _presetName?:      string    // base preset name when source === 'preset'
  _overlayConfig?:   unknown   // custom color overlays applied on top of a preset
  _generatorConfig?: unknown   // createTheme() inputs when source === 'generated'
}
```

---

## React Picker + Tailwind Setup

If you use `cocuywind/react` components (ThemePicker and the sub-pickers), they are styled with Tailwind classes (shadcn-style tokens like `bg-background`, `border-border`, etc.).

**Tailwind v4 does not scan `node_modules`** — auto content detection skips gitignored paths. Register the library explicitly or its classes are purged:

```css
/* your globals.css — path is relative to THIS file */
@import "tailwindcss";

@source "../../node_modules/cocuywind";
/* or, with a local workspace checkout: */
@source "../../../cocuywind/src";
```

<details>
<summary>Tailwind v3</summary>

```js
// tailwind.config.js
export default {
  content: [
    './src/**/*.{ts,tsx}',
    './node_modules/cocuywind/dist/**/*.{js,mjs}',
  ],
}
```
</details>

Also ensure your app includes the shadcn CSS variables (or an equivalent theme) so classes like `bg-background`, `text-foreground`, and `border-border` resolve correctly.

Skipping this fails **silently and partially**: classes your own source also uses still work, so the picker looks styled while individual controls quietly lose state indicators (e.g. the selected swatch's `border-foreground scale-110`). See [README → Tailwind setup for `cocuywind/react`](./README.md#tailwind-setup-for-cocuywindreact) for the full failure mode and how to verify.

### The 19 token keys (in `styles.light` / `styles.dark`)

| Key | CSS variable |
|---|---|
| `background` | `--background` |
| `foreground` | `--foreground` |
| `card` | `--card` |
| `cardForeground` | `--card-foreground` |
| `popover` | `--popover` |
| `popoverForeground` | `--popover-foreground` |
| `primary` | `--primary` |
| `primaryForeground` | `--primary-foreground` |
| `secondary` | `--secondary` |
| `secondaryForeground` | `--secondary-foreground` |
| `muted` | `--muted` |
| `mutedForeground` | `--muted-foreground` |
| `accent` | `--accent` |
| `accentForeground` | `--accent-foreground` |
| `destructive` | `--destructive` |
| `destructiveForeground` | `--destructive-foreground` |
| `border` | `--border` |
| `input` | `--input` |
| `ring` | `--ring` |

---

## Theme catalogs

| Export | Contents | Included in `themes[]` |
|---|---|---|
| `builtinThemes` | 10 curated + 17 Tailwind-color basics = 27 | Yes |
| `tweakcnThemes` | 37 TweakCN ports | Yes |
| `tailwindBasicThemes` | 17 basic (subset of `builtinThemes`) | Yes (via builtin) |
| `communityThemes` | User-submitted, generated by sync script | **No — opt-in** |
| `recommendedThemes` | 8 complete looks (colors, fonts, radius), AA in both modes | No — derived from the catalogs above |

Catalogs are **palette-only** — they define colors and radius. Fonts, patterns, and background images are set by the admin on top of whatever palette they choose.

In a real admin panel, pass a flat array to `ThemePicker` — the source catalog (builtin vs tweakcn vs community) is a library implementation detail, not something end users should see. You control the subset:

```tsx
import { themes, communityThemes, builtinThemes, tailwindBasicThemes } from 'cocuywind'

// Everything (recommended default)
const palettes = [...themes, ...communityThemes]

// Only curated built-ins, no basic Tailwind colors
const palettes = builtinThemes.filter(t => !tailwindBasicThemes.includes(t))

// Built-in + community only, no tweakcn
const palettes = [...builtinThemes, ...communityThemes]

<ThemePicker themes={palettes} ... />
```

### Names

Themes carry no display name. `themeLabel(name, locale)` reads it from `THEME_LABELS` (en/es/pt, falling back to English, then to the machine name) — the i18n JSON files are the only place names live.

### Contrast

- `contrastReport(theme)` lists every pair a theme must meet in both modes — the eight text pairs (4.5:1), the focus ring and the main button (`primary` on `background`, 3:1) — with ratios and `passes: { light, dark }`.
- `ensureThemeContrast(theme)` returns `{ theme, adjusted }`: the repaired theme (the same object when nothing failed) and every token it moved, `{ mode, token, from, to }`. Use `adjusted.length > 0` to tell the user a palette was adjusted.
- `THEME_CONTRAST[name]` is that report's `passes`, precomputed for every catalog theme as shipped. Filter or badge palettes with it instead of computing contrast at load time.

Each `Theme` has a `category` field (`'Basic' | 'Curated' | 'TweakCN'`) if you want to build your own grouped UI, but `ThemePicker` does not group by it — the default picker is intentionally flat.

---

## Versions

Each release is a tarball attached to a GitHub Release (no npm, no `dist/` in git). Consumers pin the release asset URL — `"cocuywind": "https://github.com/cocuylabs/cocuywind/releases/download/v0.2.0/cocuywind-0.2.0.tgz"` — and every app that renders the same `StoredTheme` pins the same one, so the preview and the saved page run the same code (the lockfile records the tarball's integrity hash). A release is `pnpm version <x> && git push --follow-tags`; CI tests, packs and attaches it. `COCUYWIND_VERSION` is the package version, for checking what is live.

## Stability guarantees

| Change | Breaking? |
|---|---|
| Adding new optional fields to `StoredTheme` | No |
| Adding new themes to `builtinThemes` | No |
| Changing color values of existing built-in themes | No (visual only) |
| Renaming or removing one of the 19 token keys | **Yes** |
| Changing `styles.light` / `styles.dark` key format | **Yes** |
| Changing the CSS var name for an existing token | **Yes** |

Removing or renaming token keys requires a coordinated migration across all consumer apps and the DB. Add new tokens additionally before removing old ones.
