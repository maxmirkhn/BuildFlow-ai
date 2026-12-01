// The BuildFlow logo: the white mark (public/logo.svg) on a black tile.
// small = chat avatar size. showText = the "BuildFlow" word next to it.
const Logo = ({ small = false, showText = true }) => (
  <span className="inline-flex items-center gap-2.5">
    <span
      className={`flex shrink-0 items-center justify-center bg-zinc-950 ${
        small ? 'size-7 rounded-lg' : 'size-8 rounded-[10px]'
      }`}
    >
      {/* In night mode the tile turns light, so the white mark is flipped to black */}
      <img alt="" className={`dark:invert ${small ? 'size-3.5' : 'size-4'}`} src="/logo.svg" />
    </span>
    {showText && <span className="text-[15px] font-semibold tracking-tight text-zinc-950">BuildFlow</span>}
  </span>
)

export default Logo
