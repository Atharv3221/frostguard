import { useState } from 'react'
import { MonitorIcon, MoonIcon, SunIcon } from '@phosphor-icons/react'

const options = [
  ['system', MonitorIcon],
  ['light', SunIcon],
  ['dark', MoonIcon],
]

export default function Appearance({ labels = {
  theme: 'Theme', system: 'Use device theme', light: 'Light theme', dark: 'Dark theme',
} }) {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'system')

  function choose(value) {
    const root = document.documentElement
    if (value === 'system') delete root.dataset.theme
    else root.dataset.theme = value
    setTheme(value)
    try {
      localStorage.setItem('frostguard.theme', value)
    } catch {
      // Keep the selection for this session if storage is unavailable.
    }
  }

  return (
    <div role="group" aria-label={labels.theme} className="flex rounded-full border border-divider bg-surface p-1">
      {options.map(([value, Icon]) => (
        <button key={value} type="button" aria-label={labels[value]} title={labels[value]}
          aria-pressed={theme === value} onClick={() => choose(value)}
          className="grid size-11 place-items-center rounded-full text-muted hover:bg-page aria-pressed:bg-selected aria-pressed:text-action">
          <Icon aria-hidden size={22} weight={theme === value ? 'fill' : 'regular'} />
        </button>
      ))}
    </div>
  )
}
