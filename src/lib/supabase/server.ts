import { createClient } from "@supabase/supabase-js";
// Next.js caches fetch() by default, which made admin edits invisible in search. Force fresh data.
const noStore = (input: any, init?: any) => fetch(input, { ...init, cache: "no-store" });
export const supabasePublic = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { global: { fetch: noStore } });
// SERVER ONLY. Never import in client components.
export const supabaseAdmin = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false }, global: { fetch: noStore } });
// Cached reads for public pages (fast). Admin writes call revalidateTag("offers") so changes show instantly.
const tagged = (input: any, init?: any) => fetch(input, { ...init, next: { tags: ["offers"], revalidate: 120 } });
export const supabaseStatic = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { global: { fetch: tagged } });
