import { useEffect, useState } from 'react'
import api from '../api/api'
import { AppContext } from './AppContextValue'

export function AppContextProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loadingUser, setLoadingUser] = useState(true)

  // Start with whatever the script in index.html already chose
  const [theme, setTheme] = useState(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light',
  )

  // Runs once when the app opens: "is someone already logged in?"
  // The server answers from the login cookie. 401 = nobody is logged in.
  useEffect(() => {
    api
      .get('/api/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoadingUser(false))
  }, [])

  // Whenever the theme changes: update <html class="dark"> and remember it
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    try {
      localStorage.setItem('theme', theme)
    } catch {
      // Private mode / blocked storage: the theme still works, just isn't remembered
    }
  }, [theme])

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))

  const logout = async () => {
    try {
      await api.post('/api/auth/logout')
    } finally {
      setUser(null)
    }
  }

  return (
    <AppContext.Provider value={{ user, setUser, loadingUser, logout, theme, toggleTheme }}>
      {children}
    </AppContext.Provider>
  )
}
