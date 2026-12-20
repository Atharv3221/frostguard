import { Link } from 'react-router-dom'
import { ArrowRightIcon, GithubLogoIcon } from '@phosphor-icons/react'
import { useFarm } from '../context'
import { sourceUrl } from '../components/Footer'
import architecture from '../assets/aws-architecture.png'

export default function About() {
  const { t } = useFarm()
  return (
    <main className="wrap about">
      <h1>{t.aboutTitle}</h1>
      <div className="about-grid">
        <section className="panel">
          <h2>{t.aboutProblemTitle}</h2>
          <p>{t.aboutProblem}</p>
          <h2>{t.aboutWhatTitle}</h2>
          <p>{t.aboutWhat}</p>
          <p className="about-links">
            <Link className="text-link" to="/#how">
              {t.how}
              <ArrowRightIcon aria-hidden />
            </Link>
            <Link className="text-link" to="/#faq">
              {t.questions}
              <ArrowRightIcon aria-hidden />
            </Link>
          </p>
        </section>
        <section className="panel">
          <h2>{t.aboutBuiltTitle}</h2>
          <p>{t.aboutBuilt}</p>
          <img
            className="about-diagram"
            src={architecture}
            width="3328"
            height="1066"
            loading="lazy"
            alt={t.aboutDiagramAlt}
          />
        </section>
        <section className="panel">
          <h2>{t.aboutLimitsTitle}</h2>
          <ul>
            <li>{t.aboutLimitAir}</li>
            <li>{t.aboutLimitStages}</li>
            <li>{t.aboutLimitGuidance}</li>
          </ul>
        </section>
        <section className="panel">
          <h2>{t.aboutSourceTitle}</h2>
          <p>{t.aboutSource}</p>
          <a className="text-link justify-start" href={sourceUrl} target="_blank" rel="noreferrer">
            <GithubLogoIcon aria-hidden />
            github.com/Atharv3221/frostguard
          </a>
        </section>
      </div>
    </main>
  )
}
