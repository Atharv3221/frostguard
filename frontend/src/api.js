// Client for the FrostGuard backend. The endpoints are described in docs/API.md
// at the repository root.

// Empty means same origin: in development Vite forwards /api to the backend.
const base = (import.meta.env?.VITE_API_URL || '').replace(/\/$/, '')
const tokenKey = 'frostguard.token'

export class ApiError extends Error {
  constructor(status, detail, errors) {
    super(detail || 'Request failed')
    // 0 means the server could not be reached
    this.status = status
    this.errors = errors || {}
  }
}

export function getToken() {
  try {
    return localStorage.getItem(tokenKey)
  } catch {
    return null
  }
}

export function setToken(token) {
  try {
    if (token) {
      localStorage.setItem(tokenKey, token)
    } else {
      localStorage.removeItem(tokenKey)
    }
  } catch {
    /* The session lasts until the page is closed. */
  }
}

let unauthorized = () => {}
// Called when the server rejects the saved token, for example after it expires.
export function onUnauthorized(callback) {
  unauthorized = callback
}

async function request(path, { method = 'GET', body, signal, auth = true } = {}) {
  const token = auth ? getToken() : null
  const headers = {}
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  if (token) {
    headers.Authorization = 'Bearer ' + token
  }
  let response
  try {
    response = await fetch(base + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (signal?.aborted) {
      throw error
    }
    throw new ApiError(0, 'Network error')
  }
  if (response.status === 204) {
    return null
  }
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401 && token) {
      unauthorized()
    }
    throw new ApiError(response.status, data?.detail, data?.errors)
  }
  return data
}

export const api = {
  signup: (body) => request('/api/auth/signup', { method: 'POST', body, auth: false }),
  login: (body) => request('/api/auth/login', { method: 'POST', body, auth: false }),
  demo: () => request('/api/auth/demo', { method: 'POST', auth: false }),
  me: () => request('/api/auth/me'),
  forecast: (lat, lon, signal) =>
    request('/api/forecast?' + new URLSearchParams({ lat, lon }), { signal }),
  crops: () => request('/api/crops'),
  addCrop: (body) => request('/api/crops', { method: 'POST', body }),
  deleteCrop: (id) => request('/api/crops/' + id, { method: 'DELETE' }),
  // Tonight's frost risk for a crop that is not saved (the demo farm's crops).
  evaluateCrop: (body) => request('/api/crops/evaluate', { method: 'POST', body }),
  cropEvaluation: (id) => request('/api/crops/' + id + '/evaluation'),
  preferences: () => request('/api/preferences'),
  savePreferences: (body) => request('/api/preferences', { method: 'PUT', body }),
  notifications: () => request('/api/notifications'),
  unreadCount: () => request('/api/notifications/unread-count'),
  notificationAudio: (id) => request('/api/notifications/' + id + '/audio'),
  speak: (text, language) =>
    request('/api/voice', { method: 'POST', body: { text, language: language.toUpperCase() } }),
  markRead: (id) => request('/api/notifications/' + id + '/read', { method: 'PATCH' }),
  markAllRead: () => request('/api/notifications/read-all', { method: 'PATCH' }),
}

export const demoEmail = 'demo@frostguard.app'

// Crops are stored with coordinates. When the farm has no saved location
// (such as a new demo farm), they use the area the app shows by default.
export const defaultPlace = { name: 'Kheri, Karnal', lat: 29.7, lon: 77 }

export function toPlace(preferences) {
  const { latitude: lat, longitude: lon, locationName } = preferences || {}
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return null
  }
  return { lat, lon, name: locationName || lat.toFixed(4) + ', ' + lon.toFixed(4) }
}

export function toPlanting(crop) {
  return { id: crop.id, type: crop.name, sowing: crop.sowedDate, place: toPlace(crop) }
}

export function preferencesBody(lang, place) {
  return {
    language: lang.toUpperCase(),
    latitude: place?.lat ?? null,
    longitude: place?.lon ?? null,
    locationName: place?.name?.slice(0, 150) ?? null,
  }
}

export function cropBody(planting, place) {
  const where = place || defaultPlace
  return {
    name: planting.type.slice(0, 50),
    latitude: where.lat,
    longitude: where.lon,
    locationName: where.name?.slice(0, 150) ?? null,
    sowedDate: planting.sowing,
  }
}
