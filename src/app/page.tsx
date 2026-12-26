import { Suspense } from "react";
import { Finder } from "@/components/finder";
export default function Page() {
  return <Suspense fallback={<p className="p-6">Loading…</p>}><Finder /></Suspense>;
}
