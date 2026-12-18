"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase/browser";
export default function NavRole() {
  const [role, setRole] = useState<string | null>(null); const [loggedIn, setLoggedIn] = useState(false);
  useEffect(() => { const sb = supabaseBrowser();
    sb.auth.getSession().then(async ({ data }) => { if (!data.session) return; setLoggedIn(true);
      const { data: p } = await sb.from("profiles").select("role").eq("id", data.session.user.id).single(); setRole(p?.role ?? null); }); }, []);
  const pill = "rounded-lg bg-[#0D9488] px-3 py-1.5 font-semibold";
  return (<>
    {role === "admin" && <Link href="/admin" className={pill}>Admin Panel</Link>}
    {role === "staff" && <Link href="/staff" className={pill}>My Collections</Link>}
    {!loggedIn && <Link href="/login" className="rounded-lg bg-white/10 px-3 py-1.5 hover:bg-white/20">Login</Link>}
  </>);
}
