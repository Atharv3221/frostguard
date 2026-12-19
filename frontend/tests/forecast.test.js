import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cachedWeather, fromForecast, risk, samples, shiftDate } from '../src/weather.js'
import { forecastAlert, serverAlert } from '../src/alerts.js'
import { cropBody, defaultPlace, preferencesBody, toPlace, toPlanting } from '../src/api.js'
import { dateKey } from '../src/farm.js'

test('frost levels match the backend engine: clear and calm, windy, or very cold', () => {
  assert.equal(risk(2, 100, 10), 'high')
  assert.equal(risk(4, 19, 1.9), 'high')
  assert.equal(risk(4, 20, 1.9), 'medium')
  assert.equal(risk(4, 19, 2), 'medium')
  assert.equal(risk(4, 60, 2.9), 'medium')
  assert.equal(risk(4, 60, 3), 'high')
  assert.equal(risk(4.1, 0, 0), 'low')
  assert.equal(risk(4.1, 0, 5), 'low')
})

test('backend nights map to seven past nights, tonight and two more, across midnight', () => {
  const day = '2026-12-31'
  const nights = []
  for (let offset = -7; offset <= 2; offset++) {
    const date = shiftDate(day, offset)
    nights.push({
      date,
      kind: offset < 0 ? 'PAST' : offset === 0 ? 'TONIGHT' : 'FORECAST',
      minTempC: offset === 0 ? 2 : 6,
      coldestAt: shiftDate(date, 1) + 'T05:00:00',
      avgWindMs: 1.1,
      avgCloudPct: 8,
      avgHumidityPct: 80,
      avgSoilMoisture: 0.2,
    })
  }
  const mapped = fromForecast(nights.toReversed(), day)
  assert.equal(mapped.length, 10)
  assert.deepEqual(mapped[7], { date: day, hour: 5, min: 2, cloud: 8, wind: 1.1, level: 'high' })
  assert.equal(mapped[8].date, '2027-01-01')
  assert.equal(mapped[0].date, '2026-12-24')
  assert.throws(() => fromForecast(nights.slice(1), day), /Incomplete forecast/)
  nights[7].avgWindMs = null
  assert.throws(() => fromForecast(nights, day), /Incomplete forecast/)
})

test('API payloads use the backend field names and the default place without a location', () => {
  const place = { name: 'Karnal, Haryana', lat: 29.69, lon: 76.99 }
  assert.deepEqual(preferencesBody('pa', place), {
    language: 'PA',
    latitude: 29.69,
    longitude: 76.99,
    locationName: 'Karnal, Haryana',
  })
  assert.deepEqual(preferencesBody('en', null), {
    language: 'EN',
    latitude: null,
    longitude: null,
    locationName: null,
  })
  const planting = { type: 'potato', sowing: '2026-11-10' }
  assert.deepEqual(cropBody(planting, place), {
    name: 'potato',
    latitude: 29.69,
    longitude: 76.99,
    locationName: 'Karnal, Haryana',
    sowedDate: '2026-11-10',
  })
  assert.equal(cropBody(planting, null).latitude, defaultPlace.lat)
  assert.equal(toPlace({ language: 'EN', latitude: null, longitude: null }), null)
  assert.deepEqual(
    toPlanting({ id: 4, name: 'potato', sowedDate: '2026-11-10', latitude: 29.7, longitude: 77 }),
    { id: 4, type: 'potato', sowing: '2026-11-10', place: { lat: 29.7, lon: 77, name: '29.7000, 77.0000' } },
  )
  const alert = serverAlert({ id: 9, createdAt: '2026-12-19T20:00:00Z', read: false })
  assert.equal(alert.id, 'n9')
  assert.equal(alert.date, '2026-12-20')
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
