import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { crops, featuredCrops, matchCrop } from '../src/cropCatalog.js'
import { cropName, cropStatus, dateKey } from '../src/farm.js'
import { forecastAlert, latestAlerts } from '../src/alerts.js'
import { indiaDate, samples } from '../src/weather.js'

const locale = (code) =>
  JSON.parse(readFileSync(new URL('../src/locales/' + code + '.json', import.meta.url), 'utf8'))

test('all four locale files cover the same labels and every catalog crop', () => {
  const english = Object.keys(locale('en')).sort()
  for (const code of ['en', 'hi', 'mr', 'pa']) {
    const words = locale(code)
    assert.deepEqual(Object.keys(words).sort(), english, code)
    for (const crop of crops) assert.ok(words[crop]?.trim(), code + ': ' + crop)
    assert.equal(matchCrop('  WHEAT ', words), 'wheat')
    assert.equal(matchCrop(words.wheat, words), 'wheat')
  }
  assert.equal(new Set(crops).size, 18)
  assert.ok(featuredCrops.every((crop) => crops.includes(crop)))
})

test('reference growth windows are inclusive and custom crops retain their name', () => {
  const potato = (days) => cropStatus({ type: 'potato', sowing: dateKey(days) })
  assert.equal(potato(13).sensitive, false)
  assert.equal(potato(14).sensitive, true)
  assert.equal(potato(90).sensitive, true)
  assert.equal(potato(91).sensitive, false)
  assert.equal(cropStatus({ type: 'wheat', sowing: dateKey(26) }).sensitive, null)
  assert.equal(cropName('Fenugreek', locale('hi')), 'Fenugreek')
})

test('updated forecast alerts replace the same snapshot and keep test history', () => {
  const weather = { source: 'live', nights: samples(indiaDate()) }
  const farm = { place: { lat: 29.7, lon: 77 }, plantings: [{ type: 'wheat', sowing: dateKey(26) }] }
  const alert = forecastAlert(farm, weather)
  farm.history = [
    { ...alert, min: 1 },
    { id: 'test-1', source: 'test' },
  ]
  const alerts = latestAlerts(farm, weather)
  assert.equal(alerts.length, 2)
  assert.equal(alerts.find((item) => item.id === alert.id).min, 2)
  assert.ok(alerts.some((item) => item.id === 'test-1'))
  assert.equal(forecastAlert(farm, { ...weather, source: 'fallback' }), null)
})
