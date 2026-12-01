import { Loader2Icon } from 'lucide-react'

const Loading = () => {
  return (
    <div className="flex h-screen items-center justify-center" role="status">
      <Loader2Icon aria-label="Loading" className="animate-spin text-zinc-400" size={22} />
    </div>
  )
}

export default Loading
