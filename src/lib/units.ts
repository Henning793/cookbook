import { getLang, locale, type Lang } from './i18n.ts'

export const UNITS = ['g', 'kg', 'ml', 'dl', 'l', 'ss', 'ts', 'stk', 'boks', 'klype'] as const

// Engelske navn på vanlige norske enheter: [entall, flertall]. Enhetene
// lagres alltid på norsk i oppskriftene; dette gjelder bare visningen når
// engelsk er valgt. Metriske enheter (g, kg, ml, dl, l) er like på begge
// språk og står derfor ikke her. Enheter som ikke finnes her (egne enheter
// brukerne har skrevet selv) vises som de er.
const UNITS_EN: Record<string, [string, string]> = {
  ss: ['tbsp', 'tbsp'],
  ts: ['tsp', 'tsp'],
  stk: ['pc', 'pcs'],
  boks: ['can', 'cans'],
  klype: ['pinch', 'pinches'],
  neve: ['handful', 'handfuls'],
  fedd: ['clove', 'cloves'],
  pakke: ['pack', 'packs'],
  pk: ['pack', 'packs'],
  bunt: ['bunch', 'bunches'],
  pose: ['bag', 'bags'],
  glass: ['jar', 'jars'],
  flaske: ['bottle', 'bottles'],
  skive: ['slice', 'slices'],
  skiver: ['slice', 'slices'],
  kopp: ['cup', 'cups'],
  kopper: ['cup', 'cups'],
  beger: ['tub', 'tubs'],
  dråpe: ['drop', 'drops'],
  dråper: ['drop', 'drops'],
  stilk: ['stalk', 'stalks'],
  stilker: ['stalk', 'stalks'],
  kvast: ['sprig', 'sprigs'],
  kvister: ['sprig', 'sprigs'],
  kvist: ['sprig', 'sprigs'],
  blad: ['leaf', 'leaves'],
  terning: ['cube', 'cubes'],
  terninger: ['cube', 'cubes'],
  plate: ['sheet', 'sheets'],
  plater: ['sheet', 'sheets'],
  porsjon: ['serving', 'servings'],
  porsjoner: ['serving', 'servings'],
  liter: ['l', 'l'],
  gram: ['g', 'g'],
}

// Enheten slik den skal vises. amount bestemmer entall/flertall på engelsk
// (1 clove, 2 cloves); uten mengde brukes entall. Store/små bokstaver og
// punktum på slutten («ss.», «Stk») godtas.
export function unitLabel(unit: string, amount: number | null = null, lang: Lang = getLang()): string {
  if (lang !== 'en') return unit
  const key = unit.trim().toLowerCase().replace(/\.$/, '')
  const en = UNITS_EN[key]
  if (!en) return unit
  return amount !== null && Math.abs(amount) > 1 ? en[1] : en[0]
}

// Mengde og enhet, f.eks. «1,5 ss» på norsk og «1.5 tbsp» på engelsk.
// Uten mengde vises bare enheten.
export function formatAmountUnit(amount: number | null, unit: string, lang: Lang = getLang()): string {
  const label = unitLabel(unit, amount, lang)
  if (amount === null) return label
  return `${amount.toLocaleString(locale(lang))} ${label}`.trim()
}
