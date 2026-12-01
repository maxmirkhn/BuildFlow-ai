import { Navigate, Route, Routes } from 'react-router-dom'
import Layout, { AuthLayout, GuestLayout } from './pages/Layout'
import HomePage from './pages/HomePage'
import AuthPage from './pages/AuthPage'
import DashboardPage from './pages/DashboardPage'
import BuilderPage from './pages/BuilderPage'
import PublishPage from './pages/PublishPage'
import PreviewPage from './pages/PreviewPage'

function App() {
  return (
    <Routes>
      {/* Pages with the top navbar */}
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />

        {/* Only for logged-in users */}
        <Route element={<AuthLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/published/:id" element={<PublishPage />} />
        </Route>
      </Route>

      {/* Full-screen builder (no navbar), logged-in users only */}
      <Route element={<AuthLayout />}>
        <Route path="/builder/:id" element={<BuilderPage />} />
      </Route>

      {/* Only for logged-out users */}
      <Route element={<GuestLayout />}>
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
      </Route>

      {/* Public published website — anyone can open it */}
      <Route path="/p/:id" element={<PreviewPage />} />

      <Route path="*" element={<Navigate replace to="/" />} />
    </Routes>
  )
}

export default App
