import { useEffect, useRef } from "react";

type Params = Record<string, string | number>;
declare global {
  interface Window {
    dtechQueue?: [string, Params][];
    dtechTrack?: (event: string, data: Params) => void;
  }
}

export function track(event: string, data: Params) {
  if (typeof window === "undefined") return;
  if (window.dtechTrack) window.dtechTrack(event, data);
  else (window.dtechQueue ??= []).push([event, data]);
}

export function paperEvent(event: string, paper: {
  code: string; id: string; year: string; exam: string; branch: string
}, extra: Params = {}) {
  track(event, {
    resource_type: "paper", subject_code: paper.code || "unknown",
    paper_id: paper.id, exam_year: paper.year, exam_type: paper.exam,
    branch: paper.branch, ...extra
  });
}

// The query stays local. Report only settled searches and catalog filters.
export function useCatalogSearch(resource: string, query: string, count: number, filters: Params, ready = true) {
  const last = useRef("");
  const key = JSON.stringify(filters);
  const text = query.trim();
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      const params = JSON.parse(key);
      const filtered = Object.values(params).some(v => v && v !== "all");
      const signature = JSON.stringify([text, key]);
      if (signature === last.current) return;
      if (text || filtered || last.current) {
        track(text ? "catalog_search" : filtered ? "catalog_filter" : "catalog_clear", {
          resource_type: resource, result_count: count, has_results: count ? "yes" : "no", ...params
        });
      }
      last.current = signature;
    }, 700);
    return () => clearTimeout(timer);
  }, [resource, text, count, key, ready]);
}
