import { useCallback, useEffect, useMemo, useRef } from 'react'
import {
  SandpackCodeEditor,
  SandpackFileExplorer,
  SandpackLayout,
  SandpackPreview,
  SandpackProvider,
  useSandpack,
} from '@codesandbox/sandpack-react'
import { detectDependencies, TAILWIND_CDN, toPlainFiles } from '../utils/sandpackUtils'
import { useAppContext } from '../context/useAppContext'

// Invisible helper that lives INSIDE SandpackProvider so it can read the
// editor's files. When the user types, it waits 1 second of no typing,
// then saves once (debounce = don't call the server on every key press).
function AutoSave({ onSave, saveNowRef }) {
  const { sandpack } = useSandpack()
  const lastSaved = useRef(null) // JSON of the files we last saved
  const pending = useRef(null) // edited files waiting to be saved

  // Save the pending files right now (if there are any)
  const flush = useCallback(() => {
    if (!pending.current) return
    const files = pending.current
    pending.current = null
    lastSaved.current = JSON.stringify(files)
    return onSave(files)
  }, [onSave])

  // Every time the code changes: start a 1s timer.
  // If the user types again before 1s, the cleanup cancels the old timer.
  // That's all "debounce" is.
  useEffect(() => {
    const files = toPlainFiles(sandpack.files)
    const json = JSON.stringify(files)

    if (lastSaved.current === null) {
      // First run = the files we just loaded. Remember them, don't save.
      lastSaved.current = json
      return
    }
    if (json === lastSaved.current) return // nothing really changed

    pending.current = files
    const timer = setTimeout(flush, 1000)
    return () => clearTimeout(timer)
  }, [sandpack.files, flush])

  // Let the parent force-save right now (before chat / publish),
  // and save any pending edit when the editor closes.
  useEffect(() => {
    saveNowRef.current = flush
    return () => flush()
  }, [flush, saveNowRef])

  return null
}

const CodePreview = ({ files, tab, onSave, saveNowRef, readOnly = false }) => {
  // Find npm packages the AI's code imports (e.g. framer-motion)
  const dependencies = useMemo(() => detectDependencies(files), [files])
  // The code editor follows day/night mode. (The generated website in the
  // preview keeps its own colors: it's the user's site, not our UI.)
  const { theme } = useAppContext()

  return (
    <SandpackProvider
      customSetup={{ dependencies }}
      theme={theme}
      files={files}
      options={{ externalResources: [TAILWIND_CDN], activeFile: '/App.js' }}
      template="react"
    >
      {!readOnly && (
        <AutoSave onSave={onSave} saveNowRef={saveNowRef} />
      )}
      <SandpackLayout style={{ height: '100%', border: 'none', borderRadius: 0 }}>
        {tab === 'code' && (
          <>
            <SandpackFileExplorer style={{ height: '100%' }} />
            <SandpackCodeEditor
              readOnly={readOnly}
              showLineNumbers
              showTabs
              style={{ height: '100%' }}
            />
          </>
        )}
        {/* Preview stays mounted (just hidden) so it doesn't reload on tab switch */}
        <SandpackPreview
          showOpenInCodeSandbox={false}
          showRefreshButton
          style={{ height: '100%', display: tab === 'preview' ? 'flex' : 'none' }}
        />
      </SandpackLayout>
    </SandpackProvider>
  )
}

export default CodePreview
