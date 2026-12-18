import { sampleNights } from './farm.js'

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

export function risk(min, cloud, wind) {
  if (min <= 2 || (min <= 4 && cloud < 20 && wind < 2)) return 'high'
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

// Each night is assigned to its evening date. Wind and clouds describe the coldest hour.
export function overnight(hourly, day) {
  const byTime = new Map(hourly.time.map((time, i) => [time, i]))
  return Array.from({ length: 10 }, (_, i) => {
    const date = shiftDate(day, i - 7)
    let coldest
    for (let h = 18; h <= 31; h++) {
      const hour = h % 24
      const at = shiftDate(date, h >= 24 ? 1 : 0) + 'T' + String(hour).padStart(2, '0') + ':00'
      const index = byTime.get(at)
      const min = hourly.temperature_2m[index],
        cloud = hourly.cloud_cover[index],
        wind = hourly.wind_speed_10m[index]
      if (![min, cloud, wind].every(Number.isFinite) || cloud < 0 || cloud > 100 || wind < 0)
        throw new Error('Incomplete hourly forecast')
      if (!coldest || min < coldest.min)
        coldest = { date, hour, min, cloud, wind, level: risk(min, cloud, wind) }
    }
    return coldest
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
  const params = new URLSearchParams({
    latitude,
    longitude,
    timezone: 'Asia/Kolkata',
    start_date: shiftDate(day, -7),
    end_date: shiftDate(day, 3),
    hourly: 'temperature_2m,cloud_cover,wind_speed_10m',
    wind_speed_unit: 'ms',
  })
  const response = await fetch('https://api.open-meteo.com/v1/forecast?' + params, { signal })
  if (!response.ok) throw new Error('Forecast unavailable')
  const { hourly } = await response.json()
  const data = { day, time: Date.now(), nights: overnight(hourly, day) }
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
