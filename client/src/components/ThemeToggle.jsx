import { Moon, Sun } from 'lucide-react'
import { useAppContext } from '../context/useAppContext'

// Day / night switch. Both icons are always there; we rotate and fade
// between them, which looks smoother than swapping one for the other.
const ThemeToggle = () => {
  const { theme, toggleTheme } = useAppContext()
  const isDark = theme === 'dark'

  return (
    <button
      aria-label={isDark ? 'Switch to day mode' : 'Switch to night mode'}
      className="btn btn-sm btn-ghost relative size-8 p-0"
      onClick={toggleTheme}
      title={isDark ? 'Day mode' : 'Night mode'}
      type="button"
    >
      <Sun
        className={`absolute transition duration-300 ${isDark ? 'rotate-0 opacity-100' : '-rotate-90 opacity-0'}`}
        size={16}
      />
      <Moon
        className={`absolute transition duration-300 ${isDark ? 'rotate-90 opacity-0' : 'rotate-0 opacity-100'}`}
        size={16}
      />
    </button>
  )
}

export default ThemeToggle
