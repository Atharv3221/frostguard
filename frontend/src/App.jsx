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
  ListIcon,
  XIcon,
  SignOutIcon,
  CheckIcon,
  InfoIcon,
} from '@phosphor-icons/react'
import { FarmProvider, languages, useFarm } from './context'
import Landing from './pages/Landing'
import { Signup, Login } from './pages/Access'
import Dashboard from './pages/Dashboard'
import DesignSystem from './pages/DesignSystem'
import About from './pages/About'
import Install from './components/Install'
import Footer from './components/Footer'
import SectionLink from './components/SectionLink'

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

function PickerMenu({ label, value, options, onChange, trigger, className = '', title }) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const handleOutside = (e) => {
      if (!wrapRef.current?.contains(e.target)) setOpen(false)
    }
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('pointerdown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  function onMenuKeyDown(e) {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
    const items = [...(menuRef.current?.querySelectorAll('[role="option"]') || [])]
    if (!items.length) return
    e.preventDefault()
    const current = items.indexOf(document.activeElement)
    const next =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? items.length - 1
          : e.key === 'ArrowDown'
            ? (current + 1) % items.length
            : (current - 1 + items.length) % items.length
    items[next]?.focus()
  }

  return (
    <div className="picker-wrap" ref={wrapRef}>
      <button
        ref={triggerRef}
        type="button"
        className={`picker ${className}`.trim()}
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={title}
        onClick={() => setOpen((v) => !v)}
      >
        {trigger}
      </button>
      {open && (
        <div
          ref={menuRef}
          className="picker-menu"
          role="listbox"
          aria-label={label}
          onKeyDown={onMenuKeyDown}
        >
          {options.map(({ value: key, label: text, icon: OptionIcon }) => {
            const selected = key === value
            return (
              <button
                key={key}
                type="button"
                role="option"
                data-value={key}
                aria-selected={selected}
                onClick={() => {
                  onChange(key)
                  setOpen(false)
                  triggerRef.current?.focus()
                }}
              >
                {OptionIcon && <OptionIcon aria-hidden />}
                <span>{text}</span>
                {selected && <CheckIcon className="picker-check" weight="bold" aria-hidden />}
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
        options={Object.entries(languages).map(([key, label]) => ({ value: key, label }))}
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
        title={t.theme}
        value={theme}
        onChange={choose}
        options={['system', 'light', 'dark'].map((key) => ({
          value: key,
          label: t[key],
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
    <SectionLink
      key={k}
      onClick={() => setOpen(false)}
      section={k === 'supportedCrops' ? 'crops-supported' : k}
    >
      {t[k]}
    </SectionLink>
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
          pathname === '/' && (
            <nav className="site-nav">
              {links}
              <Link to="/about">{t.about}</Link>
            </nav>
          )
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
                <Link to="/about">
                  <InfoIcon />
                  {t.about}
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
                <Link to="/about">{t.about}</Link>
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
  const { pathname, hash } = useLocation()
  const { farm, t, status } = useFarm()
  const section = pathname.split('/')[1]
  const inside = tabs.some(([k]) => k === section)
  useEffect(() => {
    const target = hash && document.getElementById(hash.slice(1))
    if (target) {
      target.scrollIntoView()
    } else {
      window.scrollTo(0, 0)
    }
  }, [pathname, hash])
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
      <SectionLink className="skip-link" section="main-content">
        {t.skipContent}
      </SectionLink>
      <Header inside={inside} />
      <div id="main-content" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/login" element={<Login />} />
          <Route path="/about" element={<About />} />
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
      <Footer inside={inside} />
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
