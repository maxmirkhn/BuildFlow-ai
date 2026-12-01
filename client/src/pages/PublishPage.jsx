import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Copy, ExternalLink } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api/api'

const PublishPage = () => {
  const { id } = useParams()
  const [name, setName] = useState('')
  const [copied, setCopied] = useState(false)

  // The public link anyone can open (handled by PreviewPage)
  const liveUrl = `${window.location.origin}/p/${id}`

  useEffect(() => {
    api
      .get(`/api/projects/${id}`)
      .then(({ data }) => setName(data.name))
      .catch(() => {})
  }, [id])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(liveUrl)
      setCopied(true)
      toast.success('Link copied!')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Could not copy — select the link and copy it manually')
    }
  }

  return (
    <main className="relative overflow-hidden">
      <div aria-hidden="true" className="bg-grid pointer-events-none absolute inset-0" />

      <div className="animate-fade-up relative mx-auto flex max-w-xl flex-col items-center px-6 py-24 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-zinc-950 text-white">
          <Check size={22} />
        </span>
        <h1 className="mt-6 text-4xl font-semibold tracking-tight text-zinc-950">
          Your site is <span className="font-serif font-normal italic">live.</span>
        </h1>
        <p className="mt-3 text-zinc-600">
          {name ? `“${name}” is` : 'Your website is'} now public. Share this link with anyone.
        </p>

        <div className="card mt-10 flex w-full items-center gap-2 p-1.5 pl-4 shadow-[0_8px_30px_-12px_rgba(9,9,11,0.12)]">
          <span className="size-1.5 shrink-0 rounded-full bg-emerald-500" />
          <input
            aria-label="Public link"
            className="min-w-0 flex-1 bg-transparent font-mono text-sm text-zinc-800 outline-none"
            onFocus={(e) => e.target.select()}
            readOnly
            value={liveUrl}
          />
          <button className="btn btn-sm btn-primary" onClick={handleCopy} type="button">
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a className="btn btn-secondary" href={liveUrl} rel="noreferrer" target="_blank">
            <ExternalLink size={15} /> Open site
          </a>
          <Link className="btn btn-ghost" to={`/builder/${id}`}>
            <ArrowLeft size={15} /> Back to editor
          </Link>
        </div>
      </div>
    </main>
  )
}

export default PublishPage
