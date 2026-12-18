import { useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BellIcon, SignOutIcon, SnowflakeIcon } from '@phosphor-icons/react'
import { useFarm } from '../context'
import { Button, CheckField } from '../components/Controls'
import { LocationControl } from './MyCrops'
import { demoFarm } from '../farm'
import { indiaDate } from '../weather'

export default function Profile() {
  const { t, farm, username, updateFarm, notify, logout } = useFarm()
  const navigate = useNavigate()
  const reset = useRef(null)
  async function enable() {
    if (!('Notification' in window)) return notify('notificationsUnavailable')
    try {
      const permission = await Notification.requestPermission()
      updateFarm({ deviceAlerts: permission === 'granted' })
      notify(permission === 'granted' ? 'notificationsOn' : 'notificationsUnavailable')
    } catch {
      notify('notificationsUnavailable')
    }
  }
  async function simulate() {
    const now = new Date().toISOString()
    const alert = {
      id: 'test-' + Date.now(),
      date: indiaDate(),
      created: now,
      min: 2,
      cloud: 8,
      wind: 1.1,
      hour: 5,
      level: 'high',
      source: 'test',
      place: farm.place?.name,
      crops: [...new Set(farm.plantings.map((c) => c.type))],
    }
    updateFarm({ history: [alert, ...(farm.history || [])].slice(0, 50) })
    notify('testAlert')
    if (farm.deviceAlerts && window.Notification?.permission === 'granted') {
      try {
        const reg = await navigator.serviceWorker?.getRegistration()
        const url = '/alerts/' + alert.id
        if (reg?.active) await reg.showNotification(t.testAlert, { body: t.warning, data: { url } })
        else {
          const item = new Notification(t.testAlert, { body: t.warning })
          item.onclick = () => {
            window.focus()
            navigate(url)
            item.close()
          }
        }
      } catch {
        notify('notificationsUnavailable')
      }
    }
    navigate('/alerts/' + alert.id)
  }
  return (
    <div className="profile-grid">
      <section className="panel settings">
        <h2>{username}</h2>
        <p>{farm.email || t.demoFarm}</p>
        <LocationControl />
        <CheckField
          checked={!!farm.autoplay}
          onChange={(e) => updateFarm({ autoplay: e.target.checked })}
        >
          {t.autoplay}
        </CheckField>
        <div className="line">
          <span>{t.deviceNotice}</span>
          {farm.deviceAlerts && window.Notification?.permission === 'granted' ? (
            <Button variant="secondary" onClick={() => updateFarm({ deviceAlerts: false })}>
              {t.disable}
            </Button>
          ) : (
            <Button variant="secondary" icon={BellIcon} onClick={enable}>
              {t.enable}
            </Button>
          )}
        </div>
        <p>{t.localOnly}</p>
        <Button icon={SignOutIcon} variant="secondary" onClick={logout}>
          {t.logout}
        </Button>
      </section>
      {farm.demo && (
        <section className="panel settings">
          <h2>{t.demoFarm}</h2>
          <Button icon={SnowflakeIcon} onClick={simulate}>
            {t.simulate}
          </Button>
          <Button variant="secondary" onClick={() => reset.current.showModal()}>
            {t.resetDemo}
          </Button>
          <dialog ref={reset} aria-label={t.resetDemo}>
            <h2>{t.resetDemo}?</h2>
            <div className="actions">
              <Button variant="secondary" onClick={() => reset.current.close()}>
                {t.cancel}
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  updateFarm({
                    ...demoFarm(),
                    place: null,
                    history: [],
                    read: [],
                    checklists: {},
                    done: [],
                    date: null,
                  })
                  reset.current.close()
                  notify('resetDone')
                }}
              >
                {t.resetDemo}
              </Button>
            </div>
          </dialog>
          <Link className="text-link" to="/alerts">
            {t.alerts}
          </Link>
        </section>
      )}
    </div>
  )
}
