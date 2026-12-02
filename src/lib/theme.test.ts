import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DEFAULT_THEME, THEMES, isTheme } from './theme.ts'
import { EN } from './i18nEn.ts'

test('standardutseendet er dagens «Varm og lun»', () => {
  assert.equal(DEFAULT_THEME, 'warm')
  assert.equal(THEMES[0].theme, 'warm')
})

test('isTheme godtar bare kjente temaer', () => {
  assert.ok(isTheme('warm'))
  assert.ok(isTheme('modern'))
  assert.ok(!isTheme('bold'))
  assert.ok(!isTheme(undefined))
})

test('navn og beskrivelse på hvert tema finnes på engelsk', () => {
  for (const option of THEMES) {
    assert.ok(EN[option.name], option.name)
    assert.ok(EN[option.description], option.description)
  }
})

test('hvert tema utenom standard har en blokk i theme.css', () => {
  const css = readFileSync(new URL('../theme.css', import.meta.url), 'utf8')
  for (const option of THEMES) {
    if (option.theme === DEFAULT_THEME) continue
    assert.match(css, new RegExp(`:root\\[data-theme="${option.theme}"\\]`))
  }
})

test('ingen faste farger utenfor theme.css i kokemodus og klokker', () => {
  const css = readFileSync(new URL('../App.css', import.meta.url), 'utf8')
  for (const hex of ['#2e2b25', '#f5ead8', '#c67139', '#f6a06b', '#3a362f']) {
    assert.ok(!css.includes(hex), hex)
  }
})
