import { cropStatus } from './farm.js'
import { grid } from './weather.js'

export function forecastAlert(farm, weather) {
  if (['fallback', 'stale'].includes(weather.source) || !weather.nights) return null
  const night = weather.nights[7]
  const statuses = farm.plantings.map(cropStatus)
  const crops = [...new Set(statuses.filter((c) => c.sensitive !== false).map((c) => c.type))]
  if (!crops.length || night.level === 'low') return null
  return {
    ...night,
    id: 'forecast-' + night.date + '-' + (grid(farm.place) || 'demo'),
    crops,
    areaOnly: statuses.every(c => c.sensitive !== true),
    source: weather.source,
    place: farm.place?.name,
  }
}

export function latestAlerts(farm, weather) {
  const current = forecastAlert(farm, weather)
  const history = farm.history || []
  return current ? [...history.filter((a) => a.id !== current.id), current] : history
}

const istDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

// A notification from GET /api/notifications, as an alert list item. Its URL id is "n" + the server id.
export function serverAlert(notification) {
  return {
    id: 'n' + notification.id,
    date: istDay.format(new Date(notification.createdAt)),
    created: notification.createdAt,
    server: notification,
  }
}
