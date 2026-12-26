import type { Metadata } from "next";
import { Suspense } from "react";
import { GraveRecord } from "./record";
export const metadata: Metadata = { title: "Grave record" };
export default function Page() {
  return <Suspense fallback={<p className="p-6">Loading…</p>}><GraveRecord /></Suspense>;
}
