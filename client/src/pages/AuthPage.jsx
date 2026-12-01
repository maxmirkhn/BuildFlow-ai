import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Check } from 'lucide-react'
import api from '../api/api'
import { useAppContext } from '../context/useAppContext'
import Logo from '../components/Logo'
import ThemeToggle from '../components/ThemeToggle'

// Files shown in the right panel, as if the AI just generated them
const demoFiles = ['/App.js', '/components/Hero.js', '/components/Gallery.js', '/components/Contact.js']

const AuthPage = ({ mode }) => {
  const isRegister = mode === 'register'
  const navigate = useNavigate()
  const { setUser } = useAppContext()
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    const formData = new FormData(event.currentTarget)
    const details = Object.fromEntries(formData.entries())

    try {
      const { data } = await api.post(
        isRegister ? '/api/auth/register' : '/api/auth/login',
        details,
      )
      // Tell the whole app who is logged in (navbar, protected pages...)
      setUser(data.user)
      navigate('/dashboard')
    } catch (requestError) {
      setError(
        requestError.response?.data?.error ||
          requestError.message ||
          'Unable to submit your details. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      {/* ---------- Left: the form ---------- */}
      <section className="flex flex-col px-6 py-8 sm:px-12">
        <div className="flex items-center justify-between">
          <Link aria-label="BuildFlow home" to="/">
            <Logo />
          </Link>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Link className="btn btn-sm btn-ghost" to="/">
              <ArrowLeft size={15} /> Home
            </Link>
          </div>
        </div>

        <div className="animate-fade-up mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-950">
            {isRegister ? (
              <>
                Create your <span className="font-serif font-normal italic">account</span>
              </>
            ) : (
              <>
                Welcome <span className="font-serif font-normal italic">back</span>
              </>
            )}
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            {isRegister
              ? 'Start turning your ideas into websites. It’s free.'
              : 'Log in to continue building with BuildFlow.'}
          </p>

          <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
            {isRegister && (
              <label className="block">
                <span className="text-sm font-medium text-zinc-800">Name</span>
                <input
                  autoComplete="name"
                  className="input mt-1.5"
                  name="name"
                  placeholder="Your name"
                  required
                />
              </label>
            )}
            <label className="block">
              <span className="text-sm font-medium text-zinc-800">Email</span>
              <input
                autoComplete="email"
                className="input mt-1.5"
                name="email"
                placeholder="you@example.com"
                required
                type="email"
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-zinc-800">Password</span>
              <input
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                className="input mt-1.5"
                minLength={8}
                name="password"
                placeholder={isRegister ? 'At least 8 characters' : '••••••••'}
                required
                type="password"
              />
            </label>

            {error && (
              <p
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
                role="alert"
              >
                {error}
              </p>
            )}

            <button className="btn btn-primary w-full py-3" disabled={isSubmitting} type="submit">
              {isSubmitting ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-zinc-600">
            {isRegister ? 'Already have an account?' : 'New to BuildFlow?'}{' '}
            <Link
              className="font-medium text-zinc-950 underline underline-offset-4 hover:text-zinc-700"
              to={isRegister ? '/login' : '/register'}
            >
              {isRegister ? 'Log in' : 'Create an account'}
            </Link>
          </p>
        </div>
      </section>

      {/* ---------- Right: dark showcase panel (big screens only) ---------- */}
      <aside className="relative hidden overflow-hidden bg-zinc-950 p-12 text-white lg:flex lg:flex-col lg:justify-center">
        <div aria-hidden="true" className="bg-dots-light absolute inset-0" />

        <div className="relative mx-auto w-full max-w-md">
          <p className="font-mono text-[11px] tracking-[0.14em] text-zinc-500 uppercase">Your prompt</p>
          <p className="mt-3 rounded-xl border border-white/10 bg-white/5 p-4 text-sm leading-relaxed text-zinc-200">
            “A minimal portfolio for a wedding photographer, with a gallery and a contact form.”
          </p>

          <p className="mt-8 font-mono text-[11px] tracking-[0.14em] text-zinc-500 uppercase">
            Generated in seconds
          </p>
          <ul className="mt-3 space-y-2">
            {demoFiles.map((file) => (
              <li
                className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2.5 font-mono text-xs text-zinc-300"
                key={file}
              >
                {file}
                <Check className="text-emerald-400" size={14} />
              </li>
            ))}
          </ul>

          <p className="mt-12 text-3xl leading-tight font-semibold tracking-tight">
            Describe it. <span className="font-serif font-normal italic">Watch it build.</span>
          </p>
        </div>
      </aside>
    </main>
  )
}

export default AuthPage
