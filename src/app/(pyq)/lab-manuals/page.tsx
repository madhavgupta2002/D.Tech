import type { Metadata } from "next";
import { Browser } from "@/apps/pyq/browser";

export const metadata: Metadata = { title: "DTU Lab Manuals" };

export default function Page() {
  return <Browser mode="lab" />;
}
