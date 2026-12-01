import { ArrowRight, Code2, Download, Eye, Globe, MessageSquare, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { homeTags } from '../assets/assets'
import { useAppContext } from '../context/useAppContext'
import Logo from '../components/Logo'

const steps = [
  {
    n: '01',
    title: 'Describe',
    text: 'Write what you want in plain English: a portfolio, a store, a landing page.',
  },
  {
    n: '02',
    title: 'Refine',
    text: 'Chat to change anything. “Make the hero darker.” “Add a pricing section.”',
  },
  {
    n: '03',
    title: 'Publish',
    text: 'Share a live link in one click, or download the full React project.',
  },
]

const features = [
  { icon: Eye, title: 'Live preview', text: 'Your site runs in the browser the moment the AI finishes writing it.' },
  { icon: MessageSquare, title: 'Chat to edit', text: 'The AI edits your existing code instead of starting over.' },
  { icon: Code2, title: 'Real code', text: 'Clean React and Tailwind you can read, edit by hand and own.' },
  { icon: Globe, title: 'One-click publish', text: 'Get a public link you can share with anyone.' },
  { icon: Download, title: 'Export as ZIP', text: 'A ready-to-run Vite project. npm install, npm run dev, done.' },
  { icon: ShieldCheck, title: 'Private by default', text: 'Projects stay yours until you decide to publish them.' },
]

// A static picture of the builder (chat on the left, website on the right).
// It's only markup and Tailwind: no image file needed.
function BuilderMock() {
  return (
    <div className="card overflow-hidden shadow-[0_30px_80px_-30px_rgba(9,9,11,0.25)]">
      {/* Browser top bar */}
      <div className="flex items-center gap-2 border-b border-zinc-200/80 bg-zinc-50/80 px-4 py-3">
        <span className="size-2.5 rounded-full bg-zinc-200" />
        <span className="size-2.5 rounded-full bg-zinc-200" />
        <span className="size-2.5 rounded-full bg-zinc-200" />
        <span className="mx-auto rounded-md border border-zinc-200 bg-white px-3 py-1 font-mono text-[11px] text-zinc-500">
          buildflow.app/builder
        </span>
      </div>

      <div className="grid text-left md:grid-cols-[280px_1fr]">
        {/* Chat */}
        <div className="hidden flex-col gap-3 border-r border-zinc-200/80 bg-zinc-50/50 p-4 md:flex">
          <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-zinc-950 px-3 py-2 text-xs text-white">
            A landing page for a specialty coffee roaster
          </p>
          <div className="flex gap-2">
            <Logo small showText={false} />
            <p className="rounded-2xl rounded-tl-md border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-700">
              Done! I built a hero, a menu and an “our story” section.
            </p>
          </div>
          <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-zinc-950 px-3 py-2 text-xs text-white">
            Make the headline bigger and more elegant
          </p>
          <div className="mt-auto rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-xs text-zinc-400">
            Ask for a change…
          </div>
        </div>

        {/* The "generated" website */}
        <div className="p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <span className="font-serif text-lg italic">Ember &amp; Oak</span>
            <div className="hidden gap-5 text-[11px] text-zinc-500 sm:flex">
              <span>Menu</span>
              <span>Story</span>
              <span>Visit</span>
            </div>
          </div>
          <div className="mt-10 max-w-sm">
            <p className="eyebrow">Roasted daily since 2014</p>
            <p className="mt-3 font-serif text-4xl leading-[1.05] sm:text-5xl">Slow coffee, made with care.</p>
            <span className="mt-6 inline-block rounded-full bg-zinc-950 px-4 py-2 text-[11px] font-medium text-white">
              See the menu
            </span>
          </div>
          <div className="mt-10 grid grid-cols-3 gap-3">
            {['Espresso', 'Pour over', 'Cold brew'].map((item) => (
              <div className="overflow-hidden rounded-lg border border-zinc-200" key={item}>
                <div className="bg-dots h-16 bg-zinc-50 sm:h-20" />
                <p className="px-2.5 py-2 text-[11px] font-medium text-zinc-700">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

const HomePage = () => {
  const { user } = useAppContext()

  return (
    <main>
      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden">
        <div aria-hidden="true" className="bg-grid pointer-events-none absolute inset-0" />

        <div className="animate-fade-up relative mx-auto max-w-6xl px-6 pt-20 pb-16 text-center sm:pt-28">
          <span className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-600 shadow-xs">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            AI website builder · React + Tailwind
          </span>

          <h1 className="mx-auto mt-7 max-w-3xl text-5xl leading-[1.05] font-semibold tracking-tight text-zinc-950 sm:text-7xl">
            Describe it.{' '}
            <span className="font-serif font-normal tracking-normal italic">Watch it build.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-zinc-600">
            Turn one sentence into a real React website. Refine it by chatting, then publish it or take the
            code with you.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link className="btn btn-primary px-5 py-3" to={user ? '/dashboard' : '/register'}>
              {user ? 'Go to dashboard' : 'Start building free'} <ArrowRight aria-hidden="true" size={16} />
            </Link>
            {!user && (
              <Link className="btn btn-secondary px-5 py-3" to="/login">
                Log in
              </Link>
            )}
          </div>
        </div>

        <div className="animate-fade-up relative mx-auto max-w-5xl px-6 pb-20 [animation-delay:150ms]">
          <BuilderMock />
        </div>
      </section>

      {/* ---------- Idea tags (scrolling) ---------- */}
      <section className="border-y border-zinc-200/70 bg-white py-8">
        <p className="eyebrow text-center">Start with an idea</p>
        <div className="masked-marquee mt-5 overflow-hidden">
          {/* The list is rendered twice so the loop looks endless */}
          <ul className="animate-marquee gap-3 pr-3">
            {[...homeTags, ...homeTags].map((tag, i) => (
              <li
                aria-hidden={i >= homeTags.length}
                className="rounded-full border border-zinc-200 px-4 py-2 text-sm whitespace-nowrap text-zinc-600"
                key={`${tag}-${i}`}
              >
                {tag}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <p className="eyebrow">How it works</p>
        <h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
          From idea to live website in <span className="font-serif font-normal italic">three steps.</span>
        </h2>
        <ol className="mt-12 grid gap-10 sm:grid-cols-3 sm:gap-8">
          {steps.map((step) => (
            <li className="border-t border-zinc-200 pt-6" key={step.n}>
              <span className="font-serif text-4xl text-zinc-300 italic">{step.n}</span>
              <h3 className="mt-3 text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- Features ---------- */}
      <section className="mx-auto max-w-6xl px-6 pb-24">
        <p className="eyebrow">Features</p>
        <h2 className="mt-3 max-w-xl text-3xl font-semibold tracking-tight sm:text-4xl">
          Everything you need, <span className="font-serif font-normal italic">nothing you don’t.</span>
        </h2>
        {/* gap-px on a grey background = thin 1px lines between the boxes */}
        <ul className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-200 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <li className="bg-white p-7" key={title}>
              <span className="flex size-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-800">
                <Icon aria-hidden="true" size={17} />
              </span>
              <h3 className="mt-5 font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- Call to action ---------- */}
      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="relative overflow-hidden rounded-3xl bg-zinc-950 px-8 py-16 text-center text-white sm:py-20">
          <div aria-hidden="true" className="bg-dots-light absolute inset-0" />
          <h2 className="relative mx-auto max-w-2xl text-3xl font-semibold tracking-tight sm:text-5xl">
            Your next website is <span className="font-serif font-normal italic">one sentence away.</span>
          </h2>
          <Link
            className="btn relative mt-9 bg-white px-5 py-3 text-zinc-950 hover:bg-zinc-200"
            to={user ? '/dashboard' : '/register'}
          >
            {user ? 'Open dashboard' : 'Create your free account'} <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
      </section>

      {/* The footer comes from Layout.jsx, shared by every page */}
    </main>
  )
}

export default HomePage
