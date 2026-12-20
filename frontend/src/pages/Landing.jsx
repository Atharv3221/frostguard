import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRightIcon,
  ArrowDownIcon,
  FarmIcon,
  MapPinIcon,
  PlantIcon,
  BellRingingIcon,
  PlusIcon,
  SnowflakeIcon,
  TranslateIcon,
  MoonStarsIcon,
  WindIcon,
  CloudIcon,
  DropIcon,
  CheckCircleIcon,
} from '@phosphor-icons/react'
import { languages, useFarm } from '../context'
import { dateKey, sampleNights, stages } from '../farm'
import { featuredCrops, crops, groups } from '../cropCatalog'
import CropArt from '../components/CropArt'
import Voice from '../components/Voice'
import { RiskLabel } from '../components/Controls'
import { useMotionAccent } from '../components/useMotionAccent'
import FieldPhoto from '../components/FieldPhoto'
import SectionLink from '../components/SectionLink'

function ForecastPreview() {
  const { t, lang } = useFarm()
  const [selected, select] = useState(0)
  const night = sampleNights[selected]
  const reading = useRef(null)
  useMotionAccent(reading, selected, { distance: 4, duration: 0.22, opacity: 0.92 })
  return (
    <section className="wrap section frost-preview" id="forecast-preview">
      <div className="frost-preview-intro">
        <h2>{t.previewHeading}</h2>
        <p>{t.previewLead}</p>
      </div>
      <div className="field-comparison">
        <section className="field-reading" aria-label={t.nights}>
          <h3>
            <MoonStarsIcon weight="duotone" aria-hidden />
            {t.nights}
          </h3>
          <div className="night-picker" role="group" aria-label={t.nights}>
            {sampleNights.map((entry, i) => (
              <button
                key={entry.level}
                type="button"
                aria-pressed={selected === i}
                onClick={() => select(i)}
              >
                <span>
                  {!i
                    ? t.tonight
                    : new Date(dateKey(-i) + 'T12:00').toLocaleDateString(lang + '-IN', {
                        weekday: 'short',
                      })}
                </span>
                <b>{entry.min}°C</b>
              </button>
            ))}
          </div>
          <div className="field-metrics">
            <span>
              <WindIcon aria-hidden /> {t.wind} <strong>{night.wind} m/s</strong>
            </span>
            <span>
              <CloudIcon aria-hidden /> {t.cloud} <strong>{night.cloud}%</strong>
            </span>
          </div>
        </section>
        <section className={'field-notes note-' + night.level} aria-live="polite" aria-atomic="true">
          <div ref={reading}>
            <RiskLabel level={night.level}>{t[night.level]}</RiskLabel>
            <h3>{night.level === 'low' ? t.noAlerts : t.tasks}</h3>
            {night.level === 'low' ? (
              <p>
                <CheckCircleIcon aria-hidden />
                {t.clear}
              </p>
            ) : (
              <ul>
                <li>
                  <DropIcon weight="duotone" aria-hidden />
                  {t.water}
                </li>
                <li>
                  <PlantIcon weight="duotone" aria-hidden />
                  {t.cover}
                </li>
              </ul>
            )}
          </div>
        </section>
      </div>
    </section>
  )
}

export default function Landing() {
  const { t, startDemo, lang, changeLanguage } = useFarm()
  const [category, setCategory] = useState('allCrops')
  const [catalogOpen, setCatalogOpen] = useState(false)
  const catalog = category === 'allCrops' ? crops : groups[category]
  const photograph = useRef(null)
  useMotionAccent(photograph, 0, { distance: 9, duration: 0.42 })
  const signup = (
    <Link className="cta" to="/signup">
      {t.signup}
      <ArrowRightIcon weight="bold" />
    </Link>
  )
  return (
    <main className="landing">
      <title>{'FrostGuard | ' + t.frost}</title>
      <section className="meadow">
        <div className="wrap hero">
          <div className="promise">
            <h1>{t.hero}</h1>
            <p>{t.lead}</p>
            <div className="actions">
              {signup}
              <button className="cta outline-btn" onClick={startDemo}>
                <FarmIcon />
                {t.demo}
              </button>
            </div>
            <SectionLink className="text-link preview-jump" section="forecast-preview">
              <ArrowDownIcon aria-hidden />
              {t.seePreview}
            </SectionLink>
            <div className="languages" role="group" aria-label={t.language}>
              <TranslateIcon aria-hidden />
              {Object.entries(languages).map(([key, name]) => (
                <button
                  key={key}
                  lang={key}
                  aria-pressed={key === lang}
                  onClick={() => changeLanguage(key)}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
          <figure className="photograph" ref={photograph}>
            <FieldPhoto
              sizes="(max-width: 720px) 94vw, (max-width: 1310px) 46vw, 560px"
              alt={t.fieldPhoto}
              fetchPriority="high"
            />
            <div className="notice">
              <div className="snow">
                <SnowflakeIcon weight="bold" />
              </div>
              <div>
                <small>{t.sample}</small>
                <strong>{t.frost}</strong>
              </div>
              <span className="notice-reading">2°C</span>
              <Voice />
            </div>
          </figure>
        </div>
      </section>
      <ForecastPreview />
      <section className="wrap section" id="how">
        <h2>{t.how}</h2>
        <div className="process">
          {[
            ['locate', MapPinIcon],
            ['plant', PlantIcon],
            ['protect', BellRingingIcon],
          ].map(([key, Icon], i) => (
            <article key={key}>
              <div className="process-marker">
                <Icon weight="duotone" aria-hidden />
                <span>{i + 1}</span>
              </div>
              <div>
                <h3>{t[key]}</h3>
                <p>{t[key + 'Desc']}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="wrap section crop-catalog" id="crops-supported">
        <h2>{t.supportedCrops}</h2>
        {!catalogOpen && (
          <div className="catalog-grid">
            {featuredCrops.map((type) => (
              <article key={type}>
                <CropArt type={type} />
                <div>
                  <h3>{t[type]}</h3>
                  <p>
                    {stages[type] ? t.window + ' · ' + stages[type].join('–') + ' ' + t.weeks : t.area}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
        <details className="mt-5" onToggle={(event) => setCatalogOpen(event.currentTarget.open)}>
          <summary>
            {t.showAllCrops}
            <PlusIcon />
          </summary>
          <div className="catalog-filters" role="group" aria-label={t.supportedCrops}>
            {['allCrops', ...Object.keys(groups)].map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={category === key}
                onClick={() => setCategory(key)}
              >
                {t[key]}
              </button>
            ))}
          </div>
          {catalogOpen && (
            <div className="catalog-grid">
              {catalog.map((type) => (
                <article key={type}>
                  <CropArt type={type} />
                  <div>
                    <h3>{t[type]}</h3>
                    <p>
                      {stages[type] ? t.window + ' · ' + stages[type].join('–') + ' ' + t.weeks : t.area}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
          <p>{t.customCropNote}</p>
        </details>
      </section>
      <section className="wrap section questions" id="faq">
        <div>
          <h2>{t.questions}</h2>
          {signup}
        </div>
        <div>
          {[1, 2, 3].map((i) => (
            <details key={i}>
              <summary>
                {t['q' + i]}
                <PlusIcon />
              </summary>
              <p>{t['a' + i]}</p>
            </details>
          ))}
          <details>
            <summary>
              {t.voice}
              <PlusIcon />
            </summary>
            <p>{t.warning}</p>
            <p>
              {t.water}. {t.cover}.
            </p>
            <Voice />
          </details>
        </div>
      </section>
    </main>
  )
}
