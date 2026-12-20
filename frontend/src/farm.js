import { crops } from './cropCatalog.js'
export const stages = { potato: [2, 12], mustard: [6, 12], chickpea: [8, 14], tomato: [0, 16] }
export const stageWindow = (type) => (Object.hasOwn(stages, type) ? stages[type] : null)
export const cropName = (type, labels) => (crops.includes(type) ? labels[type] : type)
export const dateKey = (daysAgo = 0) => {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

export function cropStatus(crop) {
  const days = Math.round((Date.parse(dateKey()) - Date.parse(crop.sowing)) / 86400000)
  const window = stageWindow(crop.type)
  const week = Math.floor(days / 7)
  return { ...crop, days, sensitive: window ? week >= window[0] && week <= window[1] : null }
}

export function demoFarm() {
  return {
    demo: true,
    plantings: [
      { type: 'potato', sowing: dateKey(38) },
      { type: 'mustard', sowing: dateKey(56) },
    ],
  }
}

export const sampleNights = [
  { min: 2, cloud: 8, wind: 1.1, level: 'high' },
  { min: 4, cloud: 25, wind: 1.9, level: 'medium' },
  { min: 7, cloud: 50, wind: 2.8, level: 'low' },
]

const places = [
  ['Kheri, Karnal', 29.7, 77],
  ['Kheri Gujran, Faridabad', 28.37, 77.45],
  ['Kheri Kalan, Sonipat', 29.03, 76.95],
  ['Karnal, Haryana', 29.69, 76.99],
  ['Indri, Haryana', 29.88, 77.06],
  ['Nilokheri, Haryana', 29.84, 76.93],
].map(([name, lat, lon]) => ({ name, lat, lon }))

export async function findPlaces(query, lang, signal) {
  const local = places.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
  if (!query || local.length) return local
  const params = new URLSearchParams({ name: query, language: lang, countryCode: 'IN', count: 6 })
  const response = await fetch('https://geocoding-api.open-meteo.com/v1/search?' + params, { signal })
  if (!response.ok) throw new Error('Search unavailable')
  const { results = [] } = await response.json()
  return results.map((p) => ({
    name: [...new Set([p.name, p.admin2, p.admin1].filter(Boolean))].join(', '),
    lat: p.latitude,
    lon: p.longitude,
  }))
}

export async function placeName(lat, lon, lang, signal) {
  const coordinates = lat.toFixed(4) + ', ' + lon.toFixed(4)
  const params = new URLSearchParams({ latitude: lat, longitude: lon, localityLanguage: lang })
  try {
    const response = await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?' + params, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
    })
    if (!response.ok) {
      return coordinates
    }
    const p = await response.json()
    const parts = [p.locality || p.city, p.district || p.principalSubdivision].map((part) => part?.trim())
    return [...new Set(parts.filter(Boolean))].join(', ') || coordinates
  } catch {
    return coordinates
  }
}
