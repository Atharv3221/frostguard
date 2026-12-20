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

function Preferences() {
  const { t, lang, changeLanguage } = useFarm()
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || 'system')
  const Icon = { system: MonitorIcon, light: SunIcon, dark: MoonIcon }[theme]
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
      <label className="picker">
        <GlobeIcon />
        <span>{languages[lang]}</span>
        <CaretDownIcon />
        <select aria-label={t.language} value={lang} onChange={(e) => changeLanguage(e.target.value)}>
          {Object.entries(languages).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="picker theme" title={t.theme}>
        <Icon />
        <select aria-label={t.theme} value={theme} onChange={(e) => choose(e.target.value)}>
          {['system', 'light', 'dark'].map((key) => (
            <option key={key} value={key}>
              {t[key]}
            </option>
          ))}
        </select>
      </label>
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
      <a className="skip-link" href="#main-content">
        {t.skipContent}
      </a>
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
