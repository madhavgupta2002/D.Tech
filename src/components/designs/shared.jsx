import Head from 'next/head'
import Link from 'next/link'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ChevronDown, ChevronLeft, ChevronRight, Download, ExternalLink, Search, X } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { paperEvent } from '@/lib/analytics'
import { cn } from '@/lib/utils'
import { PdfFrame } from '@/components/designs/pdf-frame'
import { EXAM_LABELS, codeNames, facetOptions } from '@/lib/papers'

export const DESIGNS = [
  { n: 1, name: 'Split Reader', line: 'List on the left, PDF always open on the right. Move through papers without losing your place.' },
  { n: 2, name: 'Smart Search', line: 'One big search box that understands "dbms end 2023". Results are grouped by subject; papers open in a pop-up.' },
  { n: 3, name: 'Coverage Grid', line: 'Subjects down, years across. See at a glance which papers exist; they open in a side drawer.' },
  { n: 4, name: 'Year Timeline', line: 'Newest first, with a clickable papers-per-year chart and filters down the side. Papers expand in place.' },
  { n: 5, name: 'Data Table', line: 'A dense, sortable table with a filter on every column and pages. Papers open in a full-width reader.' },
]

export const inputClass =
  'h-10 w-full rounded-md border border-input bg-card px-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm'
export const focusRing = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

export const plural = (n, word) => `${n.toLocaleString('en-IN')} ${word}${n === 1 ? '' : 's'}`

const EXAM_STYLES = {
  Mid: 'bg-amber-100 text-amber-900 dark:bg-amber-400/15 dark:text-amber-200',
  End: 'bg-blue-100 text-blue-900 dark:bg-blue-400/20 dark:text-blue-200',
  Supp: 'bg-rose-100 text-rose-900 dark:bg-rose-400/15 dark:text-rose-200',
}
export const examStyle = (exam) => EXAM_STYLES[exam] || 'bg-muted text-foreground'

export function ExamBadge({ exam, className }) {
  return (
    <span className={cn('inline-block shrink-0 whitespace-nowrap rounded px-1.5 py-0.5 text-xs font-medium', examStyle(exam), className)}>
      {EXAM_LABELS[exam]}
    </span>
  )
}

// Page frame: title plus a strip for switching between the five designs.
export function DesignPage({ n, wide, children }) {
  const design = DESIGNS[n - 1]
  return (
    <>
      <Head>
        <title>{`Design ${n}: ${design.name} | DTU Question Papers`}</title>
        <meta name="robots" content="noindex" />
        <link rel="preload" href="/js/drive.js" as="script" />
      </Head>
      <div className={cn('mx-auto px-4 py-4', wide ? 'max-w-[100rem]' : 'max-w-7xl')}>
        <nav aria-label="Designs" className="mb-4 flex items-center gap-1 text-sm text-muted-foreground">
          <Link href="/designs" className="mr-auto truncate hover:text-foreground">
            Design {n}: {design.name}
          </Link>
          {DESIGNS.map((d) => (
            <Link
              key={d.n}
              href={`/designs/${d.n}`}
              title={d.name}
              aria-label={`Design ${d.n}: ${d.name}`}
              aria-current={d.n === n ? 'page' : undefined}
              className={cn('grid h-8 w-8 place-items-center rounded-md hover:bg-accent', focusRing, d.n === n && 'bg-primary text-primary-foreground hover:bg-primary')}
            >
              {d.n}
            </Link>
          ))}
        </nav>
        {children}
      </div>
    </>
  )
}

export function SearchInput({ value, onChange, className, inputClassName, placeholder = 'Search subject or code', ...props }) {
  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <input
        type="text"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(inputClass, 'pl-9 pr-9', inputClassName)}
        {...props}
      />
      {value && (
        <button type="button" aria-label="Clear search" onClick={() => onChange('')} className={cn('absolute right-1 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:text-foreground', focusRing)}>
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}

const FACET_NAMES = { code: ['Subject code', 'All subject codes'], subject: ['Subject', 'All subjects'], branch: ['Branch', 'All branches'], year: ['Year', 'All years'], exam: ['Exam', 'All exams'] }

export function FilterSelect({ facet, state, className }) {
  const { active, counts, setFilters } = state
  const [label, all] = FACET_NAMES[facet]
  const value = active[facet]
  return (
    <div className={cn('relative min-w-0', className)}>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => setFilters({ [facet]: e.target.value })}
        className={cn(inputClass, 'cursor-pointer appearance-none truncate pr-8', value && 'border-primary bg-accent font-medium text-accent-foreground')}
      >
        <option value="">{all}</option>
        {facetOptions(facet, counts, value).map((o) => (
          <option key={o.value} value={o.value}>{`${o.label} (${o.count})`}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
    </div>
  )
}

// Searchable subject dropdown: there are 700+ subjects, too many for a plain select.
export function SubjectPicker({ state, className, alignRight, facet = 'subject' }) {
  const { active, counts, setFilters } = state
  const value = active[facet]
  const all = FACET_NAMES[facet][1]
  const names = useMemo(() => (facet === 'code' ? codeNames(state.papers || []) : null), [facet, state.papers])
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [cursor, setCursor] = useState(0)
  const root = useRef(null)
  const trigger = useRef(null)
  const list = useRef(null)
  const id = useId()

  const options = useMemo(() => {
    if (!open) return []
    const tokens = text.toLowerCase().split(/\s+/).filter(Boolean)
    const matches = facetOptions(facet, counts, value)
      .map((o) => (names ? { ...o, label: `${o.value} · ${names[o.value] || ''}` } : o))
      .filter((o) => tokens.every((t) => o.label.toLowerCase().includes(t)))
    // Keep subject codes ranked like the filtered results.
    const starts = (o) => o.label.toLowerCase().startsWith(tokens.join(' '))
    if (facet === "code") matches.sort((a, b) => b.count - a.count || a.value.localeCompare(b.value))
    else if (tokens.length) matches.sort((a, b) => starts(b) - starts(a))
    return tokens.length ? matches : [{ value: '', label: all }, ...matches]
  }, [open, text, counts, value, names, facet, all])

  useEffect(() => {
    if (!open) return
    const close = (e) => !root.current?.contains(e.target) && setOpen(false)
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])

  useEffect(() => {
    list.current?.children[cursor]?.scrollIntoView({ block: 'nearest' })
  }, [cursor])

  const toggle = () => {
    setText('')
    setCursor(0)
    setOpen(!open)
  }
  const choose = (o) => {
    setFilters({ [facet]: o.value })
    setOpen(false)
    trigger.current?.focus()
  }
  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setCursor((c) => Math.max(0, Math.min(options.length - 1, c + (e.key === 'ArrowDown' ? 1 : -1))))
    } else if (e.key === 'Enter' && options[cursor]) {
      e.preventDefault()
      choose(options[cursor])
    } else if (e.key === 'Escape') {
      setOpen(false)
      trigger.current?.focus()
    } else if (e.key === 'Tab') {
      setOpen(false)
    }
  }

  return (
    <div ref={root} className={cn('relative min-w-0', className)}>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${FACET_NAMES[facet][0]}: ${value || 'All'}`}
        onClick={toggle}
        className={cn(inputClass, 'flex items-center justify-between gap-2 text-left', value && 'border-primary bg-accent font-medium text-accent-foreground')}
      >
        <span className="truncate">{value || all}</span>
        <ChevronDown className="-mr-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </button>
      {open && (
        <div className={cn('absolute top-full z-30 mt-1 w-full min-w-[min(22rem,calc(100vw-2rem))] rounded-md border bg-popover p-2 text-popover-foreground shadow-lg', alignRight ? 'right-0' : 'left-0')}>
          <input
            autoFocus
            role="combobox"
            aria-expanded="true"
            aria-controls={id}
            aria-activedescendant={options[cursor] ? `${id}-${cursor}` : undefined}
            aria-label="Find a subject"
            placeholder="Find a subject"
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              setCursor(0)
            }}
            onKeyDown={onKeyDown}
            className={inputClass}
          />
          <ul ref={list} id={id} role="listbox" aria-label="Subjects" className="mt-2 max-h-72 overflow-y-auto overscroll-contain text-sm font-normal">
            {options.map((o, i) => (
              <li
                key={o.value}
                id={`${id}-${i}`}
                role="option"
                aria-selected={o.value === value}
                onClick={() => choose(o)}
                className={cn('flex cursor-pointer items-start justify-between gap-3 rounded px-2 py-2 hover:bg-accent', i === cursor && 'bg-accent', o.value === value && 'font-semibold')}
              >
                <span>{o.label}</span>
                {o.count !== undefined && <span className="tabular-nums text-muted-foreground">{o.count}</span>}
              </li>
            ))}
          </ul>
          {!options.length && <p className="px-2 py-4 text-sm text-muted-foreground">No subject matches.</p>}
        </div>
      )}
    </div>
  )
}

export function ResultCount({ state, className }) {
  const { ready, results, isFiltered, clearFilters } = state
  return (
    <div className={cn('flex min-h-8 items-center gap-3 text-sm text-muted-foreground', className)}>
      <span role="status">{ready ? plural(results.length, 'paper') : 'Loading papers'}</span>
      {isFiltered && (
        <button type="button" onClick={clearFilters} className={cn('rounded font-medium text-primary hover:underline', focusRing)}>
          Clear filters
        </button>
      )}
    </div>
  )
}

// Loading, error and no-result states; renders children once there is something to show.
export function Results({ state, children }) {
  if (state.error) {
    return (
      <div className="rounded-lg border bg-card p-8 text-center">
        <p>The paper list did not load. Check your connection and try again.</p>
        <Button className="mt-4" onClick={state.retry}>Try again</Button>
      </div>
    )
  }
  if (!state.ready) {
    return (
      <div aria-hidden="true" className="space-y-2">
        {Array.from({ length: 10 }, (_, i) => <div key={i} className="h-14 animate-pulse rounded-md bg-muted" />)}
      </div>
    )
  }
  if (!state.results.length) {
    return (
      <div className="rounded-lg border bg-card p-8 text-center">
        <p>No papers match these filters.</p>
        <Button variant="outline" className="mt-4" onClick={state.clearFilters}>Clear filters</Button>
      </div>
    )
  }
  return children
}

export const paperMeta = (p) => [p.code, p.year === 'Undated' ? 'Year unknown' : p.year, p.detail].filter(Boolean).join(' · ')

export function PaperLinks({ paper }) {
  const link = cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5 bg-card px-2.5')
  return (
    <>
      <a href={paper.openUrl} onClick={() => paperEvent('drive_open', paper)} target="_blank" rel="noopener noreferrer" className={link} aria-label="Open paper in Google Drive">
        <ExternalLink className="h-4 w-4" aria-hidden="true" /> Open
      </a>
      <a href={paper.downloadUrl} onClick={() => paperEvent('download_click', paper)} target="_blank" rel="noopener noreferrer" className={link} aria-label="Download PDF">
        <Download className="h-4 w-4" aria-hidden="true" /> <span className="hidden sm:inline">Download</span>
      </a>
    </>
  )
}

export { PdfFrame }

// Title bar + PDF. `list` enables previous/next; `back` shows a back button instead of a close cross.
export function PaperReader({ paper, list, onOpen, onClose, back, className, children }) {
  const i = list ? list.indexOf(paper) : -1
  const step = (d) => list[i + d] && onOpen(list[i + d])
  return (
    <div className={cn('flex min-h-0 flex-col bg-card', className)}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b p-3">
        {back && (
          <Button variant="ghost" size="sm" onClick={onClose} className="gap-1.5 px-2">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {back}
          </Button>
        )}
        <div className="min-w-0 flex-1 basis-48">
          <h2 className="truncate font-semibold" title={paper.name}>{paper.subject}</h2>
          <p className="mt-0.5 flex items-center gap-2 text-sm text-muted-foreground">
            <ExamBadge exam={paper.exam} /> <span className="truncate">{paperMeta(paper)}</span>
          </p>
        </div>
        <div className="flex w-full items-center gap-1.5 sm:w-auto">
          {i >= 0 && (
            <>
              <Button variant="ghost" size="sm" className="px-2" aria-label="Previous paper" disabled={i === 0} onClick={() => step(-1)}>
                <ChevronLeft className="h-5 w-5" />
              </Button>
              <Button variant="ghost" size="sm" className="px-2" aria-label="Next paper" disabled={i === list.length - 1} onClick={() => step(1)}>
                <ChevronRight className="h-5 w-5" />
              </Button>
            </>
          )}
          <PaperLinks paper={paper} />
          {onClose && !back && (
            <Button variant="ghost" size="sm" className="ml-auto px-2" aria-label="Close preview" onClick={onClose}>
              <X className="h-5 w-5" />
            </Button>
          )}
        </div>
      </div>
      {children}
      <PdfFrame paper={paper} className="min-h-0 flex-1" />
    </div>
  )
}

// Native modal dialog: focus trap, Escape and inert background come from the browser.
export function Overlay({ label, onClose, className, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el.open) el.showModal()
    const { overflow } = document.documentElement.style
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = overflow
      el.close()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      className={cn('m-0 h-[100dvh] max-h-none w-screen max-w-none overflow-hidden bg-card p-0 text-foreground backdrop:bg-black/60', className)}
    >
      {children}
    </dialog>
  )
}
