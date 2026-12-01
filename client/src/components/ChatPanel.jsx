import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Loader2Icon } from 'lucide-react'
import Logo from './Logo'

const ChatPanel = ({ messages, onSend, sending }) => {
  const [text, setText] = useState('')
  const bottomRef = useRef(null)

  // Auto-scroll to the newest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, sending])

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!text.trim() || sending) return
    onSend(text.trim())
    setText('')
  }

  // Enter = send, Shift+Enter = new line
  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) handleSubmit(event)
  }

  return (
    <div className="flex h-full flex-col bg-zinc-50/60">
      <ul className="flex-1 space-y-5 overflow-y-auto p-4">
        {messages.map((message, index) => {
          const isUser = message.role === 'user'
          return isUser ? (
            <li className="flex justify-end" key={index}>
              <p className="max-w-[85%] rounded-2xl rounded-br-md bg-zinc-950 px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-white">
                {message.content}
              </p>
            </li>
          ) : (
            <li className="flex gap-2.5" key={index}>
              <Logo small showText={false} />
              <p className="max-w-[85%] rounded-2xl rounded-tl-md border border-zinc-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-zinc-800">
                {message.content}
              </p>
            </li>
          )
        })}
        {sending && (
          <li className="flex items-center gap-2.5 text-sm text-zinc-500" role="status">
            <Logo small showText={false} />
            <span className="inline-flex items-center gap-2">
              <Loader2Icon className="animate-spin" size={14} /> Updating your website…
            </span>
          </li>
        )}
        <li ref={bottomRef} />
      </ul>

      <form className="border-t border-zinc-200 bg-white p-3" onSubmit={handleSubmit}>
        {/* The box looks focused when the textarea inside it is focused */}
        <div className="rounded-xl border border-zinc-200 bg-white p-1.5 transition focus-within:border-zinc-300 focus-within:ring-4 focus-within:ring-zinc-950/5">
          <textarea
            aria-label="Ask for a change"
            className="h-16 w-full resize-none bg-transparent px-2 pt-1 text-sm text-zinc-950 outline-none placeholder:text-zinc-400"
            disabled={sending}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask for a change… e.g. Make the hero section dark"
            value={text}
          />
          <div className="flex items-center justify-between px-1">
            <span className="font-mono text-[10px] text-zinc-400">Shift + Enter for a new line</span>
            <button
              aria-label="Send"
              className="btn btn-primary size-8 rounded-lg p-0"
              disabled={sending || !text.trim()}
              type="submit"
            >
              <ArrowUp size={16} />
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}

export default ChatPanel
