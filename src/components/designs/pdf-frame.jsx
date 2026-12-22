import { useEffect, useRef, useState } from 'react'
import { paperEvent } from '@/lib/analytics'
import { cn } from '@/lib/utils'

// Draws the PDF with PDF.js, so the viewer has no Google Drive chrome.
// PDF.js comes from a CDN (pinned version); if it or the file cannot be loaded, Drive's own preview is shown instead.
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38'
let library = null

function loadPdfjs() {
  library =
    library ||
    import(/* webpackIgnore: true */ `${PDFJS}/build/pdf.min.mjs`)
      .then((lib) => {
        lib.GlobalWorkerOptions.workerSrc = `${PDFJS}/build/pdf.worker.min.mjs`
        return lib
      })
      .catch((e) => {
        library = null
        throw e
      })
  return library
}

function Pages({ paper }) {
  const ref = useRef(null)
  const [status, setStatus] = useState('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    let task = null
    const box = ref.current
    ;(async () => {
      const lib = await loadPdfjs()
      if (cancelled) return
      task = lib.getDocument({
        url: paper.downloadUrl,
        cMapUrl: `${PDFJS}/cmaps/`,
        cMapPacked: true,
        standardFontDataUrl: `${PDFJS}/standard_fonts/`,
      })
      const doc = await task.promise
      for (let n = 1; n <= doc.numPages && !cancelled; n++) {
        const page = await doc.getPage(n)
        // Enough pixels for sharp text on this screen, also after pinch zoom.
        const width = Math.min(2200, Math.max(1200, box.clientWidth * window.devicePixelRatio))
        const viewport = page.getViewport({ scale: width / page.getViewport({ scale: 1 }).width })
        const canvas = document.createElement('canvas')
        canvas.width = viewport.width
        canvas.height = viewport.height
        canvas.className = 'mx-auto block h-auto w-full max-w-4xl bg-white shadow'
        canvas.setAttribute('role', 'img')
        canvas.setAttribute('aria-label', `${paper.name}, page ${n} of ${doc.numPages}`)
        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise
        if (cancelled) return
        if (n === 1) paperEvent('preview_ready', paper)
        box.appendChild(canvas)
        setStatus('ready')
      }
    })().catch(() => {
      if (cancelled) return
      paperEvent('preview_fallback', paper, { stage: task ? 'document' : 'library' })
      setStatus('failed')
    })
    return () => {
      cancelled = true
      task?.destroy()
      box.replaceChildren()
    }
  }, [paper, attempt])

  return (
    <>
      {status === 'loading' && <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">Loading PDF</p>}
      <div ref={ref} className={cn('absolute inset-0 space-y-3 overflow-auto p-3', status === 'failed' && 'hidden')} />
      {status === 'failed' && (
        <div className="absolute inset-0 flex flex-col">
          <div className="flex flex-wrap items-center justify-center gap-3 bg-card p-2 text-sm">
            <button className="underline" onClick={() => { paperEvent('preview_retry', paper); setStatus('loading'); setAttempt(a => a + 1) }}>Retry preview</button>
            <a className="underline" href={paper.openUrl} onClick={() => paperEvent('drive_open', paper)} target="_blank" rel="noopener noreferrer">Open in Google Drive</a>
          </div>
          <iframe src={paper.previewUrl} title={paper.name} className="min-h-0 w-full flex-1" />
        </div>
      )}
    </>
  )
}

export function PdfFrame({ paper, className }) {
  return (
    <div className={cn('relative bg-muted', className)}>
      <Pages key={paper.id} paper={paper} />
    </div>
  )
}
