"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Role } from "@/lib/api";
import type { Directory } from "@/lib/directory";
import { api, message } from "@/lib/request";

type User = { id: string; name: string; email: string; role: Role };
type Me = { user: User | null; favorites: string[] };
type State = {
  directory: Directory | null;
  error: string | null;
  me: Me | null;
  online: boolean;
  reload: () => Promise<void>;
  reloadMe: () => Promise<void>;
  save: (graveId: string, saved: boolean) => Promise<void>;
};
const Context = createContext<State | null>(null);

export function useApp() {
  const value = useContext(Context);
  if (!value) throw new Error("useApp needs Providers");
  return value;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [directory, setDirectory] = useState<Directory | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [online, setOnline] = useState(true);

  const reload = useCallback(
    () => api<Directory>("/api/directory").then((d) => { setDirectory(d); setError(null); }, (e) => setError(message(e))),
    [],
  );
  const reloadMe = useCallback(() => api<Me>("/api/me").then(setMe, () => setMe({ user: null, favorites: [] })), []);

  useEffect(() => {
    void reload();
    void reloadMe();
    const sync = () => setOnline(navigator.onLine);
    const back = () => { sync(); void reload(); void reloadMe(); };
    sync();
    window.addEventListener("online", back);
    window.addEventListener("offline", sync);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register(`/sw.js?v=${process.env.NEXT_PUBLIC_BUILD_ID}`).catch(console.error);
    }
    return () => { window.removeEventListener("online", back); window.removeEventListener("offline", sync); };
  }, [reload, reloadMe]);

  const save = useCallback(async (graveId: string, saved: boolean) => {
    await api("/api/favorites", "PUT", { graveId, saved });
    setMe((m) => m && { ...m, favorites: saved ? [...new Set([...m.favorites, graveId])] : m.favorites.filter((id) => id !== graveId) });
  }, []);

  const value = useMemo(() => ({ directory, error, me, online, reload, reloadMe, save }), [directory, error, me, online, reload, reloadMe, save]);
  return <Context value={value}>{children}</Context>;
}
