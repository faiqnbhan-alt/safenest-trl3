"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [["/chat", "Chat"], ["/me", "My week"], ["/campus", "Campus"], ["/demo", "Demo"]] as const;

export function Nav() {
  const path = usePathname();
  return (
    <header className="on-plum bg-plum text-white">
      <nav aria-label="Main" className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 px-4 py-2 sm:px-6">
        <Link href="/" className="font-heading py-2 text-lg font-semibold">SafeNest</Link>
        <ul className="flex gap-1 text-sm">
          {LINKS.map(([href, label]) => (
            <li key={href}>
              <Link href={href} aria-current={path === href ? "page" : undefined}
                className="block rounded-full px-2.5 py-2.5 font-medium text-lavender hover:bg-white/10 aria-[current=page]:bg-lavender aria-[current=page]:text-plum sm:px-4">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
