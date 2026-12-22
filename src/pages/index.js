import Head from 'next/head'
import Link from 'next/link'
import { Archive, ArrowRight, Beaker, BookOpen, FileText } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const cardClass = 'flex h-full flex-col rounded-lg border bg-card p-6 text-card-foreground shadow-sm'
const linkCardClass = cn(cardClass, 'transition-colors hover:border-primary/50 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring')

function CardText({ icon: Icon, title, children }) {
  return (
    <>
      <span className="flex h-10 w-10 items-center justify-center rounded-md bg-secondary text-secondary-foreground">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="mt-4 block text-lg font-semibold">{title}</span>
      <span className="mt-1 block flex-1 text-sm text-muted-foreground">{children}</span>
    </>
  )
}

export default function Home() {
  return (
    <>
      <Head>
        <title>D.Tech – Tools for DTU students</title>
        <meta name="description" content="Previous year question papers, solutions and lab manuals for Delhi Technological University students." />
      </Head>

      <section className="border-b bg-gradient-to-b from-brand/20 via-brand/5 to-background">
        <div className="mx-auto max-w-7xl px-4 py-14 text-center sm:py-20">
          <p className="mb-3 inline-flex rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            For Delhi Technological University students
          </p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            <span className="text-primary">D.</span>Tech
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
            Previous year question papers, solutions and lab manuals.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10" aria-labelledby="tools-heading">
        <h2 id="tools-heading" className="sr-only">Tools</h2>
        <ul className="grid gap-4 md:grid-cols-3">
          <li className={cardClass}>
            <CardText icon={FileText} title="PYQ">Previous year question papers and their solutions.</CardText>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link href="/question-papers" className={cn(buttonVariants(), 'gap-2')}>
                <FileText className="h-4 w-4" aria-hidden="true" /> Papers
              </Link>
              <Link href="/pyq" className={cn(buttonVariants({ variant: 'outline' }), 'gap-2')}>
                <BookOpen className="h-4 w-4" aria-hidden="true" /> Solutions
              </Link>
            </div>
          </li>
          <li>
            <Link href="/lab-manuals" className={linkCardClass}>
              <CardText icon={Beaker} title="Lab Manuals">Lab manuals, semester by semester.</CardText>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary">Open <ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
            </Link>
          </li>
          <li>
            <Link href="/archive" className={linkCardClass}>
              <CardText icon={Archive} title="Archive">Older tools: datesheet, results, timetable, subject analysis and more.</CardText>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary">Open <ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
            </Link>
          </li>
        </ul>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-12">
        <img
          src="/assets/img/bg.webp"
          alt="Illustration of the Delhi Technological University campus"
          className="w-full rounded-lg border object-cover"
          width={1920}
          height={432}
          loading="lazy"
          decoding="async"
        />
      </section>
    </>
  )
}
