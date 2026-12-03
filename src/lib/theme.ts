// Utseendet på appen: fargetema og skrift. Velges under Meg › Utseende.
//
// Temaene ligger som CSS-variabler i theme.css. «Varm og lun» er standard
// (:root), og de andre settes med data-theme på <html>. Bare farger, skrift
// og skygger skiller temaene; størrelser og plassering er de samme.
//
// Valget huskes i nettleseren (STORAGE_KEY) og på brukeren i Supabase
// (user_metadata.theme), på samme måte som språket (se i18n.ts).

import { N } from './i18n.ts'

export type Theme = 'warm' | 'modern'

export const THEMES: { theme: Theme; name: string; description: string; swatches: string[] }[] = [
  {
    theme: 'warm',
    name: N('Varm og lun'),
    description: N('Jordfarger på papir og serif-overskrifter.'),
    swatches: ['#efe4d2', '#a8482a', '#5d6b3a'],
  },
  {
    theme: 'modern',
    name: N('Lys og moderne'),
    description: N('Kremhvitt og grønt med smal, fet skrift.'),
    swatches: ['#f4f3ea', '#2a5a12', '#c3e88d'],
  },
]

export const DEFAULT_THEME: Theme = 'warm'
export const STORAGE_KEY = 'kokeboka:utseende'

// Fargen på statuslinjen i mobilen (meta theme-color) følger bakgrunnen.
const THEME_COLOR: Record<Theme, string> = { warm: '#efe4d2', modern: '#fdfdf7' }

// Skrifter som bare trengs i et annet tema enn standard, så de som bruker
// standard ikke laster dem ned.
const THEME_FONTS: Partial<Record<Theme, string>> = {
  modern: 'https://fonts.googleapis.com/css2?family=Archivo+Narrow:wght@600;700&family=IBM+Plex+Mono:wght@400;500;700&family=Instrument+Sans:wght@400;600;700&display=swap',
}

export function isTheme(value: unknown): value is Theme {
  return value === 'warm' || value === 'modern'
}

function initialTheme(): Theme {
  if (typeof window === 'undefined') return DEFAULT_THEME
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (isTheme(saved)) return saved
  } catch {
    // Lagringen kan være blokkert (privat modus). Da brukes standard.
  }
  return DEFAULT_THEME
}

function applyToDocument(theme: Theme) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  if (theme === DEFAULT_THEME) delete root.dataset.theme
  else root.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme])
  const fonts = THEME_FONTS[theme]
  if (fonts && !document.querySelector(`link[data-theme-fonts="${theme}"]`)) {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = fonts
    link.dataset.themeFonts = theme
    document.head.appendChild(link)
  }
}

let current: Theme = initialTheme()
const listeners = new Set<() => void>()

applyToDocument(current)

export function getTheme(): Theme {
  return current
}

// Bytter tema med en gang. Lagring på brukeren gjøres av chooseTheme i
// useTheme.ts, siden den trenger Supabase.
export function setTheme(theme: Theme) {
  if (theme === current) return
  current = theme
  try {
    window.localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // Valget gjelder da bare til appen lukkes, med mindre det er lagret på brukeren.
  }
  applyToDocument(theme)
  listeners.forEach((listener) => listener())
}

export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
