import { useEffect, useState, useRef } from 'react'
import { DownloadSimpleIcon } from '@phosphor-icons/react'
import { useFarm } from '../context'
export default function Install() {
  const { t } = useFarm()
  const [detail, setDetail] = useState(false)
  const [installed, setInstalled] = useState(() => matchMedia('(display-mode: standalone)').matches)
  const prompt = useRef(null)
  useEffect(() => {
    function capture(e) {
      e.preventDefault()
      prompt.current = e
    }
    function done() {
      setInstalled(true)
    }
    window.addEventListener('beforeinstallprompt', capture)
    window.addEventListener('appinstalled', done)
    return () => {
      window.removeEventListener('beforeinstallprompt', capture)
      window.removeEventListener('appinstalled', done)
    }
  }, [])
  if (installed || import.meta.env.DEV) return null
  async function install() {
    if (!prompt.current) return setDetail((value) => !value)
    const event = prompt.current
    prompt.current = null
    try {
      await event.prompt()
    } catch {
      setDetail(true)
    }
  }
  return (
    <footer className="wrap py-5 pb-24">
      <button className="text-link" onClick={install}>
        <DownloadSimpleIcon size={20} aria-hidden />
        {t.install}
      </button>
      {detail && <p role="status">{t.installHelp}</p>}
    </footer>
  )
}
