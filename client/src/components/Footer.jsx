import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/api'
import { useAppContext } from '../context/useAppContext'
import Logo from './Logo'
import ThemeToggle from './ThemeToggle'

const YEAR = new Date().getFullYear() // computed once, not on every render
const stack = ['React 19', 'Tailwind CSS', 'Express', 'MongoDB', 'Google Gemini', 'Sandpack']

// Live status dot: asks the server /api/health once when the footer appears
function ApiStatus() {
  const [status, setStatus] = useState('checking') // 'checking' | 'online' | 'offline'

  useEffect(() => {
    api
      .get('/api/health')
      .then(() => setStatus('online'))
      .catch(() => setStatus('offline'))
  }, [])

  const look = {
    checking: { dot: 'bg-zinc-400 animate-pulse', text: 'Checking API…' },
    online: { dot: 'bg-emerald-500', text: 'API online' },
    offline: { dot: 'bg-red-500', text: 'API offline' },
  }[status]

  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs text-zinc-600">
      <span className="relative flex size-2">
        {status === 'online' && (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-50" />
        )}
        <span className={`relative inline-flex size-2 rounded-full ${look.dot}`} />
      </span>
      {look.text}
    </span>
  )
}

const Footer = () => {
  const { user } = useAppContext()

  const productLinks = user
    ? [
        { to: '/', label: 'Home' },
        { to: '/dashboard', label: 'Dashboard' },
      ]
    : [
        { to: '/', label: 'Home' },
        { to: '/register', label: 'Create account' },
        { to: '/login', label: 'Log in' },
      ]

  return (
    <footer className="overflow-hidden border-t border-zinc-200/70 bg-white">
      <div className="mx-auto max-w-6xl px-6 pt-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.4fr]">
          {/* Brand */}
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-zinc-500">
              Turn one sentence into a real React website. Refine it by chatting, then publish it or take
              the code with you.
            </p>
            <div className="mt-5">
              <ApiStatus />
            </div>
          </div>

          {/* Links */}
          <div>
            <p className="eyebrow">Product</p>
            <ul className="mt-4 space-y-2.5">
              {productLinks.map((link) => (
                <li key={link.to}>
                  <Link className="text-sm text-zinc-600 transition hover:text-zinc-950" to={link.to}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Tech stack */}
          <div>
            <p className="eyebrow">Built with</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {stack.map((tech) => (
                <li
                  className="rounded-md border border-zinc-200 px-2.5 py-1 font-mono text-[11px] text-zinc-600"
                  key={tech}
                >
                  {tech}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom row */}
        <div className="mt-14 flex flex-col-reverse items-center justify-between gap-4 border-t border-zinc-200/70 py-6 sm:flex-row">
          <p className="text-xs text-zinc-500">© {YEAR} BuildFlow. All rights reserved.</p>
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            Theme <ThemeToggle />
          </div>
        </div>
      </div>

      {/* Giant faded wordmark, cut off at the bottom: purely decorative */}
      <p
        aria-hidden="true"
        className="-mb-[0.32em] text-center font-serif text-[22vw] leading-none text-zinc-100 italic select-none lg:text-[15rem]"
      >
        BuildFlow
      </p>
    </footer>
  )
}

export default Footer
