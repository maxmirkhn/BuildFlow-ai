import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowUp,
  Briefcase,
  Coffee,
  FolderOpen,
  Globe,
  Layers,
  Loader2Icon,
  Rocket,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react'
import moment from 'moment'
import toast from 'react-hot-toast'
import api from '../api/api'
import { useAppContext } from '../context/useAppContext'

const MAX_PROMPT = 2000 // same limit as the server (projectController.js)

// Feature 1: starter templates. A good prompt is detailed, so each card
// fills the box with a full, well-written prompt the user can edit.
const templates = [
  {
    icon: Briefcase,
    title: 'Developer portfolio',
    text: 'Dark, minimal, projects first',
    prompt:
      'A dark, minimal portfolio for a full-stack developer. Sections: a hero with a short intro, featured projects as cards with tech tags, a skills grid, a work experience timeline and a contact form. Use a monospace accent font and subtle hover animations.',
  },
  {
    icon: Coffee,
    title: 'Café landing page',
    text: 'Warm, elegant, menu & story',
    prompt:
      'An elegant landing page for a specialty coffee shop. Warm neutral colors and a serif headline. Sections: a full-width hero, the menu with prices, an "our story" section, customer reviews, opening hours with a map placeholder and a footer.',
  },
  {
    icon: ShoppingBag,
    title: 'Online store',
    text: 'Clean product grid & cart',
    prompt:
      'A clean online store for handmade ceramics. A header with a cart icon, a hero banner, category filters, a product grid with image, name, price and an "Add to cart" button, a small cart drawer and a newsletter signup in the footer.',
  },
  {
    icon: Rocket,
    title: 'SaaS launch page',
    text: 'Bold hero, pricing, FAQ',
    prompt:
      'A modern launch page for a SaaS task manager app. A bold hero with a product screenshot placeholder, logos of customers, a feature grid with icons, a 3-tier pricing table with a highlighted plan, an FAQ accordion and a final call-to-action.',
  },
]

const filters = [
  { key: 'all', label: 'All' },
  { key: 'live', label: 'Live' },
  { key: 'draft', label: 'Drafts' },
]

// Small "Live" / "Draft" label on each project card
function StatusBadge({ published }) {
  return published ? (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-700">
      <span className="size-1.5 rounded-full bg-emerald-500" /> Live
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full border border-zinc-200 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-500">
      Draft
    </span>
  )
}

// Feature 2: one stat box. "children" = optional extra (like the credits bar)
function StatCard({ icon: Icon, label, value, children }) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <span className="eyebrow">{label}</span>
        <Icon className="text-zinc-400" size={16} />
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-zinc-950">{value}</p>
      {children}
    </div>
  )
}

const DashboardPage = () => {
  const { user } = useAppContext()
  const navigate = useNavigate()
  const promptRef = useRef(null)

  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [prompt, setPrompt] = useState('')
  const [creating, setCreating] = useState(false)
  const [credits, setCredits] = useState(null) // { used, limit } from the server
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')

  // 1. Load the projects and today's AI credits (both requests run at the same time)
  useEffect(() => {
    api
      .get('/api/projects')
      .then(({ data }) => setProjects(data))
      .catch(() => toast.error('Could not load your projects'))
      .finally(() => setLoading(false))

    api
      .get('/api/auth/me')
      .then(({ data }) => setCredits(data.credits))
      .catch(() => {}) // not important enough to show an error
  }, [])

  // 2. Create a new project from the prompt, then open it in the builder
  const handleCreate = async (event) => {
    event.preventDefault()
    if (!prompt.trim()) return

    setCreating(true)
    try {
      const { data } = await api.post('/api/projects', { prompt: prompt.trim() })
      toast.success('Website generated!')
      navigate(`/builder/${data._id}`)
    } catch (error) {
      toast.error(error.response?.data?.error || 'Could not create the project')
      setCreating(false)
    }
  }

  // Enter = generate, Shift+Enter = new line (same as the chat)
  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) handleCreate(event)
  }

  // Template click: fill the prompt, scroll up and put the cursor in the box
  const applyTemplate = (template) => {
    setPrompt(template.prompt)
    window.scrollTo({ top: 0, behavior: 'smooth' })
    promptRef.current?.focus({ preventScroll: true })
  }

  // 3. Delete a project (ask first — it cannot be undone)
  const handleDelete = async (project) => {
    if (!window.confirm(`Delete "${project.name}"? This cannot be undone.`)) return
    try {
      await api.delete(`/api/projects/${project._id}`)
      setProjects((list) => list.filter((p) => p._id !== project._id))
      toast.success('Project deleted')
    } catch {
      toast.error('Could not delete the project')
    }
  }

  // Feature 3: search + filter. Done in the browser: the list is already loaded,
  // so there's no need to ask the server again on every key press.
  const search = query.trim().toLowerCase()
  const visibleProjects = projects.filter((p) => {
    const matchesFilter =
      filter === 'all' || (filter === 'live' ? p.published : !p.published)
    const matchesSearch =
      !search ||
      p.name.toLowerCase().includes(search) ||
      p.description?.toLowerCase().includes(search)
    return matchesFilter && matchesSearch
  })

  const liveCount = projects.filter((p) => p.published).length
  const creditsLeft = credits ? Math.max(credits.limit - credits.used, 0) : null
  const firstName = user.name.split(' ')[0]
  const tooLong = prompt.length > MAX_PROMPT

  return (
    <main className="mx-auto max-w-6xl px-6 py-14">
      {/* ---------- Prompt ---------- */}
      <section className="animate-fade-up mx-auto max-w-3xl text-center">
        <p className="eyebrow">Hi {firstName}</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl">
          What will you <span className="font-serif font-normal italic">build today?</span>
        </h1>

        {/* The whole card looks focused when the textarea inside is focused (focus-within) */}
        <form
          className="card mt-8 p-2 text-left shadow-[0_8px_30px_-12px_rgba(9,9,11,0.12)] transition focus-within:border-zinc-300 focus-within:ring-4 focus-within:ring-zinc-950/5"
          onSubmit={handleCreate}
        >
          <textarea
            aria-label="Describe your website"
            className="h-28 w-full resize-none bg-transparent px-3 pt-3 text-[15px] text-zinc-950 outline-none placeholder:text-zinc-400"
            disabled={creating}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe your website… e.g. A dark portfolio for a React developer with projects and a contact form"
            ref={promptRef}
            value={prompt}
          />
          <div className="flex items-center justify-between gap-3 px-1 pb-1">
            {/* Feature 4: character counter (turns red past the server's limit) */}
            <span className="font-mono text-[11px] text-zinc-400">
              <span className={tooLong ? 'text-red-500' : ''}>
                {prompt.length}/{MAX_PROMPT}
              </span>
              <span className="hidden sm:inline"> · Enter to generate · Shift + Enter for a new line</span>
            </span>
            <button
              className="btn btn-primary ml-auto"
              disabled={creating || !prompt.trim() || tooLong}
              type="submit"
            >
              {creating ? <Loader2Icon className="animate-spin" size={16} /> : <ArrowUp size={16} />}
              {creating ? 'Generating…' : 'Generate'}
            </button>
          </div>
        </form>

        {creating && (
          <p className="mt-4 text-sm text-zinc-500" role="status">
            AI is writing your website. This usually takes 10–30 seconds.
          </p>
        )}
      </section>

      {/* ---------- Templates ---------- */}
      <section className="mt-16">
        <div className="flex items-center gap-2">
          <Sparkles className="text-zinc-400" size={15} />
          <h2 className="text-sm font-semibold text-zinc-950">Start from a template</h2>
        </div>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {templates.map((template) => (
            <li key={template.title}>
              <button
                className="group card flex h-full w-full flex-col p-4 text-left transition hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-[0_12px_30px_-12px_rgba(9,9,11,0.15)] disabled:pointer-events-none disabled:opacity-50"
                disabled={creating}
                onClick={() => applyTemplate(template)}
                type="button"
              >
                <span className="flex size-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 transition group-hover:bg-zinc-950 group-hover:text-white">
                  <template.icon size={17} />
                </span>
                <span className="mt-4 font-medium text-zinc-950">{template.title}</span>
                <span className="mt-0.5 text-sm text-zinc-500">{template.text}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- Stats ---------- */}
      <section className="mt-10 grid gap-3 sm:grid-cols-3">
        <StatCard icon={Layers} label="Projects" value={loading ? '–' : projects.length} />
        <StatCard icon={Globe} label="Live sites" value={loading ? '–' : liveCount} />
        <StatCard
          icon={Sparkles}
          label="AI credits today"
          value={creditsLeft === null ? '–' : `${creditsLeft}/${credits.limit}`}
        >
          {credits && (
            // Progress bar: width = % of credits still left
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-zinc-100">
              <div
                className="h-full rounded-full bg-zinc-950 transition-all duration-500"
                style={{ width: `${(creditsLeft / credits.limit) * 100}%` }}
              />
            </div>
          )}
        </StatCard>
      </section>

      {/* ---------- Projects ---------- */}
      <section className="mt-14">
        <div className="flex flex-col gap-4 border-b border-zinc-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold text-zinc-950">Your projects</h2>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="relative">
              <span className="sr-only">Search projects</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-400" size={15} />
              <input
                className="input py-1.5 pl-9 sm:w-56"
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search projects…"
                type="search"
                value={query}
              />
            </label>
            <div className="flex rounded-lg bg-zinc-100 p-0.5">
              {filters.map((f) => (
                <button
                  aria-pressed={filter === f.key}
                  className={`flex-1 rounded-md px-3 py-1 text-[13px] font-medium transition ${
                    filter === f.key
                      ? 'bg-white text-zinc-950 shadow-xs ring-1 ring-zinc-200'
                      : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  type="button"
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          // Skeleton cards: grey boxes in the shape of the real cards
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <li className="card h-64 animate-pulse bg-zinc-100/60" key={n} />
            ))}
          </ul>
        ) : visibleProjects.length === 0 ? (
          <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-zinc-300 px-6 py-16 text-center">
            <span className="flex size-11 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-500">
              <FolderOpen size={20} />
            </span>
            {projects.length === 0 ? (
              <>
                <p className="mt-4 font-medium text-zinc-900">No projects yet</p>
                <p className="mt-1 text-sm text-zinc-500">
                  Describe a website above, or start from a template.
                </p>
              </>
            ) : (
              <>
                <p className="mt-4 font-medium text-zinc-900">No matching projects</p>
                <button
                  className="btn btn-sm btn-ghost mt-2"
                  onClick={() => {
                    setQuery('')
                    setFilter('all')
                  }}
                  type="button"
                >
                  Clear search
                </button>
              </>
            )}
          </div>
        ) : (
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleProjects.map((project) => (
              <li
                className="group card flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-[0_12px_30px_-12px_rgba(9,9,11,0.15)]"
                key={project._id}
              >
                <Link className="flex flex-1 flex-col" to={`/builder/${project._id}`}>
                  {/* Thumbnail: dot pattern + the first letter of the name */}
                  <div className="bg-dots relative flex h-32 items-center justify-center border-b border-zinc-200/80 bg-zinc-50">
                    <span className="font-serif text-5xl text-zinc-300 italic transition group-hover:text-zinc-400">
                      {project.name[0]}
                    </span>
                    <span className="absolute top-3 right-3">
                      <StatusBadge published={project.published} />
                    </span>
                  </div>
                  <div className="flex-1 p-5">
                    <h3 className="truncate font-semibold text-zinc-950">{project.name}</h3>
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-zinc-500">
                      {project.description}
                    </p>
                  </div>
                </Link>
                <div className="flex items-center justify-between px-5 pb-4 font-mono text-[11px] text-zinc-400">
                  <span>
                    v{project.version} · {moment(project.updatedAt).fromNow()}
                  </span>
                  {/* Hidden until hover on big screens; always visible on phones */}
                  <button
                    aria-label={`Delete ${project.name}`}
                    className="rounded-md p-1.5 transition hover:bg-red-50 hover:text-red-600 focus:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 dark:hover:bg-red-950/40"
                    onClick={() => handleDelete(project)}
                    type="button"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}

export default DashboardPage
