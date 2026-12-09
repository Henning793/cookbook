import type { MenuDay, Recipe } from '../types.ts'
import { allIngredients } from './recipeIngredients.ts'
import { plannedDishes } from './menuDishes.ts'
import { menuDayDate } from './menuWeeks.ts'

export { recipeBaseServings } from './menuDishes.ts'

// Hvor mengden kommer fra: én rad per rett i ukesmenyen som bidrar.
// servings er satt bare når retten er ganget opp eller ned.
export interface IngredientSource {
  weekday: number
  // Datoen til dagen, 'YYYY-MM-DD'.
  date: string
  recipeTitle: string
  amount: number | null
  servings: number | null
}

export interface AggregatedIngredient {
  normalizedName: string
  displayName: string
  unit: string
  amount: number | null
  // true når minst én av dagene har et annet antall porsjoner enn oppskriften.
  scaled: boolean
  sources: IngredientSource[]
}

// Ting man kjøper hele av rundes opp når mengden er ganget opp (1,5 løk blir 2).
const WHOLE_UNITS = new Set(['', 'stk', 'boks', 'pakke', 'pk', 'fedd', 'bunt', 'pose', 'glass', 'flaske', 'neve'])

function roundScaled(amount: number, unit: string): number {
  if (WHOLE_UNITS.has(unit.trim().toLowerCase())) return Math.ceil(amount - 1e-9)
  return Math.round(amount * 10) / 10
}

export function normalizeItemName(name: string): string {
  return name.trim().toLowerCase()
}

const normalize = normalizeItemName

// JSON.stringify av et par gir en trygg, kollisjonsfri nøkkel uansett hva
// normalizedName/unit inneholder — en manuelt valgt skilletegn-streng (f.eks.
// "|") kunne kollidert hvis et ingrediensnavn tilfeldigvis inneholdt det.
export function ingredientKey(normalizedName: string, unit: string): string {
  return JSON.stringify([normalizedName, unit])
}

// Summerer ingredienser fra alle oppskrift-dager i menuDays (kun
// entry_type 'recipe' — fritekst-dager bidrar ikke). Matcher kun rader med
// samme normalisert navn OG samme enhet. Komponenter flates ut: ingrediensene
// i f.eks. en marinade summeres med løse ingredienser som alle andre.
// Hver rett på dagen (hovedrett og ekstra retter, se menuDishes.ts) ganges
// med antallet den skal lages til / oppskriftens antall før de summeres.
// Ren funksjon (ingen supabase-import) slik at den kan enhetstestes med
// vanlig `node --test`, uten Vite sin import.meta.env.
export function aggregateIngredients(menuDays: MenuDay[], recipes: Recipe[]): AggregatedIngredient[] {
  const byKey = new Map<string, AggregatedIngredient>()

  for (const day of menuDays) {
    for (const dish of plannedDishes(day, recipes)) {
      const scaled = dish.servings !== dish.base
      const factor = scaled ? dish.servings / dish.base : 1

      for (const ingredient of allIngredients(dish.recipe.ingredients)) {
        const normalizedName = normalize(ingredient.name)
        const unit = ingredient.unit
        const key = ingredientKey(normalizedName, unit)
        const amount = ingredient.amount !== null ? ingredient.amount * factor : null
        const source: IngredientSource = {
          weekday: day.weekday,
          date: menuDayDate(day),
          recipeTitle: dish.recipe.title,
          amount: amount !== null && scaled ? roundScaled(amount, unit) : amount,
          servings: scaled ? dish.servings : null,
        }
        const existing = byKey.get(key)
        if (existing) {
          if (existing.amount !== null && amount !== null) {
            existing.amount += amount
          } else if (amount !== null) {
            existing.amount = amount
          }
          existing.scaled ||= scaled
          existing.sources.push(source)
        } else {
          byKey.set(key, {
            normalizedName,
            displayName: ingredient.name.trim(),
            unit,
            amount,
            scaled,
            sources: [source],
          })
        }
      }
    }
  }

  const items = [...byKey.values()]
  for (const item of items) {
    if (item.scaled && item.amount !== null) item.amount = roundScaled(item.amount, item.unit)
  }
  return items
}

// Skjuler oppskrift-ingredienser som står i "Alltid hjemme" (eksakt navn,
// trim + små bokstaver, uavhengig av enhet). Egne varer påvirkes ikke.
export function removeAlwaysHome(
  items: AggregatedIngredient[],
  alwaysHomeNames: Set<string>
): AggregatedIngredient[] {
  return items.filter((item) => !alwaysHomeNames.has(item.normalizedName))
}

// Plan for faste kjøp ved ny ukesmeny: varer som mangler i Egne varer
// settes inn, uavkryssede duplikater hoppes over, og avkryssede duplikater
// (ligger igjen som huket av) settes tilbake til uavkrysset i stedet for
// å dobles.
export function planWeeklyAdds<T extends { normalized_name: string }>(
  weekly: T[],
  manual: { id: string; name: string; checked: boolean }[]
): { toInsert: T[]; toUncheckIds: string[] } {
  const toInsert: T[] = []
  const toUncheckIds: string[] = []
  for (const item of weekly) {
    const matches = manual.filter((m) => normalizeItemName(m.name) === item.normalized_name)
    if (matches.length === 0) {
      toInsert.push(item)
    } else if (!matches.some((m) => !m.checked)) {
      toUncheckIds.push(...matches.map((m) => m.id))
    }
  }
  return { toInsert, toUncheckIds }
}

// Skjuler oppskrift-ingredienser som er fjernet med "Fjern avkryssede"
// (samme navn + enhet som en rad med cleared = true).
export function removeCleared(
  items: AggregatedIngredient[],
  clearedKeys: Set<string>
): AggregatedIngredient[] {
  return items.filter((item) => !clearedKeys.has(ingredientKey(item.normalizedName, item.unit)))
}

// Overstyring av en vare fra ukens retter (se migration_handleliste_redigering.sql).
// NULL betyr "bruk det utregnede".
export interface ItemOverride {
  normalized_name: string
  unit: string
  name: string | null
  amount_text: string | null
}

export interface ShoppingRow extends AggregatedIngredient {
  // Navnet slik det står i oppskriften, før eventuell redigering.
  originalName: string
  // Mengde skrevet inn for hånd; vises i stedet for amount + unit.
  amountText: string | null
  edited: boolean
}

// Legger redigerte navn/mengder over de utregnede varene. Avkrysning og
// "Fjern avkryssede" følger fortsatt den opprinnelige nøkkelen, så en
// redigert vare beholder hake og overstyring når listen regnes om.
export function applyOverrides<T extends AggregatedIngredient>(
  items: T[],
  overrides: ItemOverride[]
): (T & ShoppingRow)[] {
  const byKey = new Map(overrides.map((o) => [ingredientKey(o.normalized_name, o.unit), o]))
  return items.map((item) => {
    const override = byKey.get(ingredientKey(item.normalizedName, item.unit))
    const name = override?.name?.trim() || null
    const amountText = override?.amount_text?.trim() || null
    return {
      ...item,
      originalName: item.displayName,
      displayName: name ?? item.displayName,
      amountText,
      edited: name !== null || amountText !== null,
    }
  })
}

// En avkrysning av en vare fra ukesmenyen. covered_through er den siste dagen
// handlelisten tok med da varen ble krysset av: alt varen trengs til til og
// med den dagen regnes som kjøpt. NULL (rader fra før
// migration_handleliste_periode.sql) betyr søndag denne uken.
export interface CheckState {
  normalized_name: string
  unit: string
  cleared: boolean
  covered_through: string | null
  // Når varen ble krysset av. Dager i ukesmenyen som er lagt til eller endret
  // etter dette, er ikke dekket av avkrysningen. Mangler i lister husket fra
  // før feltet fantes.
  checked_at?: string | null
}

export interface CheckedIngredient extends AggregatedIngredient {
  checked: boolean
  // true når varen er krysset av før, men trengs igjen etter dagen den ble
  // krysset av til. Mengden er da bare det som trengs etter den dagen.
  extra: boolean
}

// Legger avkrysningene over varene i perioden. En avkrysset vare som trengs
// igjen senere i perioden vises uavkrysset med bare den nye mengden, og en
// avkrysset vare som er fjernet med «Fjern avkryssede» skjules.
// days er dagene i perioden (samme som items er regnet ut fra).
export function applyChecks(
  items: AggregatedIngredient[],
  checks: CheckState[],
  days: MenuDay[],
  recipes: Recipe[],
  defaultCoveredThrough: string
): CheckedIngredient[] {
  const checkByKey = new Map(checks.map((c) => [ingredientKey(c.normalized_name, c.unit), c]))
  const laterByDate = new Map<string, Map<string, AggregatedIngredient>>()
  // Det som trengs til dager avkrysningen ikke dekker: dager etter date, og
  // dager som er planlagt eller endret etter at varen ble krysset av (f.eks.
  // en rett lagt til på nytt i dag).
  const neededAfter = (date: string, checkedAt: string | null) => {
    const cacheKey = `${date}|${checkedAt ?? ''}`
    let later = laterByDate.get(cacheKey)
    if (!later) {
      const checkedTime = checkedAt ? Date.parse(checkedAt) : NaN
      const rest = aggregateIngredients(
        days.filter(
          (d) =>
            menuDayDate(d) > date ||
            (!Number.isNaN(checkedTime) && !!d.updated_at && Date.parse(d.updated_at) > checkedTime)
        ),
        recipes
      )
      later = new Map(rest.map((i) => [ingredientKey(i.normalizedName, i.unit), i]))
      laterByDate.set(cacheKey, later)
    }
    return later
  }

  const result: CheckedIngredient[] = []
  for (const item of items) {
    const key = ingredientKey(item.normalizedName, item.unit)
    const check = checkByKey.get(key)
    if (!check) {
      result.push({ ...item, checked: false, extra: false })
      continue
    }
    const rest = neededAfter(check.covered_through ?? defaultCoveredThrough, check.checked_at ?? null).get(key)
    if (rest) result.push({ ...rest, checked: false, extra: true })
    else if (!check.cleared) result.push({ ...item, checked: true, extra: false })
  }
  return result
}
