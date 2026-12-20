import { useState } from 'react'
import { WindIcon, CloudIcon, ArrowsClockwiseIcon, WarningIcon } from '@phosphor-icons/react'
import { RiskLabel, Button } from '../components/Controls'
import { useFarm } from '../context'

export const showsWeatherCredit = (weather) =>
  !['loading', 'fallback', 'stale', 'demo'].includes(weather.source)

export function Source() {
  const { t, lang, weather } = useFarm()
  if (weather.source === 'loading')
    return (
      <p role="status" className="panel">
        {t.loading}
      </p>
    )
  if (['fallback', 'stale'].includes(weather.source))
    return (
      <aside role="alert" className="weather-error">
        <WarningIcon size={24} />
        <span>
          {t[weather.source === 'stale' ? 'stale' : 'unavailable']}{' '}
          {weather.time && new Date(weather.time).toLocaleString(lang + '-IN')}
        </span>
        <Button icon={ArrowsClockwiseIcon} variant="secondary" onClick={weather.retry}>
          {t.retry}
        </Button>
      </aside>
    )
  if (!showsWeatherCredit(weather)) {
    return null
  }
  return (
    <p className="source">
      <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
        Open-Meteo
      </a>{' '}
      · {t.fetched}{' '}
      {new Date(weather.time).toLocaleTimeString(lang + '-IN', {
        hour: 'numeric',
        minute: '2-digit',
        timeZone: 'Asia/Kolkata',
      })}{' '}
      IST
    </p>
  )
}

function Chart({ nights, index, select, dates }) {
  const { t, lang } = useFarm()
  const [metric, chooseMetric] = useState('min')
  const units = { min: '°C', wind: ' m/s', cloud: '%' }
  const labels = { min: t.trend, wind: t.wind, cloud: t.cloud }
  const values = nights.map((night) => night[metric])
  const min = metric === 'min' ? Math.floor(Math.min(2, ...values)) - 2 : 0
  const max =
    metric === 'cloud'
      ? 100
      : metric === 'wind'
        ? Math.max(2, Math.ceil(Math.max(...values)))
        : Math.ceil(Math.max(4, ...values)) + 2
  const y = (value) => ((max - value) * 100) / (max - min)
  const points = values.map((v, i) => [i * 10 + 5, y(v)].join(','))
  const ticks = [max, (max + min) / 2, min]
  const selected = nights[index]
  const hour = new Date(2000, 0, 1, selected.hour).toLocaleTimeString(lang + '-IN', {
    hour: 'numeric',
    minute: '2-digit',
  })
  return (
    <section className="panel chart">
      <h2>{labels[metric]}</h2>
      <div role="group" aria-label={t.metrics} className="crop-filters chart-controls">
        {['min', 'wind', 'cloud'].map((key) => (
          <Button
            key={key}
            variant={key === metric ? 'primary' : 'secondary'}
            aria-pressed={key === metric}
            onClick={() => chooseMetric(key)}
          >
            {key === 'min' ? t.temperature : labels[key]}
          </Button>
        ))}
      </div>
      <p>{t.metricNote}</p>
      <div className="chart-field">
        <div className="chart-axis" aria-hidden="true">
          {ticks.map((v) => (
            <span key={v}>
              {v.toLocaleString(lang + '-IN', { maximumFractionDigits: 1 })}
              {units[metric]}
            </span>
          ))}
        </div>
        <div>
          <div className="periods">
            <span>{t.past}</span>
            <span>{t.forecast}</span>
          </div>
          <div className="plot">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {[0, 50, 100].map((line) => (
                <line
                  key={line}
                  x1="0"
                  x2="100"
                  y1={line}
                  y2={line}
                  stroke="var(--outline)"
                  opacity=".35"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              {metric === 'min' && (
                <line
                  x1="0"
                  x2="100"
                  y1={y(4)}
                  y2={y(4)}
                  stroke="var(--caution)"
                  strokeDasharray="3 4"
                  vectorEffect="non-scaling-stroke"
                />
              )}
              <polyline
                points={points.slice(0, 7).join(' ')}
                fill="none"
                stroke="var(--muted)"
                strokeWidth="2.5"
                vectorEffect="non-scaling-stroke"
              />
              <polyline
                points={points.slice(6).join(' ')}
                fill="none"
                stroke="var(--action)"
                strokeWidth="3"
                strokeDasharray="6 4"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            {nights.map((n, i) => (
              <button
                key={n.date}
                aria-label={[
                  i === 7
                    ? Number(n.date.slice(-2)).toLocaleString(lang + '-IN') + ' ' + dates[i]
                    : dates[i],
                  values[i] + units[metric],
                  t[n.level],
                ].join(', ')}
                aria-pressed={i === index}
                onClick={() => select(i)}
                onFocus={() => select(i)}
              >
                <i style={{ top: Math.max(3, Math.min(97, y(values[i]))) + '%' }} />
                <span>{Number(n.date.slice(-2)).toLocaleString(lang + '-IN')}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      {metric === 'min' && <p className="guide">{t.threshold} · 4°C</p>}
      <div className="reading" aria-live="polite">
        <b>{dates[index]}</b>
        <strong>{nights[index].min}°C</strong>
        <RiskLabel level={nights[index].level}>{t[nights[index].level]}</RiskLabel>
        <span>
          <WindIcon aria-label={t.wind} /> {nights[index].wind} m/s
        </span>
        <span>
          <CloudIcon aria-label={t.cloud} /> {nights[index].cloud}%
        </span>
      </div>
      <p className="mt-3">
        {t.coldest} {hour} IST
      </p>
    </section>
  )
}

export default function Forecast() {
  const { t, weather, lang } = useFarm()
  const { nights } = weather
  const [index, select] = useState(7)
  const dates = nights.map(({ date }, i) =>
    i === 7 && weather.source !== 'stale'
      ? t.tonight
      : new Date(date + 'T12:00').toLocaleDateString(lang + '-IN', { day: 'numeric', month: 'short' }),
  )
  return (
    <div className="forecast-grid">
      <Chart nights={nights} dates={dates} index={index} select={select} />
      <section className="panel night-list">
        {[
          [7, 8, 9],
          [6, 5, 4, 3, 2, 1, 0],
        ].map((group, g) => (
          <div key={g}>
            <h2>{g ? t.past : weather.source === 'stale' ? t.forecast : t.nights}</h2>
            {group.map((i) => {
              const n = nights[i]
              return (
                <button key={n.date} aria-pressed={index === i} onClick={() => select(i)}>
                  <span>{dates[i]}</span>
                  <b>{n.min}°C</b>
                  <RiskLabel level={n.level}>{t[n.level]}</RiskLabel>
                  <small>
                    {t.wind} {n.wind} m/s · {t.cloud} {n.cloud}%
                  </small>
                </button>
              )
            })}
          </div>
        ))}
      </section>
    </div>
  )
}
