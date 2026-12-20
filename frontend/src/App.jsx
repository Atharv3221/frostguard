import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import {
  SnowflakeIcon,
  GlobeIcon,
  CaretDownIcon,
  HouseIcon,
  CloudSunIcon,
  PlantIcon,
  BellIcon,
  UserCircleIcon,
  MoonIcon,
  SunIcon,
  MonitorIcon,
  CheckIcon,
  ListIcon,
  XIcon,
  SignOutIcon,
} from '@phosphor-icons/react'
import { FarmProvider, languages, useFarm } from './context'
import Landing from './pages/Landing'
import { Signup, Login } from './pages/Access'
import Dashboard from './pages/Dashboard'
import DesignSystem from './pages/DesignSystem'
import Install from './components/Install'

const tabs = [
  ['home', HouseIcon],
  ['forecast', CloudSunIcon],
  ['crops', PlantIcon],
  ['alerts', BellIcon],
  ['profile', UserCircleIcon],
]

export function Brand() {
  return (
    <Link to="/" className="brand">
      <SnowflakeIcon weight="bold" aria-hidden />
      FrostGuard
    </Link>
  )
}

function PickerMenu({ label, value, options, onChange, className = '', trigger }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const buttonRef = useRef(null)
  const listRef = useRef(null)

  useEffect(() => {
    if (!open) return
    function onPointerDown(e) {
      if (!rootRef.current?.contains(e.target)) setOpen(false)
    }
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault()
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const selected = listRef.current?.querySelector('[aria-selected="true"]')
    const first = listRef.current?.querySelector('[role="option"]')
    ;(selected || first)?.focus()
  }, [open])

  function onListKeyDown(e) {
    const items = Array.from(listRef.current?.querySelectorAll('[role="option"]') || [])
    const index = items.indexOf(document.activeElement)
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      items[(index + 1) % items.length]?.focus()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      items[(index - 1 + items.length) % items.length]?.focus()
    } else if (e.key === 'Home') {
      e.preventDefault()
      items[0]?.focus()
    } else if (e.key === 'End') {
      e.preventDefault()
      items[items.length - 1]?.focus()
    }
  }

  return (
    <div className="picker-wrap" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className={'picker ' + className}
        aria-label={label}
        title={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {trigger}
      </button>
      {open && (
        <div
          ref={listRef}
          className="picker-menu"
          role="listbox"
          aria-label={label}
          onKeyDown={onListKeyDown}
        >
          {options.map(({ key, text, icon: OptionIcon }) => {
            const active = key === value
            return (
              <button
                key={key}
                type="button"
                role="option"
                data-value={key}
                aria-selected={active}
                className={active ? 'is-selected' : undefined}
                onClick={() => {
                  onChange(key)
                  setOpen(false)
                  buttonRef.current?.focus()
                }}
              >
                {OptionIcon && <OptionIcon weight={active ? 'fill' : 'regular'} aria-hidden />}
                <span>{text}</span>
                {active && <CheckIcon className="picker-check" weight="bold" aria-hidden />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function Preferences() {
  const { t, lang, changeLanguage } = useFarm()
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || 'system')
  const themeIcons = { system: MonitorIcon, light: SunIcon, dark: MoonIcon }
  const Icon = themeIcons[theme]
  function choose(value) {
    if (value === 'system') delete document.documentElement.dataset.theme
    else document.documentElement.dataset.theme = value
    setTheme(value)
    try {
      localStorage.setItem('frostguard.theme', value)
    } catch {
      /* session only */
    }
  }
  return (
    <>
      <PickerMenu
        label={t.language}
        value={lang}
        onChange={changeLanguage}
        options={Object.entries(languages).map(([key, text]) => ({ key, text }))}
        trigger={
          <>
            <GlobeIcon aria-hidden />
            <span>{languages[lang]}</span>
            <CaretDownIcon aria-hidden />
          </>
        }
      />
      <PickerMenu
        className="theme"
        label={t.theme}
        value={theme}
        onChange={choose}
        options={['system', 'light', 'dark'].map((key) => ({
          key,
          text: t[key],
          icon: themeIcons[key],
        }))}
        trigger={<Icon aria-hidden />}
      />
    </>
  )
}

function Header({ inside }) {
  const { t, username, logout, farm, unread } = useFarm()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const header = useRef(null)
  useEffect(() => {
    function outside(e) {
      if (!header.current?.contains(e.target) || e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', outside)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', outside)
    }
  }, [])
  useEffect(() => setOpen(false), [pathname])
  const links = ['how', 'supportedCrops', 'faq'].map((k) => (
    <a
      key={k}
      onClick={() => setOpen(false)}
      href={k === 'supportedCrops' ? '#crops-supported' : '#' + k}
    >
      {t[k]}
    </a>
  ))
  return (
    <header className="topbar" ref={header}>
      <div className="wrap topinner">
        <Brand />
        {inside ? (
          <nav className="tabs">
            {tabs.map(([key, Icon]) => (
              <NavLink key={key} to={'/' + key}>
                {({ isActive }) => (
                  <>
                    <Icon aria-hidden weight={isActive ? 'fill' : 'regular'} />
                    {t[key]}
                    {key === 'alerts' && unread > 0 && (
                      <span className="badge" title={t.unread}>
                        {unread > 99 ? '99+' : unread}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        ) : (
          pathname === '/' && <nav className="site-nav">{links}</nav>
        )}
        <div className="tools">
          <Preferences />
          {inside ? (
            <button
              className="avatar"
              aria-label={t.profile}
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {username.slice(0, 1).toUpperCase()}
            </button>
          ) : (
            <>
              <Link
                className={'login-link ' + (pathname === '/' ? 'entry' : '')}
                to={farm ? '/home' : pathname === '/login' ? '/signup' : '/login'}
              >
                {farm ? t.home : pathname === '/login' ? t.signup : t.login}
              </Link>
              <button
                className="hamburger"
                aria-label={t.menu}
                aria-expanded={open}
                onClick={() => setOpen(!open)}
              >
                {open ? <XIcon /> : <ListIcon />}
              </button>
            </>
          )}
        </div>
        {open && (
          <nav className="popover" onClick={() => setOpen(false)}>
            {inside ? (
              <>
                <Link to="/profile">
                  <UserCircleIcon />
                  {t.profile}
                </Link>
                <Link to="/crops">
                  <PlantIcon />
                  {t.crops}
                </Link>
                <button onClick={logout}>
                  <SignOutIcon />
                  {t.logout}
                </button>
              </>
            ) : (
              <>
                {pathname === '/' && links}
                {farm && <Link to="/home">{t.home}</Link>}
                <Link to="/login">{t.login}</Link>
                <Link to="/signup">{t.signup}</Link>
              </>
            )}
          </nav>
        )}
      </div>
    </header>
  )
}

function Shell() {
  const { pathname } = useLocation()
  const { farm, t, status } = useFarm()
  const section = pathname.split('/')[1]
  const inside = tabs.some(([k]) => k === section)
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  if (inside && !farm && status === 'loading') {
    return (
      <main className="wrap section">
        <p role="status">{t.signingIn}</p>
      </main>
    )
  }
  if (inside && !farm) return <Navigate to="/login" replace />
  return (
    <>
      <a className="skip-link" href="#main-content">
        {t.skipContent}
      </a>
      <Header inside={inside} />
      <div id="main-content" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/login" element={<Login />} />
          {tabs.map(([k]) => (
            <Route key={k} path={'/' + k} element={<Dashboard key={k} section={k} />} />
          ))}
          <Route path="/alerts/:id" element={<Dashboard key="detail" section="alerts" />} />
          {import.meta.env.DEV && <Route path="/design" element={<DesignSystem />} />}
          <Route
            path="*"
            element={
              <main className="wrap section">
                <h1>{t.notFound}</h1>
                <Link to="/">{t.home}</Link>
              </main>
            }
          />
        </Routes>
      </div>
      <Install />
    </>
  )
}

export default function App() {
  return (
    <FarmProvider>
      <Shell />
    </FarmProvider>
  )
}
