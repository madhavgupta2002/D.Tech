"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function GoogleAnalytics() {
  const path = usePathname();
  useEffect(() => {
    if (path) window.dispatchEvent(new Event("dtech:navigation"));
  }, [path]);
  return <Script src="/dtech-analytics.js" strategy="afterInteractive" />;
}
