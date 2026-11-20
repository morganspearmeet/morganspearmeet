import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { T } from "@/theme";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// ── Icônes ────────────────────────────────────────────────────────────
function makeIcon(color = T.accent, size = 26) {
  return L.divIcon({
    className: "",
    html: `<div style="width:${size}px;height:${size}px;border-radius:50% 50% 50% 0;background:${color};border:2px solid white;transform:rotate(-45deg);box-shadow:0 2px 8px rgba(0,0,0,0.4)"></div>`,
    iconSize: [size, size], iconAnchor: [size / 2, size], popupAnchor: [0, -size],
  });
}

function FlyTo({ lat, lon, triggerKey }) {
  const map = useMap();
  useEffect(() => {
    if (lat != null && lon != null) map.flyTo([lat, lon], 10, { duration: 1.2 });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triggerKey]);
  return null;
}

// ── Filtre espèce ─────────────────────────────────────────────────────
function Pill({ active, onClick, children }) {
  return (
    <button onClick={onClick} style={{
      padding: "5px 12px", borderRadius: 20, border: `1px solid ${active ? T.accent : T.border}`,
      background: active ? T.accentBg : T.card, color: active ? T.accent : T.sub,
      fontSize: 12, fontWeight: active ? 700 : 400, cursor: "pointer", flexShrink: 0,
      whiteSpace: "nowrap",
    }}>{children}</button>
  );
}

export default function CarteSpots({ onBack }) {
  const [spots, setSpots]           = useState([]); // temoignages publics avec GPS
  const [loading, setLoading]       = useState(true);
  const [selectedSpot, setSelectedSpot] = useState(null);
  const [especeFilter, setEspeceFilter] = useState("Tout");
  const [flyTo, setFlyTo]           = useState(null);

  // Recherche ville
  const [cityInput, setCityInput]             = useState("");
  const [citySuggestions, setCitySuggestions] = useState([]);
  const [cityLoading, setCityLoading]         = useState(false);
  const cityDebounceRef = useRef(null);

  const channelRef = useRef(null);

  // Chargement initial
  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("temoignage")
      .select("*, profil:profil_public(pseudo, avatar_url, niveau)")
      .eq("public", true)
      .not("lat", "is", null)
      .not("lon", "is", null)
      .order("created_at", { ascending: false });
    setSpots(data || []);
    setLoading(false);
  };

  // Realtime — nouvelles prises publiques apparaissent instantanément
  useEffect(() => {
    load();
    channelRef.current = supabase
      .channel("carte_spots_live")
      .on("postgres_changes",
        { event: "INSERT", schema: "public", table: "temoignage" },
        async (payload) => {
          const t = payload.new;
          if (!t.public || !t.lat || !t.lon) return;
          // Récupérer le profil du nouveau chasseur
          const { data: profil } = await supabase
            .from("profil_public")
            .select("pseudo, avatar_url, niveau")
            .eq("user_id", t.user_id)
            .single();
          setSpots(prev => [{ ...t, profil }, ...prev]);
        })
      .on("postgres_changes",
        { event: "UPDATE", schema: "public", table: "temoignage" },
        () => load()) // re-charge si une prise passe de privé à public
      .subscribe();
    return () => { channelRef.current?.unsubscribe(); };
  }, []);

  // Debounce recherche ville
  useEffect(() => {
    if (cityInput.length < 2) { setCitySuggestions([]); return; }
    clearTimeout(cityDebounceRef.current);
    cityDebounceRef.current = setTimeout(async () => {
      setCityLoading(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(cityInput)}&limit=5`,
          { headers: { "Accept-Language": "fr" } }
        );
        const data = await res.json();
        setCitySuggestions(data || []);
      } catch { setCitySuggestions([]); }
      setCityLoading(false);
    }, 500);
    return () => clearTimeout(cityDebounceRef.current);
  }, [cityInput]);

  const selectCity = (item) => {
    setCityInput(item.display_name.split(",").slice(0, 2).join(", "));
    setCitySuggestions([]);
    setFlyTo({ lat: parseFloat(item.lat), lon: parseFloat(item.lon), key: Date.now() });
  };

  // Espèces uniques pour le filtre
  const allEspeces = ["Tout", ...new Set(
    spots.flatMap(s => (s.prises || []).map(p => p.nom))
  ).values()].sort((a, b) => a === "Tout" ? -1 : a.localeCompare(b));

  const displayed = especeFilter === "Tout"
    ? spots
    : spots.filter(s => (s.prises || []).some(p => p.nom === especeFilter));

  // Couleur du pin selon l'espèce principale
  const pinColor = (s) => {
    const n = (s.prises || [])[0]?.nom || "";
    if (n.includes("Mérou")) return "#E05C30";
    if (n.includes("Bar")) return T.accent;
    if (n.includes("Dorade")) return "#F0C030";
    if (n.includes("Poulpe") || n.includes("Seiche")) return "#A860D0";
    return T.accent;
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100dvh", fontFamily: '"Outfit", system-ui, sans-serif' }}>
      {/* Header */}
      <div style={{ background: T.nav, padding: "12px 16px", borderBottom: `1px solid ${T.border}`, flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
          <button onClick={onBack} style={{ background: "none", border: "none", color: T.sub, fontSize: 22, cursor: "pointer", padding: 0, lineHeight: 1 }}>
            <i className="ti ti-arrow-left"/>
          </button>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: T.text }}>
              🗺️ Carte des spots
            </div>
            <div style={{ fontSize: 11, color: T.sub }}>
              {loading ? "Chargement…" : `${displayed.length} sortie${displayed.length > 1 ? "s" : ""} publique${displayed.length > 1 ? "s" : ""}`}
            </div>
          </div>
        </div>

        {/* Recherche ville */}
        <div style={{ position: "relative" }}>
          <div style={{ display: "flex", alignItems: "center", background: T.surface, border: `1px solid ${T.border}`, borderRadius: 10, overflow: "hidden" }}>
            <i className="ti ti-search" style={{ fontSize: 14, color: T.muted, paddingLeft: 12 }}/>
            <input
              value={cityInput}
              onChange={e => setCityInput(e.target.value)}
              placeholder="Rechercher une zone (ville, cap, île…)"
              style={{ flex: 1, background: "none", border: "none", outline: "none", color: T.text, fontSize: 13, padding: "9px 12px" }}
            />
            {cityLoading && <i className="ti ti-loader-2" style={{ fontSize: 13, color: T.muted, paddingRight: 12, animation: "spin 1s linear infinite" }}/>}
          </div>
          {citySuggestions.length > 0 && (
            <div style={{
              position: "absolute", top: "100%", left: 0, right: 0, zIndex: 2000,
              background: T.card, border: `1px solid ${T.border}`, borderRadius: 10,
              overflow: "hidden", boxShadow: "0 4px 20px rgba(0,0,0,0.35)", marginTop: 4,
            }}>
              {citySuggestions.map((item, i) => (
                <button key={i} onClick={() => selectCity(item)} style={{
                  display: "block", width: "100%", padding: "10px 14px",
                  background: "none", border: "none",
                  borderBottom: i < citySuggestions.length - 1 ? `1px solid ${T.border}` : "none",
                  color: T.text, fontSize: 13, textAlign: "left", cursor: "pointer",
                  whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                }}>
                  <i className="ti ti-map-pin" style={{ color: T.accent, marginRight: 8 }}/>
                  {item.display_name.split(",").slice(0, 3).join(", ")}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Filtres espèces */}
      <div style={{
        display: "flex", gap: 6, padding: "8px 12px", overflowX: "auto",
        borderBottom: `1px solid ${T.border}`, background: T.bg, flexShrink: 0,
        scrollbarWidth: "none",
      }}>
        {allEspeces.map(e => (
          <Pill key={e} active={especeFilter === e} onClick={() => setEspeceFilter(e)}>{e}</Pill>
        ))}
      </div>

      {/* Carte principale */}
      <div style={{ flex: 1, position: "relative" }}>
        <MapContainer
          center={[43.5, 5]}
          zoom={6}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution="&copy; OpenStreetMap contributors"
          />
          {flyTo && <FlyTo lat={flyTo.lat} lon={flyTo.lon} triggerKey={flyTo.key}/>}

          {displayed.map((s) => (
            s.lat && s.lon ? (
              <Marker
                key={s.id}
                position={[s.lat, s.lon]}
                icon={makeIcon(pinColor(s))}
                eventHandlers={{ click: () => setSelectedSpot(s) }}
              >
                <Popup>
                  <div style={{ fontFamily: '"Outfit", system-ui', minWidth: 180 }}>
                    <div style={{ fontWeight: 700, fontSize: 13, color: "#111", marginBottom: 4 }}>
                      {(s.prises || []).map(p => p.nom).join(", ") || "Prise"}
                    </div>
                    {s.spot_nom && (
                      <div style={{ fontSize: 12, color: "#666", marginBottom: 4 }}>📍 {s.spot_nom}</div>
                    )}
                    {(s.prises || []).map((p, i) => (
                      <div key={i} style={{ fontSize: 12, color: "#555" }}>
                        {p.nom}{p.taille ? ` — ${p.taille}cm` : ""}{p.poids ? ` / ${p.poids}kg` : ""}
                      </div>
                    ))}
                    {s.depth_m && <div style={{ fontSize: 11, color: "#888", marginTop: 4 }}>🤿 {s.depth_m}m</div>}
                    <div style={{ fontSize: 11, color: "#888", marginTop: 4 }}>
                      👤 {s.profil?.pseudo || "Chasseur"} · {new Date(s.created_at).toLocaleDateString("fr-FR", { day:"numeric", month:"short", year:"numeric" })}
                    </div>
                    {s.comment && (
                      <div style={{ fontSize: 12, fontStyle: "italic", color: "#666", marginTop: 6, borderTop: "1px solid #eee", paddingTop: 6 }}>
                        "{s.comment}"
                      </div>
                    )}
                    {s.photo_url && (
                      <img src={s.photo_url} alt="" style={{ width: "100%", borderRadius: 6, marginTop: 6, objectFit: "cover", maxHeight: 120 }}/>
                    )}
                  </div>
                </Popup>
              </Marker>
            ) : null
          ))}
        </MapContainer>

        {/* Compteur flottant */}
        <div style={{
          position: "absolute", bottom: 16, left: "50%", transform: "translateX(-50%)",
          background: T.nav, border: `1px solid ${T.border}`, borderRadius: 20,
          padding: "6px 16px", fontSize: 12, color: T.sub, zIndex: 500,
          boxShadow: "0 2px 12px rgba(0,0,0,0.3)", whiteSpace: "nowrap",
        }}>
          {loading
            ? "Chargement des spots…"
            : displayed.length === 0
              ? "Aucun spot dans cette zone"
              : `${displayed.length} spot${displayed.length > 1 ? "s" : ""} · En temps réel 🟢`
          }
        </div>
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
