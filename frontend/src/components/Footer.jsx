import { Link, useLocation } from 'react-router-dom'
import { useFarm } from '../context'
import { showsWeatherCredit } from '../pages/Forecast'

export const sourceUrl = 'https://github.com/Atharv3221/frostguard'

export default function Footer({ inside }) {
  const { t, weather } = useFarm()
  const { pathname } = useLocation()
  const creditOnScreen = ['/home', '/forecast'].includes(pathname) && showsWeatherCredit(weather)
  return (
    <footer className={'site-footer' + (inside ? ' inside' : '')}>
      <div className="wrap">
        <p>
          {!creditOnScreen && (
            <>
              <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
                {t.weatherCredit}
              </a>{' '}
              ·{' '}
            </>
          )}
          {t.guidanceOnly}
        </p>
        <p>
          <Link to="/about">{t.about}</Link> ·{' '}
          <a href={sourceUrl} target="_blank" rel="noreferrer">
            GitHub
          </a>{' '}
          · <span>{t.builtOnAws}</span>
        </p>
      </div>
    </footer>
  )
}
