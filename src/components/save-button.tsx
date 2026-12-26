"use client";
import { Heart } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { message } from "@/lib/request";
import { useApp } from "./providers";

export function SaveButton({ graveId }: { graveId: string }) {
  const { me, save } = useApp();
  const [problem, setProblem] = useState("");
  const saved = !!me?.favorites.includes(graveId);
  if (me && !me.user) return <Link href="/account" className="button-plain"><Heart size={18} aria-hidden /> Sign in to save</Link>;
  return (
    <>
      <button className="button-plain" aria-pressed={saved} disabled={!me} onClick={() => save(graveId, !saved).then(() => setProblem(""), (e) => setProblem(message(e)))}>
        <Heart size={18} aria-hidden className={saved ? "fill-current" : ""} /> {saved ? "Saved" : "Save"}
      </button>
      {problem && <p role="alert" className="notice w-full">{problem}</p>}
    </>
  );
}
