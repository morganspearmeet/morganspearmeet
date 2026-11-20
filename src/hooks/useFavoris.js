import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

/**
 * Hook pour gérer les spots favoris de l'utilisateur.
 * Retourne la liste des favoris et les fonctions add/remove/isFavori.
 */
export function useFavoris() {
  const { user } = useAuth();
  const [favoris, setFavoris] = useState([]); // [{ id, spot_nom, lat, lng }]
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("spot_favori")
      .select("id, spot_nom, lat, lng, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setFavoris(data || []);
    setLoading(false);
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const addFavori = useCallback(async ({ spot_nom, lat, lng }) => {
    if (!user || !spot_nom) return;
    // Éviter les doublons
    const exists = favoris.some(f =>
      f.spot_nom === spot_nom ||
      (lat && lng && Math.abs(f.lat - lat) < 0.001 && Math.abs(f.lng - lng) < 0.001)
    );
    if (exists) return;
    const { data, error } = await supabase
      .from("spot_favori")
      .insert({ user_id: user.id, spot_nom, lat, lng })
      .select()
      .single();
    if (!error && data) setFavoris(prev => [data, ...prev]);
  }, [user, favoris]);

  const removeFavori = useCallback(async (id) => {
    await supabase.from("spot_favori").delete().eq("id", id);
    setFavoris(prev => prev.filter(f => f.id !== id));
  }, []);

  const toggleFavori = useCallback(async ({ spot_nom, lat, lng }) => {
    const existing = favoris.find(f =>
      f.spot_nom === spot_nom ||
      (lat && lng && Math.abs(f.lat - lat) < 0.001 && Math.abs(f.lng - lng) < 0.001)
    );
    if (existing) {
      await removeFavori(existing.id);
    } else {
      await addFavori({ spot_nom, lat, lng });
    }
  }, [favoris, addFavori, removeFavori]);

  const isFavori = useCallback(({ spot_nom, lat, lng }) => {
    return favoris.some(f =>
      f.spot_nom === spot_nom ||
      (lat && lng && Math.abs(f.lat - lat) < 0.001 && Math.abs(f.lng - lng) < 0.001)
    );
  }, [favoris]);

  return { favoris, loading, addFavori, removeFavori, toggleFavori, isFavori, reload: load };
}
