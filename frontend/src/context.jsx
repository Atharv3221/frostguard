import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircleIcon, WarningIcon, XIcon } from '@phosphor-icons/react'
import en from './locales/en.json'
import hi from './locales/hi.json'
import pa from './locales/pa.json'
import mr from './locales/mr.json'
import { demoFarm } from './farm'
import useWeather from './useWeather'
import { forecastAlert } from './alerts'
import {
  api,
  cropBody,
  demoEmail,
  getToken,
  onUnauthorized,
  preferencesBody,
  setToken,
  toPlace,
  toPlanting,
} from './api'

export const languages = { en: 'English', hi: 'हिंदी', mr: 'मराठी', pa: 'ਪੰਜਾਬੀ' }
export const words = { en, hi, mr, pa }
const Context = createContext(null)
export const useFarm = () => useContext(Context)
const errorToasts = new Set(['storageErr', 'serverErr', 'sessionEnded'])

function read(key) {
  try {
    return JSON.parse(localStorage.getItem('frostguard.' + key))
  } catch {
    return null
  }
}

function write(key, value) {
  try {
    if (value === null) {
      localStorage.removeItem('frostguard.' + key)
    } else {
      localStorage.setItem('frostguard.' + key, JSON.stringify(value))
    }
    return true
  } catch {
    return false
  }
}

// The demo account is shared and read-only on the server, so the demo farm
// (location and crops) is kept only on this device.
const demoKey = 'demo.farm'
const localId = () => 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
const newDemoFarm = () => ({
  place: null,
  plantings: demoFarm().plantings.map((p) => ({ ...p, id: localId(), place: null })),
})
function readDemoFarm() {
  const saved = read(demoKey)
  if (Array.isArray(saved?.plantings)) {
    return saved
  }
  const fresh = newDemoFarm()
  write(demoKey, fresh)
  return fresh
}

// A demo crop's live frost evaluation, in the shape of a notification from the server.
function demoNotification(planting, evaluation, readIds) {
  const id = 'demo-' + planting.id + '-' + evaluation.tonight.date
  return {
    id,
    cropId: planting.id,
    cropName: evaluation.name,
    message: evaluation.message,
    suggestion: evaluation.suggestions.join('\n'),
    audioKey: null,
    read: readIds.includes(id),
    // 18:00 in India on the evening of the night, so it stays the same all day
    createdAt: evaluation.tonight.date + 'T12:30:00Z',
  }
}

// The account comes from the backend: user, location (preferences) and crops.
// A copy is kept on the device so the farm still opens offline.
async function fetchAccount() {
  const user = await api.me()
  if (user.email === demoEmail) {
    return { user, demo: true, language: null, ...readDemoFarm() }
  }
  const [preferences, crops] = await Promise.all([api.preferences(), api.crops()])
  return {
    user,
    demo: false,
    language: preferences.language?.toLowerCase(),
    place: toPlace(preferences),
    plantings: crops.map(toPlanting),
  }
}

export function FarmProvider({ children }) {
  const navigate = useNavigate()
  const [lang, setLang] = useState(() => {
    const locale = read('lang') || navigator.language.split('-')[0]
    return Object.hasOwn(words, locale) ? locale : 'en'
  })
  const [status, setStatus] = useState(() => (getToken() ? 'loading' : 'none'))
  const [account, setAccount] = useState(null)
  const accountRef = useRef(null)
  // Settings and history that only live on this device: checklists, read state,
  // forecast and test alerts, autoplay and notification permission.
  const [device, setDevice] = useState({})
  const deviceRef = useRef(device)
  const [notifications, setNotifications] = useState([])
  const [unread, setUnread] = useState(0)
  const notificationChanges = useRef(0)
  const [toast, setToast] = useState(null)
  const t = words[lang]
  const notify = (key) => setToast(key ? { key } : null)
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(timer)
  }, [toast])

  function save(key, value) {
    if (!write(key, value)) {
      notify('storageErr')
    }
  }
  function update(change) {
    const next = { ...accountRef.current, ...change(accountRef.current) }
    accountRef.current = next
    setAccount(next)
    write('session', { ...next, offline: false })
    if (next.demo) {
      save(demoKey, { place: next.place, plantings: next.plantings })
    }
  }
  function open(next, { offline = false, useServerLanguage = false } = {}) {
    const stored = read('device.' + next.user.userId) || {}
    deviceRef.current = stored
    setDevice(stored)
    accountRef.current = { ...next, offline }
    setAccount(accountRef.current)
    setStatus('ready')
    if (!offline) {
      write('session', next)
    }
    // The demo account is shared, so it keeps the language chosen on this device.
    if (useServerLanguage && !next.demo && Object.hasOwn(words, next.language)) {
      setLang(next.language)
      save('lang', next.language)
    }
  }
  function endSession(reason) {
    setToken(null)
    write('session', null)
    accountRef.current = null
    setAccount(null)
    setStatus('none')
    setNotifications([])
    setUnread(0)
    setToast(reason ? { key: reason } : null)
  }
  const endRef = useRef(endSession)
  endRef.current = endSession
  useEffect(() => onUnauthorized(() => endRef.current('sessionEnded')), [])

  // Reopen the saved session on start. Offline, fall back to the copy on this device.
  useEffect(() => {
    if (!getToken()) {
      return
    }
    let active = true
    fetchAccount()
      .then((next) => active && open(next, { useServerLanguage: true }))
      .catch((error) => {
        if (!active || error.status === 401) {
          return
        }
        const saved = read('session')
        if (saved?.user) {
          open(saved, { offline: true })
        } else {
          setStatus('none')
          notify('serverErr')
        }
      })
    return () => {
      active = false
    }
  }, [])

  // Back online after opening the device copy: load the real account again.
  useEffect(() => {
    if (!account?.offline) {
      return
    }
    const reload = () => fetchAccount().then((next) => open(next), () => {})
    window.addEventListener('online', reload)
    return () => window.removeEventListener('online', reload)
  }, [account?.offline])

  async function refreshNotifications() {
    if (!getToken()) {
      return
    }
    const started = notificationChanges.current
    if (accountRef.current?.demo) {
      return refreshDemoNotifications(started)
    }
    try {
      const [list, count] = await Promise.all([api.notifications(), api.unreadCount()])
      if (started === notificationChanges.current) {
        setNotifications(list)
        setUnread(count.count)
      }
    } catch {
      /* Keep the alerts already shown. */
    }
  }
  // The demo farm gets no alerts from the daily job, so each crop is evaluated live.
  async function refreshDemoNotifications(started) {
    const { plantings, place } = accountRef.current
    const readIds = deviceRef.current.demoRead || []
    const results = await Promise.allSettled(
      plantings.map((p) => api.evaluateCrop(cropBody(p, p.place || place))),
    )
    if (started !== notificationChanges.current || !accountRef.current?.demo) {
      return
    }
    const list = []
    results.forEach((result, i) => {
      if (result.status === 'fulfilled' && result.value.alert && result.value.tonight) {
        list.push(demoNotification(plantings[i], result.value, readIds))
      }
    })
    if (list.length || results.every((r) => r.status === 'fulfilled')) {
      setNotifications(list)
      setUnread(list.filter((n) => !n.read).length)
    }
  }
  useEffect(() => {
    if (status !== 'ready' || account?.offline) {
      return
    }
    refreshNotifications()
    const visible = () => document.visibilityState === 'visible' && refreshNotifications()
    document.addEventListener('visibilitychange', visible)
    return () => document.removeEventListener('visibilitychange', visible)
  }, [status, account?.user.userId, account?.offline])

  // Runs a change on the server. Returns true when it worked.
  async function attempt(action, success) {
    try {
      await action()
      if (success) {
        notify(success)
      }
      return true
    } catch (error) {
      if (error.status !== 401) {
        notify('serverErr')
      }
      return false
    }
  }

  // Returns null on success, or the ApiError for the form to explain.
  async function login(email, password) {
    try {
      const { token } = await api.login({ email, password })
      setToken(token)
      open(await fetchAccount(), { useServerLanguage: true })
      navigate('/home', { replace: true })
      return null
    } catch (error) {
      setToken(null)
      return error
    }
  }
  async function signup({ name, email, password, place, plantings }) {
    try {
      const { token } = await api.signup({ name, email, password })
      setToken(token)
    } catch (error) {
      return error
    }
    let complete = true
    try {
      await api.savePreferences(preferencesBody(lang, place))
      for (const planting of plantings) {
        await api.addCrop(cropBody(planting, place))
      }
    } catch {
      complete = false
    }
    try {
      open(await fetchAccount())
    } catch (error) {
      setToken(null)
      return error
    }
    notify(complete ? 'saved' : 'serverErr')
    navigate('/home', { replace: true })
    return null
  }
  async function startDemo() {
    try {
      const { token } = await api.demo()
      setToken(token)
      open(await fetchAccount())
      navigate('/home', { replace: true })
    } catch {
      setToken(null)
      notify('serverErr')
    }
  }
  function logout() {
    endSession()
    navigate('/', { replace: true })
  }

  function changeLanguage(value) {
    setLang(value)
    save('lang', value)
    const current = accountRef.current
    if (!current || current.demo) {
      return
    }
    api.savePreferences(preferencesBody(value, current.place)).then(
      () => update(() => ({ language: value })),
      (error) => error.status !== 401 && notify('serverErr'),
    )
  }

  // Device-only settings and history. Account changes go through the functions below.
  function updateFarm(data) {
    const id = accountRef.current?.user.userId
    if (id === undefined) {
      return
    }
    const next = { ...deviceRef.current, ...data }
    deviceRef.current = next
    setDevice(next)
    save('device.' + id, next)
  }

  function addPlanting(planting, success) {
    return attempt(async () => {
      if (accountRef.current.demo) {
        const crop = { ...planting, id: localId(), place: accountRef.current.place }
        update((a) => ({ plantings: [...a.plantings, crop] }))
        refreshNotifications()
        return
      }
      const crop = await api.addCrop(cropBody(planting, accountRef.current.place))
      update((a) => ({ plantings: [...a.plantings, toPlanting(crop)] }))
    }, success)
  }
  // The API has no way to edit a crop, so a changed crop is added again and the old one deleted.
  async function replacePlanting(planting, changes) {
    const place = changes.place || planting.place || accountRef.current.place
    if (accountRef.current.demo) {
      const crop = { ...planting, ...changes, place }
      update((a) => ({ plantings: a.plantings.map((p) => (p.id === planting.id ? crop : p)) }))
      return
    }
    const crop = toPlanting(await api.addCrop(cropBody({ ...planting, ...changes }, place)))
    try {
      await api.deleteCrop(planting.id)
    } catch (error) {
      update((a) => ({ plantings: [...a.plantings, crop] }))
      throw error
    }
    update((a) => ({ plantings: [...a.plantings.filter((p) => p.id !== planting.id), crop] }))
  }
  function changeSowing(planting, sowing, success) {
    return attempt(async () => {
      await replacePlanting(planting, { sowing })
      refreshNotifications()
    }, success)
  }
  function removePlanting(planting, success) {
    return attempt(async () => {
      if (!accountRef.current.demo) {
        await api.deleteCrop(planting.id)
      }
      update((a) => ({ plantings: a.plantings.filter((p) => p.id !== planting.id) }))
      refreshNotifications()
    }, success)
  }
  // Saves the farm location and moves the crops there, since frost alerts use each crop's location.
  function saveLocation(place, success) {
    return attempt(async () => {
      if (!accountRef.current.demo) {
        await api.savePreferences(preferencesBody(lang, place))
      }
      update(() => ({ place }))
      for (const planting of accountRef.current.plantings) {
        if (planting.place?.lat === place.lat && planting.place?.lon === place.lon) {
          continue
        }
        await replacePlanting(planting, { place })
      }
      refreshNotifications()
    }, success)
  }
  function resetDemo(success) {
    return attempt(async () => {
      update(newDemoFarm)
      updateFarm({ history: [], read: [], demoRead: [], checklists: {}, done: [], date: null })
      refreshNotifications()
    }, success)
  }

  async function markNotificationRead(id) {
    notificationChanges.current += 1
    if (accountRef.current?.demo) {
      markDemoRead([id])
      return
    }
    try {
      const updated = await api.markRead(id)
      setNotifications((list) => list.map((item) => (item.id === id ? updated : item)))
    } catch {
      /* It stays unread and is marked next time. */
    }
    await refreshNotifications()
  }
  // Demo alerts are evaluated live, so their read state is kept on this device.
  function markDemoRead(ids) {
    updateFarm({ demoRead: [...new Set([...(deviceRef.current.demoRead || []), ...ids])].slice(-200) })
    setNotifications((list) => {
      const next = list.map((item) => (ids.includes(item.id) ? { ...item, read: true } : item))
      setUnread(next.filter((n) => !n.read).length)
      return next
    })
  }
  async function markAllRead(localIds) {
    updateFarm({ read: [...new Set([...(deviceRef.current.read || []), ...localIds])] })
    notificationChanges.current += 1
    if (accountRef.current?.demo) {
      markDemoRead(notifications.map((n) => n.id))
      return true
    }
    const done = await attempt(async () => {
      await api.markAllRead()
      setNotifications((list) => list.map((item) => ({ ...item, read: true })))
    })
    await refreshNotifications()
    return done
  }

  const farm = useMemo(
    () =>
      account && {
        ...device,
        id: account.user.userId,
        name: account.user.name,
        email: account.user.email,
        demo: account.demo,
        offline: account.offline,
        place: account.place,
        plantings: account.plantings,
      },
    [account, device],
  )
  const weather = useWeather(farm?.place)
  useEffect(() => {
    if (!farm) return
    const alert = forecastAlert(farm, weather)
    if (!alert || farm.history?.some((item) => item.id === alert.id)) return
    updateFarm({ history: [alert, ...(farm.history || [])].slice(0, 50) })
  }, [farm, weather.nights, weather.source])
  return (
    <Context.Provider
      value={{
        lang,
        t,
        changeLanguage,
        notify,
        status,
        farm,
        weather,
        updateFarm,
        login,
        signup,
        startDemo,
        logout,
        addPlanting,
        changeSowing,
        removePlanting,
        saveLocation,
        resetDemo,
        notifications,
        unread,
        refreshNotifications,
        markNotificationRead,
        markAllRead,
        username: farm?.demo ? t.demoUser : farm?.name,
        location: farm?.place?.name || t.kheri,
      }}
    >
      {children}
      <div role="status" aria-live="polite">
        {toast && (
          <div className="toast">
            {errorToasts.has(toast.key) ? (
              <WarningIcon size={23} aria-hidden />
            ) : (
              <CheckCircleIcon size={23} aria-hidden />
            )}{' '}
            {t[toast.key]}
            <button aria-label={t.close} onClick={() => setToast(null)}>
              <XIcon size={18} />
            </button>
          </div>
        )}
      </div>
    </Context.Provider>
  )
}
