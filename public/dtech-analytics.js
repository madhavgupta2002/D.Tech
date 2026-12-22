// One tag for both Next.js routers and standalone Subject Analysis pages.
(() => {
  if (window.dtechTrack) return
  const id = 'G-V1LK36Z65D'
  window.dataLayer = window.dataLayer || []
  function gtag() { window.dataLayer.push(arguments) }
  window.gtag = gtag
  const page = () => location.origin + location.pathname
  const ref = document.referrer ? document.referrer.split(/[?#]/)[0] : ''
  gtag('js', new Date())
  gtag('set', { page_location: page(), page_referrer: ref })
  gtag('config', id, { send_page_view: false })
  let previous = ''
  function navigate() {
    const url = page()
    if (url === previous) return
    const info = { page_location: url, page_referrer: previous || ref, page_title: document.title }
    gtag('set', info)
    gtag('event', 'page_view', info)
    previous = url
  }
  window.addEventListener('dtech:navigation', navigate)
  navigate()
  window.dtechTrack = (name, params) => {
    gtag('event', name, { ...params, page_location: page(), send_to: id })
  }
  for (const [event, params] of window.dtechQueue || []) window.dtechTrack(event, params)
  window.dtechQueue = []
  const actions = {
    '/datesheet': { addRollButton: 'generate', print: 'print', addRowButton: 'add_row' },
    '/result': { submit: 'show_result' }
  }
  document.addEventListener('click', event => {
    const el = event.target.closest?.('a,button')
    if (!el || el.disabled) return
    const path = location.pathname
    const action = el.dataset.action || actions[path]?.[el.id]
    if (typeof action === 'string') window.dtechTrack('tool_action', { action })
    if (el.dataset.tool) window.dtechTrack('archive_select', { tool_name: el.dataset.tool })
    if (path === '/PYQSolutions' && el.hostname === 'drive.google.com') {
      const code = el.querySelector('span')?.textContent?.trim()
      if (/^[A-Z]{2,6}\d{1,4}$/.test(code)) window.dtechTrack('resource_open', { resource_type: 'solution', subject_code: code })
    }
    if (el.origin === location.origin && (path === '/' || el.closest('header'))) {
      window.dtechTrack('navigation_click', { destination: el.pathname, placement: el.closest('header') ? 'header' : 'home' })
    }
    if (el.closest('header')) {
      if (el.href?.startsWith('https://www.linkedin.com/')) window.dtechTrack('linkedin_click', {})
      if (el.href?.startsWith('mailto:')) window.dtechTrack('report_bug_click', {})
    }
    if (path.startsWith('/subject-analysis/')) {
      if (el.dataset.coe) window.dtechTrack('analysis_filter', { department: el.dataset.coe === 'true' ? 'coe' : 'other' })
      if (el.pathname?.startsWith('/subject-analysis/')) window.dtechTrack('analysis_select', { destination: el.pathname })
    }
  }, true)
  const tag = document.createElement('script')
  tag.async = true
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id
  document.head.appendChild(tag)
})()
