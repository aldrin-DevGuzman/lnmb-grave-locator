"use client";
import { useState } from "react";
import { useApp } from "@/components/providers";
import { authClient } from "@/lib/auth-client";
import { message } from "@/lib/request";

export default function Page() {
  const { me, reloadMe } = useApp();
  const [joining, setJoining] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  if (!me) return <main className="page">Loading…</main>;
  if (me.user) return (
    <main className="page">
      <h1 className="title">{me.user.name}</h1>
      <p className="mt-2">{me.user.email}</p>
      <p className="mt-1 capitalize text-ink/70">{me.user.role}</p>
      <button className="button-plain mt-6" onClick={async () => { await authClient.signOut(); await reloadMe(); }}>Sign out</button>
    </main>
  );
  return (
    <main className="page max-w-md!">
      <h1 className="title">{joining ? "Create an account" : "Sign in"}</h1>
      <p className="mt-2">An account lets you save graves and send photos. Searching and directions don&apos;t need one.</p>
      <form className="mt-6 space-y-4" onSubmit={async (event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const email = String(data.get("email")), password = String(data.get("password"));
        setBusy(true); setProblem("");
        try {
          const { error } = joining ? await authClient.signUp.email({ email, password, name: String(data.get("name")) }) : await authClient.signIn.email({ email, password });
          if (error) setProblem(error.message ?? "That didn't work. Try again.");
          else await reloadMe();
        } catch (error) { setProblem(message(error)); }
        setBusy(false);
      }}>
        {joining && <label className="block">Name<input className="field mt-1 w-full" name="name" autoComplete="name" required maxLength={100} /></label>}
        <label className="block">Email<input className="field mt-1 w-full" type="email" name="email" autoComplete="email" required /></label>
        <label className="block">Password<input className="field mt-1 w-full" type="password" name="password" minLength={8} maxLength={128} autoComplete={joining ? "new-password" : "current-password"} required />{joining && <span className="text-sm text-ink/70">At least 8 characters. There is no password reset yet, so keep it safe.</span>}</label>
        {problem && <p role="alert" className="notice">{problem}</p>}
        <button className="button" disabled={busy}>{busy ? "One moment…" : joining ? "Create account" : "Sign in"}</button>
      </form>
      <button className="link mt-6" onClick={() => { setJoining(!joining); setProblem(""); }}>{joining ? "I already have an account" : "Create an account"}</button>
    </main>
  );
}
