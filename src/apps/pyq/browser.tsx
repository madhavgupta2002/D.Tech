"use client";

import { track, useCatalogSearch } from "@/lib/analytics";
import { useState } from "react";
import { SubjectList } from "@/apps/pyq/components/subject-list";
import { PDFViewer } from "@/apps/pyq/components/pdf-viewer";
import { SearchBar, type Department } from "@/apps/pyq/components/search-bar";
import { subjectsData, labData } from "@/apps/pyq/lib/data";
import { GroupedSubjects } from "@/apps/pyq/lib/types";
import { BookOpen, Beaker, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Sticky SiteHeader is 56px (h-14); panel heights subtract it plus page chrome.
const PANEL_HEIGHT = "md:h-[calc(100vh-56px-2rem)]";

// One browser for both /pyq (solutions) and /lab-manuals.
export function Browser({ mode }: { mode: "pyq" | "lab" }) {
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentDepartment, setCurrentDepartment] = useState<Department>("all");
  const activeTab = mode;

  const handleSelect = (code: string) => {
    track("resource_open", { resource_type: mode === "lab" ? "lab_manual" : "solution", subject_code: code, semester: data[code].semester });
    setSelectedSubject(code);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const data = activeTab === "pyq" ? subjectsData : labData;
  const filteredAndGroupedSubjects = Object.entries(data).reduce((acc, [code, d]) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = d.name.toLowerCase().includes(q) || code.toLowerCase().includes(q);
    const matchesDepartment =
      currentDepartment === "all" ||
      (currentDepartment === "cs" && code.startsWith("CO")) ||
      (currentDepartment === "others" && !code.startsWith("CO"));
    if (matchesSearch && matchesDepartment) {
      const sem = d.semester;
      if (!acc[sem]) acc[sem] = [];
      acc[sem].push({ code, ...d });
      acc[sem].sort((a, b) => a.code.localeCompare(b.code));
    }
    return acc;
  }, {} as GroupedSubjects);

  useCatalogSearch(mode === "lab" ? "lab_manual" : "solution", searchQuery, Object.values(filteredAndGroupedSubjects).flat().length, { department: currentDepartment });
  const selectedSubjectData = selectedSubject ? data[selectedSubject] : null;
  const hasSelection = Boolean(selectedSubject && selectedSubjectData);

  return (
    <div className="mx-auto max-w-7xl px-4 py-4">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <BookOpen className="h-6 w-6 text-primary" aria-hidden="true" />
          <h1 className="text-xl font-bold sm:text-2xl">{mode === "pyq" ? "DTU PYQ Solutions" : "DTU Lab Manuals"}</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:grid-cols-[450px_minmax(0,1fr)]">
        <section
          aria-label="Subjects"
          className={cn(
            "flex min-w-0 flex-col rounded-lg border bg-card p-4",
            PANEL_HEIGHT,
            hasSelection && "hidden md:flex"
          )}
        >
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            department={currentDepartment}
            onDepartmentChange={setCurrentDepartment}
          />
          <div className="mt-4 min-h-0 flex-1 max-md:h-[60vh]">
            <SubjectList
              groupedSubjects={filteredAndGroupedSubjects}
              selectedSubject={selectedSubject}
              onSubjectSelect={handleSelect}
              type={activeTab}
            />
          </div>
        </section>

        <section
          aria-label="Viewer"
          className={cn(
            "min-w-0 flex-col rounded-lg border bg-card p-4",
            PANEL_HEIGHT,
            hasSelection ? "flex h-[calc(100vh-56px-2rem)]" : "hidden md:flex"
          )}
        >
          {hasSelection && (
            <Button
              variant="outline"
              size="sm"
              className="mb-3 self-start md:hidden"
              onClick={() => setSelectedSubject(null)}
            >
              <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
              Back to list
            </Button>
          )}
          <div className="mx-auto h-full min-h-0 w-full max-w-[800px] flex-1">
            {selectedSubject && selectedSubjectData ? (
              <PDFViewer subject={{ code: selectedSubject, ...selectedSubjectData }} type={activeTab} />
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-muted-foreground">
                {activeTab === "pyq" ? (
                  <BookOpen className="mb-6 h-24 w-24 opacity-50" aria-hidden="true" />
                ) : (
                  <Beaker className="mb-6 h-24 w-24 opacity-50" aria-hidden="true" />
                )}
                <p className="text-xl">Select a {activeTab === "pyq" ? "subject" : "lab manual"} to view</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
