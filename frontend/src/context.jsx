import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircleIcon, WarningIcon, XIcon } from '@phosphor-icons/react'
import en from './locales/en.json'
import hi from './locales/hi.json'
import pa from './locales/pa.json'
import mr from './locales/mr.json'
import { demoFarm } from './farm'
import useWeather from './useWeather'
import { forecastAlert } from './alerts'

export const languages = { en: 'English', hi: 'हिंदी', mr: 'मराठी', pa: 'ਪੰਜਾਬੀ' }
export const words = { en, hi, mr, pa }
const Context = createContext(null)
export const useFarm = () => useContext(Context)

function read(key) {
  try {
    return JSON.parse(localStorage.getItem('frostguard.' + key))
  } catch {
    return null
  }
}

export function FarmProvider({ children }) {
  const navigate = useNavigate()
  const [lang, setLang] = useState(() => {
    const locale = read('lang') || navigator.language.split('-')[0]
    return Object.hasOwn(words, locale) ? locale : 'en'
  })
  const [farms, setFarms] = useState(() => read('farms') || {})
  const farmsRef = useRef(farms)
  const [active, setActive] = useState(() => read('active'))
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
    try {
      localStorage.setItem('frostguard.' + key, JSON.stringify(value))
    } catch {
      notify('storageErr')
    }
  }
  function changeLanguage(value) {
    setLang(value)
    save('lang', value)
  }
  function updateFarm(data, id = active) {
    const current = farmsRef.current
    const next = { ...current, [id]: { ...current[id], ...data } }
    farmsRef.current = next
    setFarms(next)
    save('farms', next)
  }
  function openFarm(id, data) {
    if (data) {
      notify('saved')
      updateFarm(data, id)
    } else if (id === 'demo' && !farms.demo) updateFarm(demoFarm(), id)
    setActive(id)
    save('active', id)
    navigate('/home', { replace: true })
  }
  function logout() {
    setActive(null)
    save('active', null)
    setToast(null)
    navigate('/', { replace: true })
  }
  const farm = farms[active]
  const weather = useWeather(farm?.place)
  useEffect(() => {
    if (!farm) return
    const alert = forecastAlert(farm, weather)
    if (!alert || farm.history?.some((item) => item.id === alert.id)) return
    updateFarm({ history: [alert, ...(farm.history || [])].slice(0, 50) })
  }, [active, farm, weather.nights, weather.source])
  return (
    <Context.Provider
      value={{
        lang,
        t,
        changeLanguage,
        notify,
        farm,
        weather,
        updateFarm,
        openFarm,
        hasFarm: (id) => Object.hasOwn(farms, id),
        logout,
        username: farm?.demo ? t.ramesh : farm?.name,
        location: farm?.place?.name || t.kheri,
      }}
    >
      {children}
      <div role="status" aria-live="polite">
        {toast && (
          <div className="toast">
            {toast.key === 'storageErr' ? (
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
