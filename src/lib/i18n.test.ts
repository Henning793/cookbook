import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fill, getLang, langFromBrowser, translate } from './i18n.ts'
import { EN } from './i18nEn.ts'
import { TAGS, UNTAGGED_LABEL } from './tags.ts'
import { WEEKDAY_NAMES } from './dayCooking.ts'

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sourceFiles(path)
    return /\.tsx?$/.test(name) && !name.includes('.test.') && name !== 'i18nEn.ts' ? [path] : []
  })
}

// Alle norske tekster som sendes til t(), tn() eller N() i koden.
function textsInCode(): Map<string, string> {
  const texts = new Map<string, string>()
  const literal = String.raw`'((?:[^'\\\n]|\\.)*)'`
  const single = new RegExp(String.raw`(?<![\w.])(?:t|N)\(\s*` + literal, 'g')
  const plural = new RegExp(String.raw`(?<![\w.])tn\(\s*[^,]+,\s*` + literal + String.raw`\s*,\s*` + literal, 'g')
  for (const file of sourceFiles('src')) {
    const code = readFileSync(file, 'utf8')
      .split('\n')
      .filter((line) => !line.trim().startsWith('//'))
      .join('\n')
    for (const match of code.matchAll(single)) texts.set(match[1].replace(/\\'/g, "'"), file)
    for (const match of code.matchAll(plural)) {
      texts.set(match[1].replace(/\\'/g, "'"), file)
      texts.set(match[2].replace(/\\'/g, "'"), file)
    }
  }
  return texts
}

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()

test('alle tekster i koden har engelsk oversettelse', () => {
  const missing = [...textsInCode()].filter(([text]) => !(text in EN)).map(([text, file]) => `${file}: ${text}`)
  assert.deepEqual(missing, [])
})

test('faste etiketter og ukedager har engelsk oversettelse', () => {
  const fixed = [...TAGS, UNTAGGED_LABEL, ...WEEKDAY_NAMES, 'Man', 'Tir', 'Ons', 'Tor', 'Fre', 'Lør', 'Søn']
  assert.deepEqual(fixed.filter((text) => !(text in EN)), [])
})

test('oversettelsene har de samme variablene som den norske teksten', () => {
  const wrong = Object.entries(EN).filter(([nb, en]) => placeholders(nb).join() !== placeholders(en).join())
  assert.deepEqual(wrong, [])
})

test('t gir norsk som standard og engelsk fra ordboken', () => {
  assert.equal(getLang(), 'nb')
  assert.equal(translate('nb', 'Logg ut'), 'Logg ut')
  assert.equal(translate('en', 'Logg ut'), 'Log out')
  assert.equal(translate('en', '{n} varer igjen', { n: 3 }), '3 items left')
  assert.equal(translate('en', 'Tekst som ikke finnes'), 'Tekst som ikke finnes')
  assert.equal(fill('Uke {n}', {}), 'Uke {n}')
})

test('språk fra nettleseren: norsk først gir norsk, engelsk gir engelsk, ellers norsk', () => {
  assert.equal(langFromBrowser(['nb-NO', 'en-US']), 'nb')
  assert.equal(langFromBrowser(['nn']), 'nb')
  assert.equal(langFromBrowser(['en-GB', 'nb']), 'en')
  assert.equal(langFromBrowser(['de-DE', 'en']), 'en')
  assert.equal(langFromBrowser(['sv-SE']), 'nb')
  assert.equal(langFromBrowser([]), 'nb')
})
