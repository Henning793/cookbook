import { t } from './i18n.ts'

export const TAGS = [
  'Middag',
  'Lunsj',
  'Frokost',
  'Dessert',
  'Forrett',
  'Tilbehør',
  'Saus',
  'Bakst',
  'Vegetar',
] as const

// Brukes som ruteverdi (URL-slug) for samlingen som fanger opp oppskrifter
// uten noen etikett. Aldri lagret i recipes.tags - kun en intern
// identifikator for /samling/:tag.
export const UNTAGGED_TAG = '__ikke-merket__'
export const UNTAGGED_LABEL = 'Ikke merket'

// Navnet som vises for en etikett. De faste etikettene over (og «Ikke
// merket») oversettes. Etiketter brukerne har laget selv vises som de er.
// Etiketten lagres alltid på norsk i recipes.tags.
export function tagLabel(tag: string): string {
  return (TAGS as readonly string[]).includes(tag) || tag === UNTAGGED_LABEL ? t(tag) : tag
}
