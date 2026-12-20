import { useEffect, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  BellIcon,
  SnowflakeIcon,
  ArrowRightIcon,
  DropIcon,
  PlantIcon,
  ChecksIcon,
} from '@phosphor-icons/react'
import { useFarm } from '../context'
import { latestAlerts, serverAlert } from '../alerts'
import { describeNight } from '../weather'
import { Button, RiskLabel } from '../components/Controls'
import Voice from '../components/Voice'
import { cropName } from '../farm'

export function Tasks({ alert }) {
  const { t, farm, updateFarm, notify } = useFarm()
  const done =
    farm.checklists?.[alert.id] ||
    (alert.source === 'demo' && farm.date === alert.date ? farm.done : []) ||
    []
  function toggle(key) {
    const next = done.includes(key) ? done.filter((k) => k !== key) : [...done, key]
    notify(next.length === 2 ? 'done' : 'updated')
    updateFarm({ checklists: { ...farm.checklists, [alert.id]: next } })
  }
  return (
    <section className="panel tasks">
      <div className="line">
        <h2>{t.tasks}</h2>
        <strong>{done.length} / 2</strong>
      </div>
      <progress aria-label={t.done} max="2" value={done.length} />
      {[
        ['water', DropIcon],
        ['cover', PlantIcon],
      ].map(([key, Icon]) => (
        <label key={key}>
          <Icon weight="duotone" aria-hidden />
          <span>{t[key]}</span>
          <input type="checkbox" checked={done.includes(key)} onChange={() => toggle(key)} />
        </label>
      ))}
    </section>
  )
}

// A frost alert from the backend's daily check.
function ServerAdvisory({ alert }) {
  const { t, lang, farm } = useFarm()
  const { id, cropName: crop, message, suggestion, audioKey, createdAt } = alert.server
  const advice = (suggestion || '').split('\n').filter(Boolean)
  return (
    <div className="dash-grid">
      <section className="panel advisory">
        <Link className="text-link justify-start" to="/alerts">
          {t.back}
        </Link>
        <h2>
          <SnowflakeIcon aria-hidden />
          {t.frost}
        </h2>
        <p>
          {new Date(createdAt).toLocaleString(lang + '-IN', {
            dateStyle: 'medium',
            timeStyle: 'short',
            timeZone: 'Asia/Kolkata',
          })}
        </p>
        <p className="wrap-anywhere">{cropName(crop, t)}</p>
        <p>{message}</p>
        <Voice key={id} notificationId={audioKey ? id : undefined} auto={!!farm.autoplay} />
      </section>
      {advice.length > 0 && (
        <section className="panel tasks">
          <h2>{t.advice}</h2>
          <ul className="advice">
            {advice.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

export default function Alerts() {
  const {
    t,
    lang,
    farm,
    weather,
    updateFarm,
    notifications,
    refreshNotifications,
    markNotificationRead,
    markAllRead,
  } = useFarm()
  const { id } = useParams()
  const marking = useRef(new Set())
  useEffect(() => {
    refreshNotifications()
  }, [])
  const local = latestAlerts(farm, weather)
  const alerts = [...notifications.map(serverAlert), ...local].sort(
    (a, b) => b.date.localeCompare(a.date) || (b.created || '').localeCompare(a.created || ''),
  )
  const isRead = (a) => (a.server ? a.server.read : farm.read?.includes(a.id))
  const selected = alerts.find((a) => a.id === id)
  useEffect(() => {
    if (!selected || isRead(selected)) {
      return
    }
    if (selected.server) {
      if (marking.current.has(id)) {
        return
      }
      marking.current.add(id)
      markNotificationRead(selected.server.id).finally(() => marking.current.delete(id))
    } else {
      updateFarm({
        read: [...(farm.read || []), id],
        history: [selected, ...(farm.history || []).filter((a) => a.id !== id)].slice(0, 50),
      })
    }
  }, [id, selected, farm.read, updateFarm])
  if (id && !selected)
    return (
      <section className="panel">
        <h2>{t.noAlerts}</h2>
        <Link className="text-link" to="/alerts">
          {t.back}
        </Link>
      </section>
    )
  if (!id)
    return (
      <section className="panel alert-list">
        {!alerts.length && <p>{t.noAlerts}</p>}
        {alerts.some((a) => !isRead(a)) && (
          <div className="alert-tools">
            <Button
              variant="secondary"
              icon={ChecksIcon}
              onClick={() => markAllRead(local.map((a) => a.id))}
            >
              {t.markAllRead}
            </Button>
          </div>
        )}
        {alerts.map((a) => (
          <Link to={'/alerts/' + a.id} key={a.id} className="alert-row">
            <BellIcon size={24} weight={isRead(a) ? 'regular' : 'fill'} aria-hidden />
            <div>
              <h2 className="wrap-anywhere">
                {a.server
                  ? t.frost + ' · ' + cropName(a.server.cropName, t)
                  : a.source === 'test'
                    ? t.testAlert
                    : t.frost}
              </h2>
              <p>
                {a.server ? a.date : a.date + ' · ' + a.min + '°C'} · {t[isRead(a) ? 'read' : 'unread']}
              </p>
            </div>
            {!a.server && <RiskLabel level={a.level}>{t[a.level]}</RiskLabel>}
            <ArrowRightIcon aria-hidden />
          </Link>
        ))}
      </section>
    )
  if (selected.server) {
    return <ServerAdvisory alert={selected} />
  }
  const message = (copy, locale) => describeNight(selected, copy, locale)
  return (
    <div className="dash-grid">
      <section className="panel advisory">
        <Link className="text-link justify-start" to="/alerts">
          {t.back}
        </Link>
        <h2>
          <SnowflakeIcon aria-hidden />
          {selected.source === 'test' ? t.testAlert : t.frost}
        </h2>
        <p>
          {selected.date} · {message(t, lang)}
        </p>
        {selected.place && <p>{selected.place}</p>}
        <p>{t[selected.source === 'live' ? 'area' : 'weather']}</p>
        <p>
          {t.wind} {selected.wind} m/s · {t.cloud} {selected.cloud}%
        </p>
        <p className="wrap-anywhere">{selected.crops.map((key) => cropName(key, t)).join(', ')}</p>
        {selected.areaOnly && (
          <p>
            {t.unknownStage} {t.areaNote}
          </p>
        )}
        <Voice key={selected.id} message={message} tasks={!selected.areaOnly} auto={!!farm.autoplay} />
      </section>
      {!selected.areaOnly && <Tasks alert={selected} />}
    </div>
  )
}
