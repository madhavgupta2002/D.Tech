import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import { loadScripts } from '@/lib/load-scripts'
import { EMPTY_FILTERS, filterPapers, fromParams, parseAll, toParams } from '@/lib/papers'

let parsed = null // Kept across navigations between designs.

// Paper data, filter state and the open paper, mirrored in the URL (?q=&subject=&branch=&year=&exam=&paper=).
// `interpret` lets a design read filters out of the search text; it must be a stable function.
export function usePapers({ interpret } = {}) {
  const router = useRouter()
  const [papers, setPapers] = useState(parsed)
  const [error, setError] = useState(false)
  const [filters, setFiltersState] = useState(EMPTY_FILTERS)
  const [paperId, setPaperId] = useState('')

  const load = useCallback(() => {
    setError(false)
    loadScripts(['/js/drive.js'])
      .then(() => {
        parsed = parsed || parseAll(window.drive)
        setPapers(parsed)
      })
      .catch(() => setError(true))
  }, [])
  useEffect(load, [load])

  // URL sync. `written` is the query string we last wrote, so our own updates are not read back.
  const written = useRef(null)
  const timer = useRef(null)
  const openedFrom = useRef(null) // Query string of the history entry below the open paper.

  const write = useCallback(
    (nextFilters, nextPaper, method) => {
      clearTimeout(timer.current)
      const qs = toParams(nextFilters, nextPaper)
      written.current = qs
      router[method](router.pathname + (qs ? `?${qs}` : ''), undefined, { shallow: true, scroll: false })
    },
    [router]
  )

  useEffect(() => {
    if (!router.isReady) return
    const next = fromParams(router.asPath.split('#')[0].split('?')[1] || '')
    const qs = toParams(next.filters, next.paperId)
    if (qs === written.current) return
    const first = written.current === null
    clearTimeout(timer.current)
    written.current = qs
    if (!next.paperId) openedFrom.current = null
    setFiltersState(next.filters)
    setPaperId(next.paperId)
    // Marks the landing entry as shallow, so going back to it keeps the scroll position.
    if (first) write(next.filters, next.paperId, 'replace')
  }, [router.isReady, router.asPath, write])

  useEffect(() => () => clearTimeout(timer.current), [])

  const setFilters = useCallback(
    (patch) => {
      const next = { ...filters, ...patch }
      setFiltersState(next)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => write(next, paperId, 'replace'), 250)
    },
    [filters, paperId, write]
  )

  const openPaper = useCallback(
    (p) => {
      if (!paperId) openedFrom.current = toParams(filters)
      setPaperId(p.id)
      write(filters, p.id, paperId ? 'replace' : 'push')
    },
    [filters, paperId, write]
  )

  const closePaper = useCallback(() => {
    if (openedFrom.current === toParams(filters)) {
      // Drop the entry openPaper pushed, so Back never reopens a closed paper. The URL sync above clears the paper.
      openedFrom.current = null
      router.back()
    } else {
      setPaperId('')
      write(filters, '', 'replace')
    }
  }, [filters, router, write])

  const active = useMemo(() => (interpret ? interpret(filters) : filters), [filters, interpret])
  const deferred = useDeferredValue(active)
  const { results, counts } = useMemo(() => filterPapers(papers || [], deferred), [papers, deferred])
  const paper = useMemo(() => (paperId && papers?.find((p) => p.id === paperId)) || null, [papers, paperId])

  return {
    papers,
    ready: Boolean(papers),
    error,
    retry: load,
    total: papers?.length || 0,
    filters,
    active,
    setFilters,
    clearFilters: () => setFilters(EMPTY_FILTERS),
    isFiltered: Object.values(active).some(Boolean),
    results,
    counts,
    paper,
    openPaper,
    closePaper,
  }
}

export function useMediaQuery(query) {
  const [matches, setMatches] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const update = () => setMatches(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [query])
  return matches
}

// Renders long lists in steps: put `sentinel` after the list and slice it to `count`.
export function useProgressive(items, step) {
  const [state, setState] = useState({ items, count: step })
  const count = state.items === items ? state.count : step
  const [node, sentinel] = useState(null)
  const hasMore = count < items.length
  useEffect(() => {
    if (!node || !hasMore) return
    const io = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setState({ items, count: count + step }),
      { rootMargin: '800px' }
    )
    io.observe(node)
    return () => io.disconnect()
  }, [node, items, count, step, hasMore])
  return { visible: items.slice(0, count), sentinel, hasMore }
}
