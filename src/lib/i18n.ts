// Språk for appens egne tekster (knapper, overskrifter, meldinger).
// Oppskriftene, samlingsnavn og annet brukerne skriver selv oversettes ikke.
//
// Norsk er kildespråket: teksten i koden er den norske teksten, og t()
// slår den opp i ordboken for engelsk (i18nEn.ts) når engelsk er valgt.
// Mangler en oversettelse, vises den norske teksten. Variabler skrives som
// {navn} i teksten og fylles inn fra vars.
//
//   t('Logg ut')                          -> «Log out»
//   t('{n} varer igjen', { n: 3 })        -> «3 items left»
//
// Valget huskes i nettleseren (STORAGE_KEY) og på brukeren i Supabase
// (user_metadata.language), så det følger med til andre enheter. Uten valg
// brukes nettleserens språk: engelsk med mindre norsk står først.

import { EN } from './i18nEn.ts'

export type Lang = 'nb' | 'en'

export const LANGS: { lang: Lang; name: string }[] = [
  { lang: 'nb', name: 'Norsk' },
  { lang: 'en', name: 'English' },
]

export const STORAGE_KEY = 'kokeboka:sprak'

type Vars = Record<string, string | number>

export function isLang(value: unknown): value is Lang {
  return value === 'nb' || value === 'en'
}

// Språket ut fra nettleserens språkliste. Norsk (no, nb, nn) og alt annet
// enn engelsk gir norsk, siden appen er laget for norske brukere først.
export function langFromBrowser(languages: readonly string[]): Lang {
  for (const language of languages) {
    const code = language.toLowerCase().split('-')[0]
    if (code === 'nb' || code === 'nn' || code === 'no') return 'nb'
    if (code === 'en') return 'en'
  }
  return 'nb'
}

function initialLang(): Lang {
  // Bare i nettleseren. Testene (Node) får alltid norsk.
  if (typeof window === 'undefined') return 'nb'
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (isLang(saved)) return saved
  } catch {
    // Lagringen kan være blokkert (privat modus). Da brukes nettleserens språk.
  }
  return langFromBrowser(navigator.languages?.length ? navigator.languages : [navigator.language])
}

let current: Lang = initialLang()
const listeners = new Set<() => void>()

// Språket og tittelen på fanen (index.html har den norske tittelen).
function applyToDocument(lang: Lang) {
  if (typeof document === 'undefined') return
  document.documentElement.lang = lang
  document.title = translate(lang, 'Mine oppskrifter')
}

applyToDocument(current)

export function getLang(): Lang {
  return current
}

// Bytter språk med en gang i hele appen. Lagring på brukeren gjøres av den
// som kaller (se saveLangForUser i useLang.ts), siden den trenger Supabase.
export function setLang(lang: Lang) {
  if (lang === current) return
  current = lang
  try {
    window.localStorage.setItem(STORAGE_KEY, lang)
  } catch {
    // Valget gjelder da bare til appen lukkes, med mindre det er lagret på brukeren.
  }
  applyToDocument(lang)
  listeners.forEach((listener) => listener())
}

export function subscribeLang(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// Locale for datoer og tall (toLocaleDateString, toLocaleString).
export function locale(lang: Lang = current): string {
  return lang === 'en' ? 'en-GB' : 'nb-NO'
}

export function fill(text: string, vars?: Vars): string {
  if (!vars) return text
  return text.replace(/\{(\w+)\}/g, (match, key: string) => (key in vars ? String(vars[key]) : match))
}

export function translate(lang: Lang, nb: string, vars?: Vars): string {
  const text = lang === 'en' ? (EN[nb] ?? nb) : nb
  return fill(text, vars)
}

export function t(nb: string, vars?: Vars): string {
  return translate(current, nb, vars)
}

// Entall eller flertall ut fra n, f.eks. tn(n, '{n} vare', '{n} varer').
export function tn(n: number, one: string, many: string, vars?: Vars): string {
  return t(n === 1 ? one : many, { n: n.toLocaleString(locale()), ...vars })
}

// Merker en norsk tekst som skal oversettes senere med t(), for tekster i
// konstanter som lages før språket er kjent (f.eks. menyfaner). Gjør ingenting.
export function N(nb: string): string {
  return nb
}

// Dag i måneden: «12.» på norsk, «12» på engelsk.
export function dayOfMonth(day: number): string {
  return current === 'en' ? String(day) : `${day}.`
}

// «A og B», «A, B og C» (engelsk «A and B», «A, B and C»).
export function joinList(items: string[]): string {
  if (items.length <= 1) return items[0] ?? ''
  return t('{first} og {last}', { first: items.slice(0, -1).join(', '), last: items[items.length - 1] })
}
