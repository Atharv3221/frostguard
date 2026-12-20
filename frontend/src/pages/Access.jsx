import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeftIcon,
  CrosshairIcon,
  MagnifyingGlassIcon,
  FarmIcon,
  MapPinIcon,
  TrashIcon,
  CheckCircleIcon,
  PlusIcon,
  ArrowRightIcon,
} from '@phosphor-icons/react'
import { useFarm } from '../context'
import { dateKey, findPlaces, cropName, placeName } from '../farm'
import { matchCrop } from '../cropCatalog'
import { Button, Field } from '../components/Controls'
import CropPicker from '../components/CropPicker'
import FieldPhoto from '../components/FieldPhoto'

function Shell({ title, step, back, children }) {
  const { t } = useFarm()
  const heading = useRef(null)
  useEffect(() => {
    heading.current.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [step])
  return (
    <main className="wrap access">
      <title>{title + ' | FrostGuard'}</title>
      <aside>
        <FieldPhoto sizes="(max-width: 720px) 94vw, 440px" />
      </aside>
      <section>
        {step && (
          <div className="steps">
            <button onClick={back}>
              <ArrowLeftIcon />
              {t.back}
            </button>
            <progress max="3" value={step} />
            <span>{step} / 3</span>
          </div>
        )}
        <h1 tabIndex={-1} ref={heading}>
          {title}
        </h1>
        {children}
      </section>
    </main>
  )
}

export function LocationStep({ place, choose, next }) {
  const { t, lang } = useFarm()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [pending, setPending] = useState('')
  const [error, setError] = useState('')
  const request = useRef(null)
  useEffect(() => () => request.current?.abort(), [])
  function begin(kind) {
    request.current?.abort()
    request.current = new AbortController()
    setPending(kind)
    setResults([])
    setError('')
    choose(null)
    return request.current.signal
  }
  async function search(e) {
    e.preventDefault()
    const signal = begin('search')
    const timeout = AbortSignal.timeout(10000)
    try {
      const list = await findPlaces(query.trim(), lang, AbortSignal.any([signal, timeout]))
      if (signal.aborted) return
      setResults(list)
      if (!list.length) setError('placeErr')
    } catch {
      if (!signal.aborted) setError('placeErr')
    } finally {
      if (!signal.aborted) setPending('')
    }
  }
  function gps() {
    const signal = begin('gps')
    function fail() {
      if (signal.aborted) return
      setPending('')
      setError('gpsErr')
    }
    if (!navigator.geolocation) return fail()
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        if (signal.aborted) {
          return
        }
        const { latitude: lat, longitude: lon } = coords
        const name = await placeName(lat, lon, lang, signal)
        if (signal.aborted) {
          return
        }
        choose({ lat, lon, name })
        setPending('')
      },
      fail,
      { timeout: 10000 },
    )
  }
  return (
    <>
      <p>{t.locateDesc}</p>
      <small>{t.areaNote}</small>
      <form onSubmit={search}>
        <Field
          label={t.village}
          value={query}
          placeholder={t.kheri}
          onChange={(e) => {
            begin('')
            setQuery(e.target.value)
          }}
        />
        <div className="actions">
          <Button type="submit" icon={MagnifyingGlassIcon} busy={pending === 'search'}>
            {t.search}
          </Button>
          <Button icon={CrosshairIcon} variant="secondary" busy={pending === 'gps'} onClick={gps}>
            {t.gps}
          </Button>
        </div>
      </form>
      {error && (
        <p className="error" role="alert">
          {t[error]}
        </p>
      )}
      <div className="places">
        {results.map((p) => (
          <button
            key={p.lat + ',' + p.lon}
            aria-pressed={place === p}
            onClick={() => {
              choose(p)
              setError('')
            }}
          >
            {place === p ? <CheckCircleIcon weight="fill" /> : <MapPinIcon />}
            {p.name}
          </button>
        ))}
        {place && !results.includes(place) && (
          <strong>
            <MapPinIcon />
            {place.name}
          </strong>
        )}
      </div>
      <Button onClick={() => (place ? next() : setError('selectPlace'))} disabled={!!pending}>
        {t.confirm}
      </Button>
    </>
  )
}

export function CropStep({ plantings, change, next }) {
  const { t, lang, notify } = useFarm()
  const [type, setType] = useState('')
  const [date, setDate] = useState('')
  const [error, setError] = useState('')
  const [removing, setRemoving] = useState(null)
  const confirm = useRef(null)
  const sowingInput = useRef(null)
  const [pickerId, setPickerId] = useState(0)
  function add(showFeedback = true) {
    const name = type.trim().replace(/\s+/g, ' ').normalize('NFC')
    const crop = matchCrop(name, t) || name
    if (!crop) {
      setError('cropErr')
      return false
    }
    if (!date || date > dateKey() || date < '1900-01-01') {
      setError('dateErr')
      return false
    }
    if (
      plantings.some((p) => p.type.toLocaleLowerCase() === crop.toLocaleLowerCase() && p.sowing === date)
    ) {
      setError('duplicate')
      return false
    }
    change([...plantings, { type: crop, sowing: date }])
    setType('')
    setDate('')
    setError('')
    setPickerId((value) => value + 1)
    // in the crop editor, the toast waits until the server has saved the planting
    if (showFeedback && next) {
      notify('added')
    }
    return true
  }
  return (
    <>
      <p>{t.plantDesc}</p>
      <CropPicker
        key={pickerId}
        value={type}
        onPick={() => sowingInput.current?.focus()}
        onChange={(value) => {
          setType(value)
          setError('')
        }}
      />
      {error === 'cropErr' && (
        <p className="error" role="alert">
          {t.cropErr}
        </p>
      )}
      <Field
        label={t.sown}
        ref={sowingInput}
        type="date"
        value={date}
        min="1900-01-01"
        max={dateKey()}
        error={error !== 'cropErr' ? t[error] : undefined}
        onChange={(e) => {
          setDate(e.target.value)
          setError('')
        }}
      />
      <Button variant="secondary" icon={PlusIcon} onClick={() => add()}>
        {t.add}
      </Button>
      {next && (
        <>
          {plantings.map((p, index) => (
            <div key={p.type + p.sowing} className="line">
              <span>
                {cropName(p.type, t)} · {new Date(p.sowing + 'T12:00').toLocaleDateString(lang + '-IN')}
              </span>
              <button
                aria-label={t.remove + ' ' + cropName(p.type, t)}
                onClick={() => {
                  setRemoving(index)
                  confirm.current.showModal()
                }}
              >
                <TrashIcon />
              </button>
            </div>
          ))}
          <dialog ref={confirm} aria-label={t.remove}>
            <h3>
              {t.remove} {plantings[removing] && cropName(plantings[removing].type, t)}?
            </h3>
            <p>{plantings[removing]?.sowing}</p>
            <div className="actions">
              <Button variant="secondary" onClick={() => confirm.current.close()}>
                {t.cancel}
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  change(plantings.filter((_, i) => i !== removing))
                  confirm.current.close()
                }}
              >
                {t.remove}
              </Button>
            </div>
          </dialog>
          <Button
            onClick={() => {
              notify(null)
              if ((date || type) && !add(false)) return
              if (!date && !plantings.length) return setError('chooseCrop')
              next()
            }}
          >
            {t.next}
          </Button>
        </>
      )}
    </>
  )
}

// Server validation errors, by field, as message keys.
const fieldErrors = { name: ['username', 'nameErr'], email: ['email', 'emailErr'], password: ['password', 'pwErr'] }

function Account({ data }) {
  const { t, login, signup, startDemo } = useFarm()
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState('')
  async function submit(e) {
    e.preventDefault()
    if (busy) {
      return
    }
    const fields = e.currentTarget.elements
    const email = fields.email.value.trim().toLowerCase()
    const password = fields.password.value
    const issues = {}
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) issues.email = 'emailErr'
    if (data) {
      if (!fields.username.value.trim()) issues.username = 'nameErr'
      if (password.length < 8) {
        issues.password = 'pwErr'
      }
    } else if (!password) {
      issues.password = 'pwRequired'
    }
    setErrors(issues)
    const first = Object.keys(issues)[0]
    if (first) return fields[first].focus()
    setBusy('submit')
    const error = data
      ? await signup({ ...data, name: fields.username.value.trim(), email, password })
      : await login(email, password)
    setBusy('')
    if (!error) {
      return
    }
    const found = {}
    if (error.status === 409) {
      found.email = 'exists'
    } else if (error.status === 401) {
      found.password = 'missing'
    } else if (error.status === 400) {
      for (const field of Object.keys(error.errors)) {
        const [name, key] = fieldErrors[field] || []
        if (name) {
          found[name] = key
        }
      }
    }
    if (!Object.keys(found).length) {
      found.form = 'serverErr'
    }
    setErrors(found)
    if (!found.form) {
      fields[Object.keys(found)[0]].focus()
    }
  }
  async function demo() {
    setBusy('demo')
    await startDemo()
    setBusy('')
  }
  return (
    <>
      <p className="practice">{data ? t.disclaimer : t.resume}</p>
      <form
        noValidate
        onSubmit={submit}
        onChange={(e) => setErrors({ ...errors, [e.target.name]: null, form: null })}
      >
        {data && (
          <Field
            label={t.name}
            name="username"
            autoComplete="off"
            maxLength={100}
            error={t[errors.username]}
          />
        )}
        <Field
          type="email"
          label={t.email}
          autoComplete="email"
          name="email"
          maxLength={150}
          error={t[errors.email]}
        />
        <Field
          type="password"
          label={t.password}
          name="password"
          autoComplete={data ? 'new-password' : 'current-password'}
          maxLength={72}
          hint={data ? t.pwErr : undefined}
          error={t[errors.password]}
        />
        {errors.form && (
          <p className="error" role="alert">
            {t[errors.form]}
          </p>
        )}
        <Button type="submit" busy={busy === 'submit'} disabled={!!busy}>
          {data ? t.signup : t.login}
          <ArrowRightIcon />
        </Button>
      </form>
      {!data && (
        <>
          <div className="or">{t.or}</div>
          <Button
            variant="secondary"
            icon={FarmIcon}
            busy={busy === 'demo'}
            disabled={!!busy}
            onClick={demo}
          >
            {t.demo}
          </Button>
        </>
      )}
      <Link className="text-link" to={data ? '/login' : '/signup'}>
        {data ? t.login : t.signup}
      </Link>
    </>
  )
}

export function Login() {
  const { t } = useFarm()
  return (
    <Shell title={t.welcome}>
      <Account />
    </Shell>
  )
}

export function Signup() {
  const navigate = useNavigate()
  const { t, notify } = useFarm()
  const [step, setStep] = useState(1)
  const [place, setPlace] = useState(null)
  const [plantings, setPlantings] = useState([])
  return (
    <Shell
      title={[null, t.locate, t.plant, t.account][step]}
      step={step}
      back={() => {
        notify(null)
        step === 1 ? navigate('/') : setStep(step - 1)
      }}
    >
      {step === 1 && <LocationStep place={place} choose={setPlace} next={() => setStep(2)} />}
      {step === 2 && <CropStep plantings={plantings} change={setPlantings} next={() => setStep(3)} />}
      {step === 3 && <Account data={{ place, plantings }} />}
    </Shell>
  )
}
