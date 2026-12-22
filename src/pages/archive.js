import Head from 'next/head'
import Link from 'next/link'
import { ArrowUpRight, BarChart3, BriefcaseBusiness, CalendarClock, CalendarDays, GraduationCap, NotebookPen, PieChart, ScrollText } from 'lucide-react'

// Older tools. `data` says which year's data each one holds.
// kind: 'internal' -> next/link, 'static' -> full page load (public/), 'external' -> new tab
const TOOLS = [
  { title: 'DateSheet Generator', description: 'Your exam datesheet from your roll number.', data: 'Nov–Dec 2024', note: 'B.Tech odd semester end exams, 2024-25', href: '/datesheet', kind: 'internal', icon: CalendarDays },
  { title: 'Time Table Generator', description: 'Build your weekly class timetable.', data: '2024–25', note: 'Registrations of the 2K21 and 2K22 batches', href: '/timetable', kind: 'internal', icon: CalendarClock },
  { title: 'Result Analysis', description: 'Semester GPAs, CGPA and branch rank.', data: '2021–2024', note: '2K21 B.Tech, semesters 1 to 7', href: '/result', kind: 'internal', icon: BarChart3 },
  { title: 'Subject Analysis', description: 'Subjects, credits and grading trends.', data: '2022–2024', note: 'Registration analysis and simulators', href: '/subject-analysis/index.html', kind: 'static', icon: PieChart },
  { title: 'B.Tech Breakdown', description: 'Course structure for every semester.', href: 'https://drive.google.com/file/d/1oSqkmZ7rm2rhgYIwzL_0X5srzW0DxCz4/view?usp=drive_link', kind: 'external', icon: GraduationCap },
  { title: 'Placement Stats', description: 'Company-wise placement and package data.', href: 'https://dtu-tnp.vercel.app/', kind: 'external', icon: BriefcaseBusiness },
  { title: 'MOOC Practice', description: 'Practice quizzes for SWAYAM / NPTEL courses.', href: 'https://swayam-quiz.vercel.app/', kind: 'external', icon: NotebookPen },
  { title: 'Internship Training Diary', description: 'Template for the internship training diary.', href: 'https://drive.google.com/file/d/1w5b1Pa4UN9y1WbsbFsKpHny0ouu_jO8F/view?usp=drive_link', kind: 'external', icon: ScrollText },
]

const cardClass =
  'flex h-full items-start gap-4 rounded-lg border bg-card p-5 text-card-foreground shadow-sm transition-colors hover:border-primary/50 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

function ToolCard({ tool }) {
  const Icon = tool.icon
  const body = (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 font-semibold">
          {tool.title}
          {tool.kind === 'external' && <ArrowUpRight className="h-4 w-4 text-muted-foreground" aria-label="(opens in new tab)" />}
        </span>
        <span className="mt-1 block text-sm text-muted-foreground">{tool.description}</span>
        <span className="mt-3 inline-block rounded bg-muted px-2 py-0.5 text-xs font-medium">{tool.data ? `Data: ${tool.data}` : 'Year not stated'}</span>
        {tool.note && <span className="mt-1 block text-xs text-muted-foreground">{tool.note}</span>}
      </span>
    </>
  )
  if (tool.kind === 'internal') return <Link data-tool={tool.title} href={tool.href} className={cardClass}>{body}</Link>
  if (tool.kind === 'static') return <a data-tool={tool.title} href={tool.href} className={cardClass}>{body}</a>
  return <a data-tool={tool.title} href={tool.href} target="_blank" rel="noopener noreferrer" className={cardClass}>{body}</a>
}

export default function ArchivePage() {
  return (
    <>
      <Head>
        <title>Archive | D.Tech</title>
        <meta name="description" content="Older D.Tech tools, with the year of the data each one holds." />
      </Head>
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-10">
        <header>
          <h1 className="text-3xl font-bold tracking-tight">Archive</h1>
          <p className="mt-2 text-muted-foreground">Older tools. Their data is not updated, so check the year on each one.</p>
        </header>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((tool) => (
            <li key={tool.title}><ToolCard tool={tool} /></li>
          ))}
        </ul>
      </div>
    </>
  )
}
