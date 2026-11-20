import { createClient } from "@supabase/supabase-js";

const URL  = import.meta.env.VITE_SUPABASE_URL;
const KEY  = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!URL || !KEY) {
  console.error("⚠️  Supabase non configuré — crée un fichier .env avec VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY");
}

export const supabase = createClient(URL || "", KEY || "", {
  realtime: { params: { eventsPerSecond: 10 } },
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
