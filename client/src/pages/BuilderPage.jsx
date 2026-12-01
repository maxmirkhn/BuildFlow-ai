import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Code2, Download, Eye, Globe, Loader2Icon } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api/api'
import ChatPanel from '../components/ChatPanel'
import CodePreview from '../components/CodePreview'
import Loading from '../components/Loading'
import ThemeToggle from '../components/ThemeToggle'
import { exportProjectZip } from '../utils/exportProject'

const BuilderPage = () => {
  const { id } = useParams()
  const navigate = useNavigate()

  const [project, setProject] = useState(null)
  const [tab, setTab] = useState('preview') // 'preview' | 'code'
  const [sending, setSending] = useState(false)
  const [publishing, setPublishing] = useState(false)

  // Refs (not state) so typing in the editor does NOT re-render the page
  const latestFiles = useRef({}) // newest code, used for Download
  const saveNow = useRef(null) // set by <AutoSave>, forces a save immediately

  // 1. Load the project
  useEffect(() => {
    api
      .get(`/api/projects/${id}`)
      .then(({ data }) => {
        setProject(data)
        latestFiles.current = data.files
      })
      .catch(() => {
        toast.error('Project not found')
        navigate('/dashboard')
      })
  }, [id, navigate])

  // 2. Save code edits (called by AutoSave after 1s of no typing)
  const handleSave = useCallback(
    async (files) => {
      latestFiles.current = files
      try {
        await api.put(`/api/projects/${id}/files`, { files })
      } catch {
        toast.error('Could not save your changes')
      }
    },
    [id],
  )

  // 3. Send a chat message -> AI returns the updated project
  const handleSend = async (text) => {
    setSending(true)
    await saveNow.current?.() // save pending edits first so AI sees them

    // Show the user's message immediately (optimistic update)
    const previous = project
    setProject({
      ...project,
      messages: [
        ...project.messages,
        { role: 'user', content: text, timestamp: new Date().toISOString() },
      ],
    })

    try {
      const { data } = await api.post(`/api/projects/${id}/chat`, { prompt: text })
      setProject(data) // new version -> preview reloads with the new files
      latestFiles.current = data.files
    } catch (error) {
      setProject(previous) // undo the optimistic message
      toast.error(error.response?.data?.error || 'AI could not update the website')
    } finally {
      setSending(false)
    }
  }

  // 4. Publish -> go to the "your site is live" page
  const handlePublish = async () => {
    setPublishing(true)
    try {
      await saveNow.current?.()
      await api.post(`/api/projects/${id}/publish`)
      navigate(`/published/${id}`)
    } catch {
      toast.error('Could not publish')
      setPublishing(false)
    }
  }

  const handleDownload = () => {
    exportProjectZip({ ...project, files: latestFiles.current })
  }

  if (!project) return <Loading />

  // Segmented control (Preview | Code): the active tab looks like a raised white chip
  const tabClass = (name) =>
    `inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-[13px] font-medium transition ${
      tab === name ? 'bg-white text-zinc-950 shadow-xs ring-1 ring-zinc-200' : 'text-zinc-500 hover:text-zinc-900'
    }`

  return (
    <div className="flex h-screen flex-col bg-white">
      {/* Top bar */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-zinc-200 px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <Link aria-label="Back to dashboard" className="btn btn-sm btn-ghost px-2" to="/dashboard">
            <ArrowLeft size={17} />
          </Link>
          <span aria-hidden="true" className="h-5 w-px bg-zinc-200" />
          <h1 className="ml-1 truncate text-sm font-semibold text-zinc-950">{project.name}</h1>
          <span className="shrink-0 rounded-md border border-zinc-200 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500">
            v{project.version}
          </span>
          {project.published && (
            <span className="hidden shrink-0 items-center gap-1.5 text-[11px] font-medium text-zinc-600 md:inline-flex">
              <span className="size-1.5 rounded-full bg-emerald-500" /> Live
            </span>
          )}
        </div>

        <div className="flex rounded-lg bg-zinc-100 p-0.5">
          <button className={tabClass('preview')} onClick={() => setTab('preview')} type="button">
            <Eye size={14} /> <span className="hidden sm:inline">Preview</span>
          </button>
          <button className={tabClass('code')} onClick={() => setTab('code')} type="button">
            <Code2 size={14} /> <span className="hidden sm:inline">Code</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button className="btn btn-sm btn-secondary" onClick={handleDownload} type="button">
            <Download size={15} /> <span className="hidden sm:inline">Download</span>
          </button>
          <button
            className="btn btn-sm btn-primary"
            disabled={publishing}
            onClick={handlePublish}
            type="button"
          >
            {publishing ? <Loader2Icon className="animate-spin" size={15} /> : <Globe size={15} />}
            <span className="hidden sm:inline">{project.published ? 'Update' : 'Publish'}</span>
          </button>
        </div>
      </header>

      {/* Chat (left) + Sandpack (right). Stacked on small screens. */}
      <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <aside className="h-72 shrink-0 border-b border-zinc-200 lg:h-auto lg:w-96 lg:border-r lg:border-b-0">
          <ChatPanel messages={project.messages} onSend={handleSend} sending={sending} />
        </aside>
        <section className="min-h-0 flex-1">
          <CodePreview
            files={project.files}
            key={`${project._id}-${project.version}`} // new version = fresh Sandpack
            onSave={handleSave}
            saveNowRef={saveNow}
            tab={tab}
          />
        </section>
      </main>
    </div>
  )
}

export default BuilderPage
