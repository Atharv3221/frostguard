import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CloudIcon,
  CloudMoonIcon,
  WindIcon,
  MapPinIcon,
  MoonStarsIcon,
  ArrowRightIcon,
  SunHorizonIcon,
} from '@phosphor-icons/react'
import { useFarm } from '../context'
import { cropName, cropStatus } from '../farm'
import { describeNight } from '../weather'
import { forecastAlert } from '../alerts'
import { RiskLabel } from '../components/Controls'
import CropArt from '../components/CropArt'
import Voice from '../components/Voice'
import MyCrops from './MyCrops'
import Forecast, { Source } from './Forecast'
import Alerts, { Tasks } from './Alerts'
import Profile from './Profile'
import FieldPhoto from '../components/FieldPhoto'

function Outlook({ nights, index, choose, stale }) {
  const { t, lang } = useFarm()
  return (
    <section className="panel outlook">
      <h2>{stale ? t.forecast : t.nights}</h2>
      {nights.map(({ level, min }, i) => {
        const Icon = [MoonStarsIcon, CloudMoonIcon, CloudIcon][i]
        return (
          <button key={i} onClick={() => choose(i)} aria-pressed={index === i}>
            <Icon weight="duotone" />
            <span>
              {i === 0 && !stale
                ? t.tonight
                : new Date(nights[i].date + 'T12:00').toLocaleDateString(lang + '-IN', {
                    weekday: 'short',
                    day: 'numeric',
                  })}
            </span>
            <b>{min}°C</b>
            <RiskLabel level={level}>{t[level]}</RiskLabel>
          </button>
        )
      })}
    </section>
  )
}

function Plantings({ list }) {
  const { t } = useFarm()
  return (
    <section className="panel plantings">
      <div className="line">
        <h2>{t.crops}</h2>
        <Link className="text-link" to="/crops">
          {t.manageCrops}
          <ArrowRightIcon aria-hidden />
        </Link>
      </div>
      {!list.length && <p>{t.chooseCrop}</p>}
      <div className="plantings-grid">
        {list.map(({ id, type, sowing, sensitive, days }) => (
          <article key={id ?? type + sowing}>
            <CropArt type={type} />
            <div>
              <h3 className="wrap-anywhere">{cropName(type, t)}</h3>
              <small>
                {t.days} · {days}
              </small>
            </div>
            {sensitive !== null && (
              <span className={sensitive ? 'sensitive' : ''}>{t[sensitive ? 'sensitive' : 'outside']}</span>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}

function FarmHome({ list }) {
  const { t, lang, farm, weather } = useFarm()
  const [index, choose] = useState(0)
  const nights = weather.nights.slice(7)
  const night = nights[index]
  const date = new Date(night.date + 'T12:00').toLocaleDateString(lang + '-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  })
  const time = new Date(2000, 0, 1, night.hour).toLocaleTimeString(lang + '-IN', {
    hour: 'numeric',
    minute: '2-digit',
  })
  const alert = index === 0 ? forecastAlert(farm, weather) : null
  const message = (copy, locale) => describeNight(night, copy, locale)
  return (
    <div className="dash-grid">
      <section className={'panel conditions ' + night.level}>
        <FieldPhoto sizes="(max-width: 900px) 1px, 680px" loading="lazy" />
        <div className="conditions-main">
          <div className="line">
            <strong>{index || weather.source === 'stale' ? date : t.lowTemp}</strong>
            {alert && <Voice message={message} tasks={!alert.areaOnly} />}
          </div>
          <div className="temp">
            <b>{night.min}°C</b>
            <RiskLabel level={night.level}>{t[night.level]}</RiskLabel>
          </div>
          <p>
            <SunHorizonIcon aria-hidden />
            {t.coldest} {time}
          </p>
          <div className="metrics">
            <span>
              <WindIcon /> {t.wind} <b>{night.wind} m/s</b>
            </span>
            <span>
              <CloudIcon /> {t.cloud} <b>{night.cloud}%</b>
            </span>
          </div>
        </div>
      </section>
      <div className="side">
        <Outlook nights={nights} index={index} choose={choose} stale={weather.source === 'stale'} />
        <Plantings list={list} />
      </div>
      {alert && (
        <>
          {alert.areaOnly ? (
            <p className="panel area-note">{t.areaNote}</p>
          ) : (
            <Tasks alert={alert} />
          )}
          <Link className="text-link" to={'/alerts/' + alert.id}>
            {t.details}
            <ArrowRightIcon />
          </Link>
        </>
      )}
    </div>
  )
}

export default function Dashboard({ section }) {
  const { t, farm, location, username, weather } = useFarm()
  const list = farm.plantings.map(cropStatus).sort((a, b) => Number(b.sensitive) - Number(a.sensitive))
  const weatherPage = ['home', 'forecast'].includes(section)
  return (
    <main className="wrap dashboard">
      <title>{t[section] + ' | FrostGuard'}</title>
      <div className="dash-head">
        <div>
          <h1>{section === 'home' ? t.hello + ', ' + username.split(' ')[0] : t[section]}</h1>
          <p>
            <MapPinIcon /> {location}
          </p>
        </div>
        <span>
          {[
            farm.demo && t.demoFarm,
            weatherPage &&
              weather.source !== 'loading' &&
              t[['live', 'stale'].includes(weather.source) ? 'area' : 'weather'],
          ]
            .filter(Boolean)
            .join(' · ')}
        </span>
      </div>
      {weatherPage && <Source />}
      {section === 'home' && (weather.nights ? <FarmHome list={list} /> : <Plantings list={list} />)}
      {section === 'forecast' && weather.nights && <Forecast />}
      {section === 'crops' && <MyCrops list={list} />}
      {section === 'alerts' && <Alerts />}
      {section === 'profile' && <Profile />}
    </main>
  )
}
