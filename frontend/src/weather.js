import { sampleNights } from './farm.js'
import { api } from './api.js'

export const ttl = 4 * 60 * 60 * 1000
export const indiaDate = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date())

export function shiftDate(day, offset) {
  const date = new Date(day + 'T00:00:00Z')
  date.setUTCDate(date.getUTCDate() + offset)
  return date.toISOString().slice(0, 10)
}

// Same thresholds as the backend's frost engine: its ALERT is 'high' and WATCH is 'medium'.
// High: 2°C or below, or 4°C or below on a clear, calm night or with wind of 3 m/s or more.
export function risk(min, cloud, wind) {
  if (min <= 2 || (min <= 4 && (wind >= 3 || (cloud < 20 && wind < 2)))) {
    return 'high'
  }
  return min <= 4 ? 'medium' : 'low'
}

export function grid(place) {
  if (!place) return null
  return [place.lat, place.lon].map((v) => (Math.round(v * 20) / 20).toFixed(2)).join('_')
}

export function samples(day) {
  const previous = [
    [5.2, 40, 2.4],
    [4.1, 35, 2],
    [3.5, 22, 1.8],
    [6, 60, 3.1],
    [4.8, 45, 2.2],
    [3.9, 30, 1.6],
    [3, 18, 1.4],
  ]
  return [
    ...previous.map(([min, cloud, wind]) => ({ min, cloud, wind, level: risk(min, cloud, wind) })),
    ...sampleNights,
  ].map((night, i) => ({ ...night, date: shiftDate(day, i - 7), hour: 5 }))
}

// Turns the nights from GET /api/forecast into the ten nights the screens use:
// seven past nights, tonight, then two more. Each night keeps its evening date.
// Wind and cloud cover are the backend's averages for the night (6 pm to 8 am).
export function fromForecast(nights, day) {
  const byDate = new Map((nights || []).map((night) => [night.date, night]))
  return Array.from({ length: 10 }, (_, i) => {
    const date = shiftDate(day, i - 7)
    const night = byDate.get(date)
    const hour = Number(night?.coldestAt?.slice(11, 13))
    const [min, cloud, wind] = [night?.minTempC, night?.avgCloudPct, night?.avgWindMs]
    if (![min, cloud, wind, hour].every(Number.isFinite) || cloud < 0 || cloud > 100 || wind < 0) {
      throw new Error('Incomplete forecast')
    }
    return { date, hour, min, cloud, wind, level: risk(min, cloud, wind) }
  })
}

export function cachedWeather(cell) {
  try {
    const cached = JSON.parse(localStorage.getItem('frostguard.weather.' + cell))
    if (
      !Number.isFinite(cached?.time) ||
      typeof cached.day !== 'string' ||
      !Array.isArray(cached.nights) ||
      cached.nights.length !== 10
    )
      return null
    return cached.nights.every(
      (night) =>
        night &&
        typeof night.date === 'string' &&
        [night.min, night.cloud, night.wind, night.hour].every(Number.isFinite) &&
        ['low', 'medium', 'high'].includes(night.level),
    )
      ? cached
      : null
  } catch {
    return null
  }
}

export async function getWeather(cell, day, signal) {
  const key = 'frostguard.weather.' + cell
  const cached = cachedWeather(cell)
  if (cached?.day === day && Date.now() - cached.time < ttl && cached.time <= Date.now()) return cached
  const [latitude, longitude] = cell.split('_')
  const forecast = await api.forecast(latitude, longitude, signal)
  const fetched = Date.parse(forecast.fetchedAt)
  const data = {
    day,
    // when the backend got the data from Open-Meteo; it caches forecasts too
    time: Math.min(Number.isFinite(fetched) ? fetched : Date.now(), Date.now()),
    // the backend could not reach Open-Meteo and sent an older copy
    stale: forecast.stale === true,
    nights: fromForecast(forecast.nights, day),
  }
  if (signal.aborted) throw new Error('Forecast cancelled')
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch {
    /* A fresh response is still usable. */
  }
  return data
}

export function describeNight(night, t, lang) {
  const time = new Date(2000, 0, 1, night.hour).toLocaleTimeString(lang + '-IN', {
    hour: 'numeric',
    minute: '2-digit',
  })
  return [t[night.level], t.lowTemp + ' ' + night.min + '°C', t.coldest + ' ' + time].join('. ')
}
