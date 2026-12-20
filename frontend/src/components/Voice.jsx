import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { SpeakerHighIcon, StopCircleIcon, XIcon } from '@phosphor-icons/react'
import { useFarm, languages, words } from '../context'
import { api } from '../api'

export default function Voice({ tasks = true, message, auto = false, notificationId }) {
  const { lang, t } = useFarm()
  const speech = window.speechSynthesis
  const [playing, setPlaying] = useState(false)
  const [fallback, setFallback] = useState(null)
  const current = useRef(null)
  const clip = useRef(null)

  function stop() {
    if (clip.current) {
      clip.current.pause()
      clip.current = null
      setPlaying(false)
    }
    if (current.current) {
      current.current = null
      speech.cancel()
      setPlaying(false)
    }
  }
  const autoplay = useEffectEvent(() => listen())
  useEffect(() => {
    setFallback(null)
    speech?.getVoices()
    // Wait until the component is settled before requesting playback.
    const timer = auto ? setTimeout(autoplay, 0) : null
    return () => {
      clearTimeout(timer)
      stop()
    }
  }, [lang, auto, speech])

  function listen() {
    if (clip.current || current.current) {
      stop()
    } else if (notificationId != null) {
      playClip(() => api.notificationAudio(notificationId))
    } else {
      playClip(() => api.speak(spokenText(lang), lang))
    }
  }

  function spokenText(code) {
    const copy = words[code]
    return [message ? message(copy, code) : copy.warning, ...(tasks ? [copy.water, copy.cover] : [])].join(
      '. ',
    )
  }

  async function playClip(loadUrl) {
    const audio = new Audio()
    const finish = () => {
      if (clip.current === audio) {
        clip.current = null
        setPlaying(false)
      }
    }
    const fallBackToSpeech = () => {
      if (clip.current === audio) {
        finish()
        speak(lang)
      }
    }
    audio.onended = finish
    audio.onerror = fallBackToSpeech
    clip.current = audio
    setPlaying(true)
    setFallback(null)
    try {
      const { url } = await loadUrl()
      if (clip.current !== audio) {
        return
      }
      audio.src = url
      await audio.play()
    } catch {
      fallBackToSpeech()
    }
  }

  function speak(code) {
    if (current.current) return stop()
    if (!speech || !window.SpeechSynthesisUtterance) return setFallback([])
    const voices = speech.getVoices()
    const find = (locale) => voices.find((v) => v.lang.split(/[-_]/)[0] === locale)
    const fail = () => {
      current.current = null
      setPlaying(false)
      setFallback(['hi', 'en'].filter((other) => other !== code && find(other)))
    }
    if (voices.length && !find(code)) return fail()
    const msg = new SpeechSynthesisUtterance(spokenText(code))
    msg.lang = code + '-IN'
    if (find(code)) msg.voice = find(code)
    msg.rate = 0.92
    msg.onend = () => {
      if (current.current === msg) {
        current.current = null
        setPlaying(false)
      }
    }
    msg.onerror = () => {
      if (current.current === msg) fail()
    }
    current.current = msg
    setPlaying(true)
    setFallback(null)
    try {
      speech.speak(msg)
    } catch {
      fail()
    }
  }

  return (
    <div className="voice">
      <button className="audio" onClick={listen}>
        {playing ? <StopCircleIcon weight="fill" /> : <SpeakerHighIcon weight="fill" />}
        {playing ? t.stop : t.listen}
      </button>
      {fallback && (
        <div className="alternatives" role="status">
          <button className="dismiss" aria-label={t.close} onClick={() => setFallback(null)}>
            <XIcon size={18} />
          </button>
          {fallback.length ? t.voiceFallback : t.speechError}
          {fallback.map((l) => (
            <button key={l} onClick={() => speak(l)}>
              {languages[l]}
            </button>
          ))}
          <p>
            {message ? message(t, lang) : t.warning} {tasks && [t.water, t.cover].join('. ')}
          </p>
        </div>
      )}
    </div>
  )
}
