import { createTheme } from '../../factory.js'

const basic = (name: string, primary: Parameters<typeof createTheme>[0]['primary']) =>
  createTheme({ name, primary, category: 'Basic', radius: '0.5rem' })

export const twRedTheme     = basic('tw-red',     'red')
export const twOrangeTheme  = basic('tw-orange',  'orange')
export const twAmberTheme   = basic('tw-amber',   'amber')
export const twYellowTheme  = basic('tw-yellow',  'yellow')
export const twLimeTheme    = basic('tw-lime',    'lime')
export const twGreenTheme   = basic('tw-green',   'green')
export const twEmeraldTheme = basic('tw-emerald', 'emerald')
export const twTealTheme    = basic('tw-teal',    'teal')
export const twCyanTheme    = basic('tw-cyan',    'cyan')
export const twSkyTheme     = basic('tw-sky',     'sky')
export const twBlueTheme    = basic('tw-blue',    'blue')
export const twIndigoTheme  = basic('tw-indigo',  'indigo')
export const twVioletTheme  = basic('tw-violet',  'violet')
export const twPurpleTheme  = basic('tw-purple',  'purple')
export const twFuchsiaTheme = basic('tw-fuchsia', 'fuchsia')
export const twPinkTheme    = basic('tw-pink',    'pink')
export const twRoseTheme    = basic('tw-rose',    'rose')

export const tailwindBasicThemes = [
  twRedTheme,
  twOrangeTheme,
  twAmberTheme,
  twYellowTheme,
  twLimeTheme,
  twGreenTheme,
  twEmeraldTheme,
  twTealTheme,
  twCyanTheme,
  twSkyTheme,
  twBlueTheme,
  twIndigoTheme,
  twVioletTheme,
  twPurpleTheme,
  twFuchsiaTheme,
  twPinkTheme,
  twRoseTheme,
]
