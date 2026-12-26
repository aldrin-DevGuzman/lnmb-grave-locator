"use client";
import { CircleUser, Heart, Info, Map as MapIcon, ShieldCheck, WifiOff } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "./providers";

export function Nav() {
  const path = usePathname();
  const { me, online } = useApp();
  const links = [
    { href: "/", label: "Find", icon: MapIcon },
    { href: "/saved", label: "Saved", icon: Heart },
    { href: "/about", label: "About", icon: Info },
    ...(me?.user?.role === "admin" ? [{ href: "/admin", label: "Admin", icon: ShieldCheck }] : []),
    { href: "/account", label: me?.user ? "Account" : "Sign in", icon: CircleUser },
  ];
  return (
    <header className="z-20 order-last flex shrink-0 items-center justify-between bg-field text-white md:order-first md:px-6">
      <Link href="/" className="hidden py-3 font-display text-xl md:block">LNMB Grave Locator</Link>
      {!online && <p role="status" className="absolute inset-x-0 top-0 flex items-center justify-center gap-2 bg-ink py-1 text-sm text-white md:static md:bg-transparent"><WifiOff size={16} aria-hidden /> Offline, using saved records</p>}
      <nav aria-label="Main" className="flex w-full pb-[env(safe-area-inset-bottom)] md:w-auto md:gap-1">
        {links.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
            className="flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 whitespace-nowrap px-3 text-xs text-white/75 hover:text-white aria-[current=page]:text-gold-light md:flex-row md:gap-2 md:text-sm">
            <Icon size={20} aria-hidden /> {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
