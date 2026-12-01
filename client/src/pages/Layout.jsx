import { Link, Navigate, Outlet, useNavigate } from 'react-router-dom'
import { useAppContext } from '../context/useAppContext'
import Loading from '../components/Loading'
import Logo from '../components/Logo'
import Footer from '../components/Footer'
import ThemeToggle from '../components/ThemeToggle'

function Layout() {
  const { user, logout } = useAppContext()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <>
      {/* sticky + backdrop-blur = the navbar stays on top and the page blurs behind it */}
      <header className="bg-page/80 sticky top-0 z-40 border-b border-zinc-200/70 backdrop-blur-md">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link aria-label="BuildFlow home" to="/">
            <Logo />
          </Link>

          <div className="flex items-center gap-1.5">
            <ThemeToggle />
            {user ? (
              <>
                <Link className="btn btn-sm btn-ghost" to="/dashboard">
                  Dashboard
                </Link>
                <span
                  className="mx-1.5 hidden size-8 items-center justify-center rounded-full border border-zinc-200 bg-white text-xs font-semibold text-zinc-700 uppercase sm:flex"
                  title={user.name}
                >
                  {user.name?.[0]}
                </span>
                <button className="btn btn-sm btn-secondary" onClick={handleLogout} type="button">
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link className="btn btn-sm btn-ghost" to="/login">
                  Log in
                </Link>
                <Link className="btn btn-sm btn-primary" to="/register">
                  Get started
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>
      {/* min-h keeps the footer at the bottom even on short pages */}
      <div className="min-h-[calc(100vh-4rem)]">
        <Outlet />
      </div>
      <Footer />
    </>
  )
}

// Wrap pages that need a logged-in user. Not logged in -> go to /login.
export function AuthLayout() {
  const { user, loadingUser } = useAppContext()

  if (loadingUser) return <Loading />
  if (!user) return <Navigate to="/login" replace />
  return <Outlet />
}

// Wrap login/register. Already logged in -> go to /dashboard.
export function GuestLayout() {
  const { user, loadingUser } = useAppContext()

  if (loadingUser) return <Loading />
  if (user) return <Navigate to="/dashboard" replace />
  return <Outlet />
}

export default Layout
