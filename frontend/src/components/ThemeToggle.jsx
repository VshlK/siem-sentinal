import { useState, useEffect } from 'react'

export default function ThemeToggle() {
  const [hacker, setHacker] = useState(false)

  useEffect(() => {
    try {
      const stored = localStorage.getItem('theme')
      const preferHacker = stored === 'hacker'
      setHacker(preferHacker)
      if (preferHacker) document.documentElement.classList.add('hacker-theme')
    } catch (e) {
      // localStorage may be unavailable in some contexts
    }
  }, [])

  const toggle = () => {
    const next = !hacker
    setHacker(next)
    try {
      localStorage.setItem('theme', next ? 'hacker' : 'default')
    } catch (e) {}
    if (next) document.documentElement.classList.add('hacker-theme')
    else document.documentElement.classList.remove('hacker-theme')
  }

  return (
    <button onClick={toggle} className={`btn sm`} title="Toggle hacker theme">
      {hacker ? 'Hacker' : 'Default'}
    </button>
  )
}
