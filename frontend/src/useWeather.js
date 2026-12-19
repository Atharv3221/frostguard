import { useEffect, useState } from 'react'
import { cachedWeather, getWeather, indiaDate, grid, samples, ttl } from './weather'

export default function useWeather(place) {
  const cell = grid(place)
  const [day, setDay] = useState(indiaDate)
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [online, setOnline] = useState(() => navigator.onLine)
  const key = cell + '-' + day + '-' + attempt
  useEffect(() => {
    const on = () => {
      setOnline(true)
      setAttempt((value) => value + 1)
    }
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    const timer = setInterval(() => setDay(indiaDate()), 30000)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
      clearInterval(timer)
    }
  }, [])
  useEffect(() => {
    if (!cell) return
    const controller = new AbortController()
    let active = true,
      refresh
    const timeout = setTimeout(() => controller.abort(), 12000)
    getWeather(cell, day, controller.signal)
      .then((data) => {
        if (!active) return
        setResult({ ...data, key, source: data.stale ? 'stale' : 'live' })
        // A stale copy means Open-Meteo is failing, so wait a while before asking again.
        const wait = data.stale ? 5 * 60 * 1000 : Math.max(60 * 1000, data.time + ttl - Date.now())
        refresh = setTimeout(() => setAttempt((a) => a + 1), wait)
      })
      .catch(() => {
        const saved = cachedWeather(cell)
        if (active)
          setResult(
            saved
              ? { ...saved, key, source: 'stale' }
              : { key, source: 'fallback', nights: samples(day) },
          )
      })
      .finally(() => clearTimeout(timeout))
    return () => {
      active = false
      clearTimeout(timeout)
      clearTimeout(refresh)
      controller.abort()
    }
  }, [cell, day, key])
  if (!cell) return { source: 'demo', nights: samples(day) }
  if (result?.key !== key) {
    const saved = cachedWeather(cell)
    if (saved && !navigator.onLine)
      return { ...saved, source: 'stale', retry: () => setAttempt((a) => a + 1) }
    return { source: 'loading' }
  }
  return {
    ...result,
    source: !online && result.source === 'live' ? 'stale' : result.source,
    retry: () => setAttempt((a) => a + 1),
  }
}
