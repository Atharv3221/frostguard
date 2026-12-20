import { Link } from 'react-router-dom'

export default function SectionLink({ section, onClick, ...props }) {
  function jump(event) {
    onClick?.(event)
    const target = document.getElementById(section)
    if (!target) {
      return
    }
    event.preventDefault()
    target.scrollIntoView()
    target.focus({ preventScroll: true })
  }
  return <Link {...props} to={{ hash: section }} onClick={jump} />
}
