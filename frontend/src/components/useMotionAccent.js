import { useEffect } from 'react'

export function useMotionAccent(ref, trigger, { distance, duration, opacity = 1, enabled = true }) {
  useEffect(() => {
    const target = ref.current
    const preference = window.matchMedia('(prefers-reduced-motion: no-preference)')
    if (!enabled || !target || !preference.matches) return
    let stopped = false
    let context

    import('gsap')
      .then(({ gsap }) => {
        if (stopped || !preference.matches) return
        context = gsap.context(() => {
          gsap.fromTo(
            target,
            { y: distance, opacity },
            { y: 0, opacity: 1, duration, ease: 'power2.out', clearProps: 'transform,opacity' },
          )
        })
      })
      .catch(() => {
        // The interface remains visible if animation cannot load.
      })

    const stopForPreference = () => {
      if (!preference.matches) context?.revert()
    }
    preference.addEventListener('change', stopForPreference)
    return () => {
      stopped = true
      preference.removeEventListener('change', stopForPreference)
      context?.revert()
    }
  }, [ref, trigger, distance, duration, opacity, enabled])
}
