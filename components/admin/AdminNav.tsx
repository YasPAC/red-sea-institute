'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';

export type NavItem = { label: string; href: string; badge?: number };

export default function AdminNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  const router = useRouter();
  // After moving to another page, re-read the counts so the badges stay current.
  useEffect(() => { const t = setTimeout(() => router.refresh(), 400); return () => clearTimeout(t); }, [path, router]);
  return (
    <nav className="adm-nav">
      {items.map((i) => {
        const on = i.href === '/admin' ? path === '/admin' : path.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} className={on ? 'on' : ''}>
            <span>{i.label}</span>
            {!!i.badge && <b className="badge">{i.badge > 99 ? '99+' : i.badge}</b>}
          </Link>
        );
      })}
    </nav>
  );
}
