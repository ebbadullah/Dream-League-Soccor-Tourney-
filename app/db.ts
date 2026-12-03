import { createClient } from "@supabase/supabase-js";

const clean = (value?: string) =>
  value?.trim().replace(/^["']|["']$/g, "").replace(/[\r\n]+/g, "") || "";

const url = clean(process.env.NEXT_PUBLIC_SUPABASE_URL);
const key = clean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

export const db = url && key ? createClient(url, key) : null;
