import { paperEvent, useCatalogSearch } from '@/lib/analytics'
import Head from 'next/head'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { FileText, X } from 'lucide-react'
import { FilterSelect, Overlay, PaperReader, ResultCount, Results, SearchInput, SubjectPicker, examStyle, focusRing, plural } from '@/components/designs/shared'
import { useMediaQuery, useProgressive, usePapers } from '@/components/designs/use-papers'
import { EXAM_LABELS, FACETS, UNDATED, codeNames, extractFilters, facetOptions, groupBy, suggestCodes } from '@/lib/papers'
import { cn } from '@/lib/utils'

// Search and filters on the left, the chosen PDF on the right (full screen on phones).
const interpret = (filters) => {
  const { q, found } = extractFilters(filters.q, true)
  return { ...filters, q, ...found }
}

// Search box that recommends subject codes while typing. Years and exam words ("dbms end 2023") become filters.
function SearchBox({ state, names }) {
  const { filters, setFilters, papers } = state
  const [open, setOpen] = useState(false)
  const [cursor, setCursor] = useState(-1)
  const id = useId()
  const suggestions = useMemo(() => (open ? suggestCodes(papers || [], filters.q) : []), [open, papers, filters.q])
  const shown = suggestions.length > 0

  const choose = (s) => {
    const { found } = extractFilters(filters.q, true)
    setFilters({ q: '', code: s.code, ...found })
    setOpen(false)
  }
  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setOpen(true)
      setCursor((c) => Math.max(-1, Math.min(suggestions.length - 1, c + (e.key === 'ArrowDown' ? 1 : -1))))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (shown && suggestions[cursor]) return choose(suggestions[cursor])
      const { q, found } = extractFilters(filters.q, true)
      setFilters({ q, ...found })
      setOpen(false)
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className="relative" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <SearchInput
        value={filters.q}
        onChange={(q) => {
          setFilters({ q })
          setOpen(true)
          setCursor(-1)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder="Search subject or code, e.g. dbms end 2023"
        inputClassName="h-12 rounded-lg"
        role="combobox"
        aria-expanded={shown}
        aria-controls={id}
        aria-activedescendant={shown && cursor >= 0 ? `${id}-${cursor}` : undefined}
      />
      {shown && (
        <ul id={id} role="listbox" aria-label="Recommended subjects" className="absolute inset-x-0 top-full z-40 mt-1 max-h-80 overflow-y-auto rounded-lg border bg-popover p-1 text-sm text-popover-foreground shadow-lg">
          {suggestions.map((s, i) => (
            <li
              key={s.code}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === cursor}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(s)}
              className={cn('flex cursor-pointer items-start gap-3 rounded px-2 py-2 hover:bg-accent', i === cursor && 'bg-accent')}
            >
              <span className="w-20 shrink-0 font-semibold">{s.code}</span>
              <span className="min-w-0 flex-1">{names[s.code]}</span>
              <span className="shrink-0 tabular-nums text-muted-foreground">{s.count}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// Small toggle buttons for branch; clicking the selected one clears it.
const SHORT_BRANCH = {
  'Computer Engg': 'COE',
  'Information Technology': 'IT',
  'Software Engg': 'SE',
  'Electronics & Comm': 'ECE',
  Electrical: 'EE',
  Mechanical: 'ME',
  'Production & Industrial': 'PIE',
  Automobile: 'Auto',
  Civil: 'Civil',
  Environmental: 'ENE',
  Biotechnology: 'BT',
  'Engineering Physics': 'EP',
  'Maths & Computing': 'MCE',
  'Chemical & Polymer': 'Chem',
  'Applied Sciences': 'Maths/Phy/Chem',
  BSMS: 'BSMS',
  'Humanities & Management': 'Humanities',
  Electives: 'Electives',
  Design: 'Design',
  Other: 'Other',
}

function BranchButtons({ state }) {
  const { active, counts, setFilters } = state
  const chip = (on) => cn('h-7 rounded-md border px-2 text-xs font-medium', focusRing, on ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-accent')
  return (
    <div role="group" aria-label="Branch" className="flex flex-wrap gap-1.5">
      <button type="button" aria-pressed={!active.branch} onClick={() => setFilters({ branch: '' })} className={chip(!active.branch)}>
        All
      </button>
      {facetOptions('branch', counts, active.branch).map((o) => {
        const on = active.branch === o.value
        return (
          <button key={o.value} type="button" aria-pressed={on} title={`${o.value}: ${plural(o.count, 'paper')}`} onClick={() => setFilters({ branch: on ? '' : o.value })} className={chip(on)}>
            {SHORT_BRANCH[o.value] || o.value}
          </button>
        )
      })}
    </div>
  )
}

// Papers per year as bars; click a bar to filter by that year.
function YearChart({ state }) {
  const { active, counts, setFilters } = state
  const options = facetOptions('year', counts, active.year).reverse()
  const max = Math.max(1, ...options.map((o) => o.count))
  return (
    // rtl on the scroller starts it at the newest years when they do not all fit
    <div className="shrink-0 overflow-x-auto rounded-lg border bg-card p-2" style={{ direction: 'rtl' }}>
      <div role="group" aria-label="Year" className="flex min-w-fit items-end gap-0.5" style={{ direction: 'ltr' }}>
        {options.map((o) => {
          const on = active.year === o.value
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              aria-label={`${o.value}, ${plural(o.count, 'paper')}`}
              title={`${o.value}: ${plural(o.count, 'paper')}`}
              onClick={() => setFilters({ year: on ? '' : o.value })}
              className={cn('group flex min-w-7 flex-1 flex-col items-center rounded px-0.5 text-[11px] tabular-nums hover:bg-accent', focusRing)}
            >
              <span className="flex h-12 w-full items-end">
                <span
                  className={cn('w-full rounded-t-sm', on || !active.year ? 'bg-primary' : 'bg-primary/30 group-hover:bg-primary/60')}
                  style={{ height: `${Math.max(4, (o.count / max) * 100)}%` }}
                />
              </span>
              <span className={cn('py-0.5', on ? 'font-bold text-foreground' : 'text-muted-foreground')}>
                {o.value === UNDATED ? '?' : `'${o.value.slice(2)}`}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

const PREVIEW = 12

function CodeGroup({ group, name, selected, onOpen }) {
  const [all, setAll] = useState(false)
  const extra = group.papers.length - PREVIEW
  const papers = all || group.papers.indexOf(selected) >= PREVIEW ? group.papers : group.papers.slice(0, PREVIEW)
  return (
    <li className="border-b p-3 last:border-b-0">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="min-w-0 text-sm">
          <span className="font-bold">{group.name}</span> <span className="text-muted-foreground">{name}</span>
        </h2>
        <span className="shrink-0 text-xs text-muted-foreground">{plural(group.papers.length, 'paper')}</span>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {papers.map((p) => (
          <button
            key={p.id}
            type="button"
            title={p.name}
            aria-current={p === selected ? 'true' : undefined}
            onClick={() => onOpen(p)}
            className={cn('min-h-8 rounded-md px-2 py-1 text-left text-xs hover:ring-2 hover:ring-primary', focusRing, examStyle(p.exam), p === selected && 'ring-2 ring-primary')}
          >
            <span className="font-semibold">{p.year}</span> {p.exam === 'Other' ? '' : p.exam} <span className="opacity-80">{p.detail}</span>
          </button>
        ))}
      </div>
      {extra > 0 && (
        <button type="button" onClick={() => setAll(!all)} className={cn('mt-1.5 rounded text-xs font-medium text-primary hover:underline', focusRing)}>
          {all ? 'Show fewer' : `${extra} more`}
        </button>
      )}
    </li>
  )
}

export default function QuestionPapers() {
  const state = usePapers({ interpret })
  const { papers, filters, active, setFilters, results, paper, openPaper, closePaper } = state
  useCatalogSearch('paper', filters.q, results.length, {
    ...Object.fromEntries(FACETS.filter(f => active[f] && papers?.some(p => p[f] === active[f])).map(f => [f === 'code' ? 'subject_code' : f, active[f]]))
  }, state.ready)
  useEffect(() => {
    if (paper) paperEvent('resource_open', paper)
  }, [paper])
  const desktop = useMediaQuery('(min-width: 1024px)')
  const pane = useRef(null)
  const names = useMemo(() => codeNames(papers || []), [papers])
  // Count only papers matching the current search and filters.
  const groups = useMemo(() => {
    const g = groupBy(results, 'key')
    return g.sort((a, b) => b.papers.length - a.papers.length || a.name.localeCompare(b.name))
  }, [results])
  const ordered = useMemo(() => groups.flatMap((g) => g.papers), [groups])
  const { visible, sentinel, hasMore } = useProgressive(groups, 30)

  useEffect(() => {
    if (pane.current) pane.current.scrollTop = 0
  }, [results])

  // Dropping a filter that came from the search text also removes that word from the box.
  const removeChip = (facet) => {
    if (filters[facet]) return setFilters({ [facet]: '' })
    const { found } = extractFilters(filters.q, true)
    delete found[facet]
    setFilters({ q: active.q, ...found })
  }

  return (
    <>
      <Head>
        <title>DTU Question Papers</title>
        <meta name="description" content="Previous year question papers for Delhi Technological University semester exams." />
        <link rel="preload" href="/js/drive.js" as="script" />
      </Head>
      <div className="question-paper-grid grid gap-4 px-4 pt-4 lg:h-[calc(100dvh-3.5rem-1px)] lg:grid-rows-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(24rem,38vw)]">
        <div ref={pane} className="flex min-h-0 flex-col gap-2 lg:overflow-y-auto lg:pr-1">
          <h1 className="text-xl font-bold tracking-tight">Question Papers</h1>
          <SearchBox state={state} names={names} />
          <div className="grid grid-cols-2 gap-2">
            <SubjectPicker state={state} facet="code" />
            <FilterSelect facet="exam" state={state} />
          </div>
          <BranchButtons state={state} />
          {state.ready && <YearChart state={state} />}
          <div className="flex flex-wrap items-center gap-2">
            <ResultCount state={state} />
            {FACETS.filter((f) => active[f]).map((f) => (
              <button key={f} type="button" onClick={() => removeChip(f)} aria-label={`Remove ${f} filter ${active[f]}`} className={cn('inline-flex h-7 items-center gap-1 rounded-full bg-primary px-2.5 text-xs text-primary-foreground', focusRing)}>
                {f === 'exam' ? EXAM_LABELS[active[f]] || active[f] : active[f]} <X className="h-3 w-3" aria-hidden="true" />
              </button>
            ))}
          </div>
          <div className="shrink-0 rounded-lg border bg-card">
            <Results state={state}>
              <ul>
                {visible.map((g) => (
                  <CodeGroup key={g.name} group={g} name={names[g.name]} selected={paper} onOpen={openPaper} />
                ))}
              </ul>
              {hasMore && <div ref={sentinel} className="h-20" />}
            </Results>
          </div>
        </div>

        <section aria-label="Preview" className="hidden min-h-0 overflow-hidden rounded-lg border bg-card lg:flex">
          {paper && desktop ? (
            <PaperReader paper={paper} list={ordered} onOpen={openPaper} onClose={closePaper} className="flex-1" />
          ) : (
            <div className="m-auto max-w-xs p-6 text-center text-muted-foreground">
              <FileText className="mx-auto h-10 w-10" aria-hidden="true" />
              <p className="mt-3">Choose a paper to read it here.</p>
            </div>
          )}
        </section>
      </div>

      {paper && !desktop && state.ready && (
        <Overlay label={paper.name} onClose={closePaper} className="lg:hidden">
          <PaperReader paper={paper} list={ordered} onOpen={openPaper} onClose={closePaper} className="h-full" />
        </Overlay>
      )}
    </>
  )
}
