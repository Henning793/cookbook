// Søkefeltet i arket for en dag i ukesmenyen tar også fritekst: det man
// skriver kan legges til uten oppskrift når ingen oppskrift passer.

// Teksten slik den lagres som fritekst, med stor forbokstav, eller null
// når feltet er tomt.
export function freetextFromQuery(query: string): string | null {
  const text = query.trim().replace(/\s+/g, ' ')
  return text ? text.charAt(0).toLocaleUpperCase('nb-NO') + text.slice(1) : null
}

// Oppskriften som heter nøyaktig det man skrev (uten forskjell på store og
// små bokstaver). Enter velger den i stedet for å lage fritekst.
export function exactRecipe<T extends { title: string }>(query: string, recipes: T[]): T | undefined {
  const text = query.trim().replace(/\s+/g, ' ').toLocaleLowerCase('nb-NO')
  if (!text) return undefined
  return recipes.find((r) => r.title.trim().toLocaleLowerCase('nb-NO') === text)
}
