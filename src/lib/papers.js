// Shared parsing, filtering and search for the Question Papers designs (src/pages/designs/*).
// Pure functions with no React or DOM, so they can be checked with plain node.

const BRANCH_PREFIXES = {
  'Computer Engg': 'CO COE CS CSE COSE COEC AI DSC DCS',
  'Information Technology': 'IT ITY ITX ISY CY',
  'Software Engg': 'SE SW SWE',
  'Electronics & Comm': 'EC VLS SPD CEC CEEC MOC ENCO',
  Electrical: 'EE EL CEE CEEE C&I PES PSY EEEL',
  Mechanical: 'ME MEPE THE CAD CME CEME PRD',
  'Production & Industrial': 'PE IEM',
  Automobile: 'AE',
  Civil: 'CE CCE STE GTE HWE GEO RGEO GE',
  Environmental: 'EN ENE',
  Biotechnology: 'BT BIO IBT',
  'Engineering Physics': 'EP NST MST',
  'Maths & Computing': 'MC',
  'Chemical & Polymer': 'CH PT PTE RPTE ACPT CDN',
  'Applied Sciences': 'MA AM AP AC APAC',
  BSMS: 'IMSHU IMSMA IMSPH IMSBT',
  'Humanities & Management': 'HU HUM MG CMG CHU BA SM',
  Electives: 'FEC VAC AEC',
  Design: 'DD',
}

const PREFIX_TO_BRANCH = {}
for (const [branch, prefixes] of Object.entries(BRANCH_PREFIXES)) {
  for (const p of prefixes.split(' ')) PREFIX_TO_BRANCH[p] = branch
}

export const BRANCHES = [...Object.keys(BRANCH_PREFIXES), 'Other']
export const EXAMS = ['Mid', 'End', 'Supp', 'CT', 'Quiz', 'Practical', 'Other']
export const EXAM_LABELS = {
  Mid: 'Mid sem',
  End: 'End sem',
  Supp: 'Supplementary',
  CT: 'Class test',
  Quiz: 'Quiz',
  Practical: 'Practical',
  Other: 'Other tests',
}
export const UNDATED = 'Undated'
export const NO_CODE = 'Unidentified'
export const EMPTY_FILTERS = { q: '', code: '', subject: '', branch: '', year: '', exam: '' }
export const FACETS = ['code', 'subject', 'branch', 'year', 'exam']

const CODE_RE = /^(C&I|[A-Z]+)\d+[A-Za-z]*$/
const YEAR_RE = /\b((?:19|20)\d{2}|Undated)\b/
const EXAM_RE = /\b(Mid|End|Supp|CT|Quiz|Practical)\b/

export function branchOf(code) {
  const prefix = (code || '').match(/^[^\d]+/)
  return (prefix && PREFIX_TO_BRANCH[prefix[0]]) || 'Other'
}

const words = (s) => s.toLowerCase().split(/[^a-z0-9&+]+/).filter(Boolean)

export function parsePaper({ Subject, Name, URL }) {
  const base = Name.replace(/\.pdf$/i, '').trim()
  const first = base.split(/\s+/)[0]
  const code = CODE_RE.test(first) ? first : ''
  const yearMatch = base.match(YEAR_RE)
  const year = yearMatch ? yearMatch[1] : UNDATED
  const beforeYear = yearMatch ? base.slice(0, yearMatch.index).trim() : base
  const afterYear = yearMatch ? base.slice(yearMatch.index + year.length).trim() : ''

  // The exam follows the year; a few unidentified papers have it before ("... Mid 2025 - Headerless").
  const examMatch = afterYear.match(EXAM_RE) || beforeYear.match(new RegExp(EXAM_RE.source + '$'))
  const exam = examMatch ? examMatch[1] : 'Other'
  // Everything the exam and year do not already say: month, paper set, "(Old)", "Partial"...
  const detail = afterYear.replace(EXAM_RE, '').replace(/^\s*-\s*/, '').replace(/\s+/g, ' ').trim()
  const abbr = code ? beforeYear.slice(code.length).trim() : ''
  const id = (URL.match(/\/d\/([\w-]+)/) || [])[1] || URL

  return {
    id,
    subject: Subject,
    name: base,
    code,
    key: code || NO_CODE,
    abbr,
    year,
    exam,
    detail,
    branch: branchOf(code),
    previewUrl: URL,
    openUrl: `https://drive.google.com/file/d/${id}/view`,
    downloadUrl: `https://drive.usercontent.google.com/download?id=${id}&export=download`,
    // Search fields. Unidentified papers have no code, so their file name is searched too.
    _code: code.toLowerCase(),
    _abbr: words(abbr).join(''),
    _words: words(code ? `${Subject} ${abbr}` : `${Subject} ${beforeYear}`),
  }
}

const yearRank = (y) => (y === UNDATED ? 0 : Number(y))
const examRank = Object.fromEntries(EXAMS.map((e, i) => [e, i]))

export function compareNewest(a, b) {
  return (
    yearRank(b.year) - yearRank(a.year) ||
    a.subject.localeCompare(b.subject) ||
    examRank[a.exam] - examRank[b.exam] ||
    a.name.localeCompare(b.name)
  )
}

export function parseAll(drive) {
  return drive.map(parsePaper).sort(compareNewest)
}

const ROMAN = { 1: 'i', 2: 'ii', 3: 'iii', 4: 'iv' }

// Every token must match. Word starts and codes beat matches in the middle of a word.
function scoreToken(p, t) {
  if (p._code === t || p._abbr === t) return 8
  if (p._code.startsWith(t)) return 5
  if (p._words.includes(t) || (ROMAN[t] && p._words.includes(ROMAN[t]))) return 4
  if (p._words.some((w) => w.startsWith(t))) return 3
  if (t.length >= 3 && (p._code.includes(t) || p._words.some((w) => w.includes(t)))) return 1
  return 0
}

export function tokenize(q) {
  // "CO 101" is the same as "CO101".
  return words(q.replace(/\b([a-z]{2,5}|c&i)[\s-]+(\d{3,4})\b/gi, (m, a, n) => (/^(19|20)\d\d$/.test(n) ? m : a + n)))
}

export function scorePaper(p, tokens) {
  let total = 0
  for (const t of tokens) {
    const s = scoreToken(p, t)
    if (!s) return 0
    total += s
  }
  return total
}

// The code facet filters on `key`, so papers without a code can still be picked.
const FIELD = (f) => (f === 'code' ? 'key' : f)

// Filters the papers and counts each facet's options with every *other* filter applied,
// so an option's count is what the user gets by choosing it.
export function filterPapers(papers, filters) {
  const tokens = tokenize(filters.q)
  const counts = { code: {}, subject: {}, branch: {}, year: {}, exam: {} }
  const scored = []
  for (const p of papers) {
    let score = 0
    if (tokens.length && !(score = scorePaper(p, tokens))) continue
    let misses = 0
    let missed = ''
    for (const f of FACETS) {
      if (filters[f] && p[FIELD(f)] !== filters[f]) {
        misses++
        missed = f
      }
    }
    if (misses > 1) continue
    for (const f of FACETS) {
      if (misses === 0 || missed === f) counts[f][p[FIELD(f)]] = (counts[f][p[FIELD(f)]] || 0) + 1
    }
    if (misses === 0) scored.push([score, p])
  }
  // Array.prototype.sort is stable, so equal scores keep newest-first order.
  if (tokens.length) scored.sort((a, b) => b[0] - a[0])
  return { results: scored.map((s) => s[1]), counts }
}

const ORDER = {
  code: (a, b) => a.localeCompare(b),
  subject: (a, b) => a.localeCompare(b),
  branch: (a, b) => BRANCHES.indexOf(a) - BRANCHES.indexOf(b),
  year: (a, b) => yearRank(b) - yearRank(a),
  exam: (a, b) => examRank[a] - examRank[b],
}

// [{ value, label, count }] for options with results; the selected one stays even at zero.
export function facetOptions(facet, counts, selected) {
  const map = counts[facet]
  const values = Object.keys(map)
  if (selected && !map[selected]) values.push(selected)
  return values
    .sort(ORDER[facet])
    .map((value) => ({ value, label: facet === 'exam' ? EXAM_LABELS[value] || value : value, count: map[value] || 0 }))
}

export function groupBy(papers, key) {
  const map = new Map()
  for (const p of papers) {
    if (!map.has(p[key])) map.set(p[key], [])
    map.get(p[key]).push(p)
  }
  return [...map].map(([name, items]) => ({ name, papers: items }))
}

export const codesOf = (papers) => [...new Set(papers.map((p) => p.code).filter(Boolean))]

const EXAM_WORDS = {
  mid: 'Mid', mids: 'Mid', midsem: 'Mid', midterm: 'Mid',
  end: 'End', ends: 'End', endsem: 'End', endterm: 'End',
  supp: 'Supp', supply: 'Supp', supplementary: 'Supp',
  ct: 'CT', quiz: 'Quiz', practical: 'Practical',
}

// Pulls year and exam words out of a typed query: "dbms end 2023" -> { q: 'dbms', exam: 'End', year: '2023' }.
// Only takes finished words (followed by a space) unless `final` is set, so typing "end" towards "endocrine" is safe.
export function extractFilters(text, final) {
  const found = {}
  const q = text
    .replace(/(\S+)(\s+|$)/g, (m, word, gap) => {
      if (!gap && !final) return m
      const w = word.toLowerCase()
      if (/^(200\d|201\d|202\d)$/.test(w) && !found.year) {
        found.year = w
        return ''
      }
      if (Object.hasOwn(EXAM_WORDS, w) && !found.exam) {
        found.exam = EXAM_WORDS[w]
        return ''
      }
      return m
    })
  // "end sem": the leftover "sem"/"term" carries no meaning once the exam is taken.
  const rest = found.exam ? q.replace(/(^|\s)(sem|term)(?=\s|$)/gi, ' ') : q
  return { q: rest.replace(/\s+/g, ' ').trimStart(), found }
}

export function toParams(filters, paperId) {
  const params = new URLSearchParams()
  for (const k of ['q', ...FACETS]) if (filters[k]) params.set(k, filters[k])
  if (paperId) params.set('paper', paperId)
  return params.toString()
}

export function fromParams(search) {
  const params = new URLSearchParams(search)
  const filters = { ...EMPTY_FILTERS }
  for (const k of Object.keys(filters)) filters[k] = params.get(k) || ''
  return { filters, paperId: params.get('paper') || '' }
}

// code -> subject name(s). A few codes were reused for a second subject.
export function codeNames(papers) {
  const map = {}
  for (const p of papers) {
    const names = (map[p.key] = map[p.key] || [])
    if (!names.includes(p.subject)) names.push(p.subject)
  }
  return Object.fromEntries(Object.entries(map).map(([k, v]) => [k, v.sort().join(' / ')]))
}

// Subject codes to recommend while typing: best match first, then the ones with most papers.
export function suggestCodes(papers, q, limit = 8) {
  const tokens = tokenize(extractFilters(q, true).q)
  if (!tokens.length) return []
  const found = new Map()
  for (const p of papers) {
    const score = scorePaper(p, tokens)
    if (!score) continue
    const s = found.get(p.key) || { code: p.key, score: 0, count: 0 }
    s.score = Math.max(s.score, score)
    s.count++
    found.set(p.key, s)
  }
  return [...found.values()].sort((a, b) => b.score - a.score || b.count - a.count || a.code.localeCompare(b.code)).slice(0, limit)
}
