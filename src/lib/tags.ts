import { getLang, t } from './i18n.ts'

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

// Vanlige etikett- og samlingsnavn som brukerne lager selv, på engelsk.
// Slås opp uten hensyn til store og små bokstaver. Navn som ikke står her
// vises som de er skrevet.
export const COMMON_TAGS_EN: Record<string, string> = {
  asiatisk: 'Asian', indisk: 'Indian', italiensk: 'Italian', meksikansk: 'Mexican', thai: 'Thai',
  kinesisk: 'Chinese', japansk: 'Japanese', fransk: 'French', spansk: 'Spanish', gresk: 'Greek',
  norsk: 'Norwegian', husmannskost: 'Traditional Norwegian',
  hovedrett: 'Main course', hovedretter: 'Main courses', forretter: 'Starters', desserter: 'Desserts',
  småretter: 'Small dishes', tapas: 'Tapas', snacks: 'Snacks', kos: 'Treats', hverdag: 'Weekday',
  hverdagsmat: 'Everyday food', helg: 'Weekend', helgemat: 'Weekend food', fest: 'Party', selskap: 'Dinner party',
  jul: 'Christmas', julemat: 'Christmas food', påske: 'Easter', sommer: 'Summer', vinter: 'Winter',
  rask: 'Quick', raske: 'Quick', 'rask middag': 'Quick dinner', enkel: 'Easy', barnevennlig: 'Kid-friendly',
  sunn: 'Healthy', vegan: 'Vegan', vegetarisk: 'Vegetarian', glutenfri: 'Gluten-free', laktosefri: 'Lactose-free',
  suppe: 'Soup', supper: 'Soups', salat: 'Salad', salater: 'Salads', gryte: 'Stew', gryter: 'Stews',
  ovnsrett: 'Oven dish', ovnsretter: 'Oven dishes', pasta: 'Pasta', pizza: 'Pizza', taco: 'Tacos', burger: 'Burgers',
  wok: 'Stir-fry', grill: 'Barbecue', grillmat: 'Barbecue', fisk: 'Fish', sjømat: 'Seafood', 'fisk og sjømat': 'Fish and seafood',
  kylling: 'Chicken', kjøtt: 'Meat', storfe: 'Beef', svin: 'Pork', lam: 'Lamb', vilt: 'Game', egg: 'Eggs',
  grønnsaker: 'Vegetables', sauser: 'Sauces', dressing: 'Dressing', marinade: 'Marinade', dipp: 'Dips',
  brød: 'Bread', boller: 'Buns', kaker: 'Cakes', kake: 'Cake', småkaker: 'Cookies', kjeks: 'Biscuits',
  bakverk: 'Pastries', søtt: 'Sweets', is: 'Ice cream', drikke: 'Drinks', drinker: 'Drinks',
  cocktail: 'Cocktails', cocktails: 'Cocktails', smoothie: 'Smoothies', smoothies: 'Smoothies',
  matpakke: 'Packed lunch', kveldsmat: 'Supper', grøt: 'Porridge', syltetøy: 'Jam', sylting: 'Preserves',
}

// Navnet som vises for en etikett eller samling. De faste etikettene over
// (og «Ikke merket») og de vanlige navnene i COMMON_TAGS_EN oversettes.
// Andre navn brukerne har laget selv vises som de er. Etiketten lagres
// alltid slik den er skrevet i recipes.tags.
export function tagLabel(tag: string): string {
  if ((TAGS as readonly string[]).includes(tag) || tag === UNTAGGED_LABEL) return t(tag)
  if (getLang() !== 'en') return tag
  return COMMON_TAGS_EN[tag.trim().toLocaleLowerCase('nb-NO')] ?? tag
}
