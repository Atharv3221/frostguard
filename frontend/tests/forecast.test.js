import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cachedWeather, overnight, risk, samples, shiftDate } from '../src/weather.js'
import { forecastAlert } from '../src/alerts.js'
import { dateKey } from '../src/farm.js'

test('frost boundaries use clear skies and calm winds only below the configured cutoffs', () => {
  assert.equal(risk(2, 100, 10), 'high')
  assert.equal(risk(4, 19, 1.9), 'high')
  assert.equal(risk(4, 20, 1.9), 'medium')
  assert.equal(risk(4, 19, 2), 'medium')
  assert.equal(risk(4.1, 0, 0), 'low')
})

test('overnight readings across midnight keep the evening date', () => {
  const day = '2026-12-31'
  const hourly = { time: [], temperature_2m: [], cloud_cover: [], wind_speed_10m: [] }
  for (let offset = -7; offset <= 3; offset++) {
    for (let hour = 0; hour < 24; hour++) {
      hourly.time.push(shiftDate(day, offset) + 'T' + String(hour).padStart(2, '0') + ':00')
      hourly.temperature_2m.push(hour === 5 ? 2 : 6)
      hourly.cloud_cover.push(hour === 5 ? 8 : 60)
      hourly.wind_speed_10m.push(hour === 5 ? 1.1 : 3)
    }
  }
  const nights = overnight(hourly, day)
  assert.equal(nights.length, 10)
  assert.deepEqual(nights[7], { date: day, hour: 5, min: 2, cloud: 8, wind: 1.1, level: 'high' })
  assert.equal(nights[8].date, '2027-01-01')
  hourly.temperature_2m[24 + 5] = null
  assert.throws(() => overnight(hourly, day), /Incomplete hourly forecast/)
})

test('corrupt entries are skipped and complete cached forecasts remain usable', () => {
  const day = '2026-12-18'
  const data = { day, time: 1, nights: samples(day) }
  const restore = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  let value = data
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: () => JSON.stringify(value) },
  })
  try {
    assert.deepEqual(cachedWeather('29.70_77.00'), data)
    value = { ...data, nights: Array(10).fill(null) }
    assert.equal(cachedWeather('29.70_77.00'), null)
  } finally {
    if (restore) Object.defineProperty(globalThis, 'localStorage', restore)
    else delete globalThis.localStorage
  }
})

test('area alerts are preserved without inventing crop-specific actions', () => {
  const weather = { source: 'live', nights: samples(dateKey()) }
  const farm = { plantings: [{ type: 'wheat', sowing: dateKey(40) }] }
  assert.equal(forecastAlert(farm, weather).areaOnly, true)
  farm.plantings.push({ type: 'potato', sowing: dateKey(40) })
  assert.equal(forecastAlert(farm, weather).areaOnly, false)
  assert.equal(forecastAlert(farm, { ...weather, source: 'stale' }), null)
})
