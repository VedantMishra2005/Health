"use client";
import { Suspense, useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
function Bar() {
  const path = usePathname(); const sp = useSearchParams(); const [on, setOn] = useState(false);
  useEffect(() => setOn(false), [path, sp]);
  useEffect(() => {
    const h = (e: MouseEvent) => { const a = (e.target as HTMLElement).closest("a"); if (!a || a.target) return; const u = new URL(a.href, location.href);
      if (u.origin === location.origin && u.pathname + u.search !== location.pathname + location.search) setOn(true); };
    document.addEventListener("click", h); return () => document.removeEventListener("click", h);
  }, []);
  return on ? <div className="fixed inset-x-0 top-0 z-50 h-1 animate-pulse bg-[#5eead4]" /> : null;
}
export default function NavProgress() { return <Suspense fallback={null}><Bar /></Suspense>; }
