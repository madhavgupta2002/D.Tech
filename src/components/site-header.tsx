"use client";

import * as React from "react";
import Link from "next/link";
import { Bug, ChevronDown, Linkedin, Menu, X } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

type NavItem = { label: string; href: string };

const PYQ_ITEMS: NavItem[] = [
  { label: "Question Papers", href: "/question-papers" },
  { label: "Solutions", href: "/pyq" },
];
const NAV_ITEMS: NavItem[] = [
  { label: "Lab Manuals", href: "/lab-manuals" },
  { label: "Archive", href: "/archive" },
];

function NavLink({ item, className, onClick }: { item: NavItem; className?: string; onClick?: () => void }) {
  return (
    <Link href={item.href} className={className} onClick={onClick}>
      {item.label}
    </Link>
  );
}

// "PYQ" button with Papers and Solutions inside it.
function PyqMenu({ className }: { className: string }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div
      className="relative"
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOpen(false)}
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      <button type="button" className={cn(className, "inline-flex items-center gap-1")} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        PYQ <ChevronDown className="h-4 w-4" aria-hidden="true" />
      </button>
      {open && (
        <div className="absolute left-0 top-full z-50 mt-1 w-48 rounded-md border bg-popover p-1 shadow-lg">
          {PYQ_ITEMS.map((item) => (
            <NavLink key={item.href} item={item} className={cn(className, "block")} onClick={() => setOpen(false)} />
          ))}
        </div>
      )}
    </div>
  );
}

export function SiteHeader() {
  const [open, setOpen] = React.useState(false);
  const linkClass =
    "rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground";

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-1 px-2 sm:gap-4 sm:px-4">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
          <span className="rounded-md bg-brand px-1.5 py-0.5 text-sm font-extrabold text-white">D.</span>
          <span>Tech</span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          <PyqMenu className={linkClass} />
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.href} item={item} className={linkClass} />
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <a href="mailto:madhavgupta_co21a5_07@dtu.ac.in" aria-label="Report a bug" title="Report a bug"
            className="hidden h-10 w-10 items-center justify-center rounded-md hover:bg-accent sm:inline-flex">
            <Bug className="h-4 w-4" aria-hidden="true" />
          </a>
          <ThemeToggle />
          <a href="https://www.linkedin.com/in/madhavgupta2002/" target="_blank" rel="noopener noreferrer"
            aria-label="Madhav Gupta on LinkedIn"
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md bg-primary px-2 text-xs font-medium text-primary-foreground hover:bg-primary/90 sm:px-3 sm:text-sm">
            Madhav Gupta <Linkedin className="h-4 w-4" aria-hidden="true" />
          </a>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md hover:bg-accent lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav aria-label="Main" className="border-t border-border/60 px-4 py-2 lg:hidden">
          {PYQ_ITEMS.map((item) => (
            <NavLink key={item.href} item={{ ...item, label: `PYQ ${item.label}` }} className={cn(linkClass, "block")} onClick={() => setOpen(false)} />
          ))}
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.href} item={item} className={cn(linkClass, "block")} onClick={() => setOpen(false)} />
          ))}
          <a href="mailto:madhavgupta_co21a5_07@dtu.ac.in" className={cn(linkClass, "block")}>Report a bug</a>
        </nav>
      )}
    </header>
  );
}
