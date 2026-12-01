import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { SandpackLayout, SandpackPreview, SandpackProvider } from '@codesandbox/sandpack-react'
import api from '../api/api'
import Loading from '../components/Loading'
import Logo from '../components/Logo'
import { detectDependencies, TAILWIND_CDN } from '../utils/sandpackUtils'

// Public page: /p/:id — shows ONLY the generated website, full screen.
// No login needed, but the project must be published.
const PreviewPage = () => {
  const { id } = useParams()
  const [project, setProject] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get(`/api/projects/public/${id}`)
      .then(({ data }) => {
        setProject(data)
        document.title = data.name
      })
      .catch((err) => setError(err.response?.data?.error || 'Website not found'))
  }, [id])

  if (error) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <Logo showText={false} />
        <p className="eyebrow mt-8">404</p>
        <h1 className="mt-3 max-w-md text-2xl font-semibold tracking-tight text-zinc-950">{error}</h1>
        <p className="mt-2 text-sm text-zinc-500">The link may be wrong, or the owner hasn’t published it yet.</p>
        <Link className="btn btn-primary mt-8" to="/">
          Build your own website with BuildFlow
        </Link>
      </main>
    )
  }

  if (!project) return <Loading />

  return (
    <div className="h-screen">
      <SandpackProvider
        customSetup={{ dependencies: detectDependencies(project.files) }}
        files={project.files}
        options={{ externalResources: [TAILWIND_CDN] }}
        template="react"
      >
        <SandpackLayout style={{ height: '100%', border: 'none', borderRadius: 0 }}>
          <SandpackPreview
            showNavigator={false}
            showOpenInCodeSandbox={false}
            showRefreshButton={false}
            style={{ height: '100%' }}
          />
        </SandpackLayout>
      </SandpackProvider>
    </div>
  )
}

export default PreviewPage
