import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

/**
 * Hook pour gérer les notifications in-app.
 * Écoute les nouvelles notifications en temps réel via Supabase Realtime.
 */
export function useNotifications() {
  const { user } = useAuth();
  const [notifs, setNotifs]   = useState([]);
  const [loading, setLoading] = useState(true);

  const unread = notifs.filter(n => !n.read).length;

  const load = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("notification")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);
    setNotifs(data || []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    load();
    if (!user) return;

    // Nom unique pour eviter "cannot add after subscribe" si le channel est cache
    const channelName = `notifs:${user.id}:${Date.now()}`;
    const channel = supabase
      .channel(channelName)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "notification",
        filter: `user_id=eq.${user.id}`,
      }, (payload) => {
        setNotifs(prev => [payload.new, ...prev]);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user, load]);

  const markRead = useCallback(async (id) => {
    await supabase.from("notification").update({ read: true }).eq("id", id);
    setNotifs(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  }, []);

  const markAllRead = useCallback(async () => {
    if (!user) return;
    await supabase.from("notification").update({ read: true })
      .eq("user_id", user.id).eq("read", false);
    setNotifs(prev => prev.map(n => ({ ...n, read: true })));
  }, [user]);

  const deleteNotif = useCallback(async (id) => {
    await supabase.from("notification").delete().eq("id", id);
    setNotifs(prev => prev.filter(n => n.id !== id));
  }, []);

  return { notifs, loading, unread, markRead, markAllRead, deleteNotif, reload: load };
}
