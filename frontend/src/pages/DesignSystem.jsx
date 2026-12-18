import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeftIcon,
  ArrowsClockwiseIcon,
  BellIcon,
  CloudIcon,
  CloudSunIcon,
  HouseIcon,
  MapPinIcon,
  PlantIcon,
  UserCircleIcon,
  WindIcon,
} from '@phosphor-icons/react'
import { Button, CheckField, Field, RiskLabel } from '../components/Controls.jsx'
import FieldPhoto from '../components/FieldPhoto'

const examples = {
  high: { temp: 2, cloud: 8, wind: 1.1, label: 'High frost risk' },
  medium: { temp: 4, cloud: 25, wind: 1.9, label: 'Medium frost risk' },
  low: { temp: 7, cloud: 50, wind: 2.8, label: 'Low frost risk' },
}

const icons = [
  [HouseIcon, 'Home'],
  [CloudSunIcon, 'Forecast'],
  [PlantIcon, 'My crops'],
  [BellIcon, 'Alerts'],
  [UserCircleIcon, 'Profile'],
]

const samples = [
  ['en', 'Frost is likely tonight.'],
  ['hi', 'आज रात पाला पड़ सकता है।'],
  ['mr', 'आज रात्री दंव पडू शकते.'],
  ['pa', 'ਅੱਜ ਰਾਤ ਕੋਰਾ ਪੈ ਸਕਦਾ ਹੈ।'],
]

function WeatherSample({ level, place }) {
  const { temp, cloud, wind, label } = examples[level]
  return (
    <section
      aria-label="Example weather"
      className="grid overflow-hidden rounded-panel bg-surface sm:grid-cols-2"
    >
      <div aria-live="polite" className="p-6 sm:p-9 lg:p-12">
        <div className="flex items-center gap-2 font-semibold text-muted">
          <MapPinIcon aria-hidden size={21} className="shrink-0" />
          <span className="wrap-anywhere">{place.trim() || 'Sample village'}</span>
        </div>
        <h2 className="mt-6 text-xl font-semibold">Tonight’s low</h2>
        <div className="my-3 flex flex-wrap items-center gap-5">
          <strong className="text-7xl tracking-tighter tabular-nums lg:text-8xl">{temp}°C</strong>
          <RiskLabel level={level}>{label}</RiskLabel>
        </div>
        <div className="mt-7 flex flex-wrap gap-5 border-t border-divider pt-5 text-muted">
          <span className="inline-flex items-center gap-2">
            <CloudIcon size={24} aria-hidden />
            {cloud}% cloud
          </span>
          <span className="inline-flex items-center gap-2">
            <WindIcon size={24} aria-hidden />
            {wind} m/s wind
          </span>
        </div>
      </div>
      <div className="relative min-h-44">
        <FieldPhoto
          sizes="(max-width: 640px) 94vw, 540px"
          className="absolute inset-0 size-full object-cover object-[50%_33%]"
          alt="Frost on potato leaves at sunrise"
        />
      </div>
    </section>
  )
}

function PreviewControls({ level, setLevel, place, setPlace }) {
  const [enabled, setEnabled] = useState(true)
  const [error, setError] = useState('')

  function reset() {
    setPlace('Kheri, Karnal')
    setError('')
    setLevel('high')
    setEnabled(true)
  }

  return (
    <section className="grid content-start gap-4">
      <h2 className="text-2xl font-bold">Controls</h2>
      <Field
        label="Sample risk level"
        disabled={!enabled}
        value={level}
        onChange={(e) => setLevel(e.target.value)}
      >
        {Object.entries(examples).map(([key, sample]) => (
          <option value={key} key={key}>
            {sample.label}
          </option>
        ))}
      </Field>
      <Field
        label="Village"
        maxLength={80}
        value={place}
        error={error}
        onBlur={() => setError(place.trim() ? '' : 'Enter a village name.')}
        onChange={(e) => {
          setPlace(e.target.value)
          setError('')
        }}
      />
      <CheckField checked={enabled} onChange={(e) => setEnabled(e.target.checked)}>
        Enable risk controls
      </CheckField>
      <div className="flex flex-wrap gap-3">
        <Button
          disabled={!enabled}
          icon={ArrowsClockwiseIcon}
          onClick={() => setLevel({ high: 'medium', medium: 'low', low: 'high' }[level])}
        >
          Next risk level
        </Button>
        <Button variant="secondary" onClick={reset}>
          Reset
        </Button>
      </div>
    </section>
  )
}

export default function DesignSystem() {
  const [level, setLevel] = useState('high')
  const [place, setPlace] = useState('Kheri, Karnal')
  return (
    <main className="mx-auto max-w-6xl px-3 pb-14 sm:px-8">
      <title>Design system | FrostGuard</title>
      <Link
        to="/"
        className="inline-flex min-h-11 items-center gap-2 font-semibold text-action hover:underline"
      >
        <ArrowLeftIcon aria-hidden /> FrostGuard
      </Link>
      <h1 className="mt-4 text-heading font-bold">Design system</h1>
      <p className="mb-7 mt-2 text-reading text-muted">
        Sample conditions only. Change the risk level or theme to compare styles.
      </p>
      <WeatherSample level={level} place={place} />
      <div className="mt-6 grid gap-10 rounded-panel bg-surface p-6 sm:p-9 md:grid-cols-2 lg:gap-20 lg:p-12">
        <PreviewControls level={level} setLevel={setLevel} place={place} setPlace={setPlace} />
        <section>
          <h2 className="mb-4 text-2xl font-bold">Reading samples</h2>
          <ul className="grid gap-2 text-reading">
            {samples.map(([lang, text]) => (
              <li lang={lang} key={lang}>
                {text}
              </li>
            ))}
          </ul>
          <h2 className="mb-4 mt-8 text-2xl font-bold">Navigation icons</h2>
          <div className="grid grid-cols-3 gap-x-2 gap-y-5 min-[480px]:grid-cols-5 md:grid-cols-3 lg:grid-cols-5">
            {icons.map(([Icon, label]) => (
              <div key={label} className="grid justify-items-center gap-2 text-sm font-medium">
                <div className="flex gap-1 text-action">
                  <Icon size={24} aria-hidden />
                  <Icon size={24} weight="fill" aria-hidden />
                </div>
                {label}
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}
