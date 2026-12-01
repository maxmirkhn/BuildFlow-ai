import { createRoot } from 'react-dom/client'
import { Toaster } from 'react-hot-toast'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from 'react-router-dom'
import { AppContextProvider } from './context/AppContext'

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <AppContextProvider>
      <App />
      {/* Theme colors as CSS variables, so toasts follow day/night mode too */}
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: 'var(--color-white)',
            color: 'var(--color-zinc-950)',
            border: '1px solid var(--color-zinc-200)',
            fontSize: '14px',
          },
        }}
      />
    </AppContextProvider>
  </BrowserRouter>,
)
