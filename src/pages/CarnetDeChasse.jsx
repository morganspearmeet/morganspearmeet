import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { T, FONT } from "@/theme";
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// ── Espèces ───────────────────────────────────────────────────────────
const TOUTES_ESPECES = [...new Set([
  "Bar (Loup)","Dorade royale","Mérou brun","Mérou blanc","Dentex","Sar commun",
  "Sar à tête noire","Sar tambour","Pageot rouge","Pageau","Rouget de roche",
  "Mulet","Oblades","Maigre","Corb","Denti","Poulpe","Seiche","Calmar",
  "Mostelle","Saupes","Dorade grise","Lieu jaune","Lieu noir","Turbot","Sole",
  "Vieille (Labre)","Congre","Homard","Bar moucheté","Sériole (Amberjack)",
  "Liche","Barracuda","Thon germon","Bodion","Carangue","Thazard","Bonite",
  "Perroquet (Parrotfish)","Vivaneau","Bécune","Coryphène (Dorado)",
  "Capitaine","Loche","Bourgeois","Ormeaux","Pagre","Autre",
])].sort();

// ── Visibilité ────────────────────────────────────────────────────────
const VIS_OPTIONS = [
  { id: "public",  icon: "ti-world",       emoji: "🌍", label: "Public",  desc: "Visible par tous sur la carte" },
  { id: "friends", icon: "ti-users-group", emoji: "👥", label: "Amis",    desc: "Mes abonnés uniquement" },
  { id: "private", icon: "ti-lock",        emoji: "🔒", label: "Privé",   desc: "Moi uniquement" },
];

function Pill({ active, onClick, children }) {
  return (
    <button onClick={onClick} style={{
      padding: "5px 12px", borderRadius: 20, border: `1px solid ${active ? T.accent : T.border}`,
      background: active ? T.accentBg : "none", color: active ? T.accent : T.sub,
      fontSize: 12, fontWeight: active ? 700 : 400, cursor: "pointer", flexShrink: 0,
    }}>{children}</button>
  );
}

// ── Leaflet helpers ───────────────────────────────────────────────────
function makeSpotIcon() {
  return L.divIcon({
    className: "",
    html: `<div style="width:24px;height:24px;border-radius:50% 50% 50% 0;background:${T.accent};border:2px solid white;transform:rotate(-45deg);box-shadow:0 2px 8px rgba(0,0,0,0.4)"></div>`,
    iconSize: [24, 24], iconAnchor: [12, 24], popupAnchor: [0, -24],
  });
}

function MapClickCapture({ onClick }) {
  useMapEvents({ click: (e) => onClick(e.latlng.lat, e.latlng.lng) });
  return null;
}

function FlyTo({ lat, lon, triggerKey, zoom = 13 }) {
  const map = useMap();
  useEffect(() => {
    if (lat != null && lon != null) map.flyTo([lat, lon], zoom, { duration: 1.2 });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triggerKey]);
  return null;
}

function LocationPicker({ lat, lon, onChange, flyTo }) {
  return (
    <div style={{ height: 240, borderRadius: 12, overflow: "hidden", border: `1px solid ${T.border}` }}>
      <MapContainer
        center={lat && lon ? [lat, lon] : [43.5, 5]}
        zoom={lat && lon ? 11 : 6}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="&copy; OpenStreetMap contributors"
        />
        <MapClickCapture onClick={onChange}/>
        {lat != null && lon != null && (
          <Marker position={[lat, lon]} icon={makeSpotIcon()}/>
        )}
        {flyTo && (
          <FlyTo lat={flyTo.lat} lon={flyTo.lon} triggerKey={flyTo.key} zoom={flyTo.zoom || 13}/>
        )}
      </MapContainer>
    </div>
  );
}

// ── Formulaire nouvelle prise ─────────────────────────────────────────
function NouvelleCapture({ onSaved, onCancel, existing }) {
  const { user } = useAuth();
  const isEdit = !!existing;

  const [step, setStep]         = useState(1);
  const [photo, setPhoto]       = useState(existing?.photo_url || null);
  const [photoFile, setPhotoFile] = useState(null);
  const [video, setVideo]       = useState(existing?.video_url || null);
  const [videoFile, setVideoFile] = useState(null);
  const videoRef = useRef(null);
  const [especes, setEspeces]   = useState(existing?.prises || []);
  const [espece, setEspece]     = useState("");
  const [especeCustom, setEspeceCustom] = useState("");
  const [showCustom, setShowCustom] = useState(false);
  const [taille, setTaille]     = useState("");
  const [poids, setPoids]       = useState("");
  const [quantite, setQuantite] = useState("1");
  const [profond, setProfond]   = useState(existing?.depth_m?.toString() || "");
  const [dureeH, setDureeH]     = useState(existing?.duration_min ? Math.floor(existing.duration_min / 60).toString() : "");
  const [dureeMin, setDureeMin] = useState(existing?.duration_min ? (existing.duration_min % 60).toString() : "");
  const [citation, setCitation] = useState(existing?.comment || "");
  const [spot, setSpot]         = useState(existing?.spot_nom || "");
  const [visibility, setVisibility] = useState(existing?.visibility || "public");
  const [loading, setLoading]   = useState(false);

  // Coordonnées
  const [pinLat, setPinLat]   = useState(existing?.lat || null);
  const [pinLon, setPinLon]   = useState(existing?.lon || null);
  const [flyTo, setFlyTo]     = useState(null);

  // GPS
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError]     = useState(null);

  // Recherche ville
  const [cityInput, setCityInput]             = useState("");
  const [citySuggestions, setCitySuggestions] = useState([]);
  const [cityLoading, setCityLoading]         = useState(false);
  const cityDebounceRef = useRef(null);

  // Spots récents (mémoire)
  const [recentSpots, setRecentSpots] = useState([]);

  // ── Favoris (localStorage) ─────────────────────────────────────────
  const [favoris, setFavoris] = useState(() => {
    try { return JSON.parse(localStorage.getItem("spearmeet_favoris") || "[]"); } catch { return []; }
  });

  const toggleFavori = (nom, lat, lon) => {
    setFavoris(prev => {
      const exists = prev.some(f => f.spot_nom === nom);
      const next = exists
        ? prev.filter(f => f.spot_nom !== nom)
        : [...prev, { spot_nom: nom, lat: lat || null, lon: lon || null }];
      try { localStorage.setItem("spearmeet_favoris", JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const fileRef = useRef();

  // ── Chargement spots récents au montage (dès l'étape 1) ─────────
  useEffect(() => {
    if (!user || isEdit) return;
    supabase.from("temoignage")
      .select("spot_nom, lat, lon")
      .eq("user_id", user.id)
      .not("spot_nom", "is", null)
      .order("created_at", { ascending: false })
      .limit(30)
      .then(({ data }) => {
        const seen = new Set();
        const unique = [];
        for (const r of (data || [])) {
          if (r.spot_nom && !seen.has(r.spot_nom)) {
            seen.add(r.spot_nom);
            unique.push(r);
          }
        }
        setRecentSpots(unique.slice(0, 6));
      });
  }, [user, isEdit]);

  // ── Geocoding ville (Nominatim) — préférence côtière ──────────────
  useEffect(() => {
    if (cityInput.length < 2) { setCitySuggestions([]); return; }
    clearTimeout(cityDebounceRef.current);
    cityDebounceRef.current = setTimeout(async () => {
      setCityLoading(true);
      try {
        const headers = { "Accept-Language": "fr" };
        // Deux requêtes en parallèle : général + côtier
        const [general, coastal] = await Promise.all([
          fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(cityInput)}&limit=5`, { headers }).then(r => r.json()).catch(() => []),
          fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(cityInput + " plage côte")}&limit=3`, { headers }).then(r => r.json()).catch(() => []),
        ]);
        const coastTypes = ["beach", "bay", "cape", "harbour", "port", "cove", "coastline", "marina", "pier"];
        // Dédupliquer et mettre les côtiers en premier
        const seen = new Set();
        const merged = [];
        for (const r of [...(coastal || []), ...(general || [])]) {
          if (!seen.has(r.place_id)) { seen.add(r.place_id); merged.push(r); }
        }
        // Trier : côtiers d'abord
        merged.sort((a, b) => {
          const aCoast = coastTypes.some(t => a.type === t || a.class === t) || (a.display_name || "").toLowerCase().includes("plage") || (a.display_name || "").toLowerCase().includes("calanque");
          const bCoast = coastTypes.some(t => b.type === t || b.class === t) || (b.display_name || "").toLowerCase().includes("plage") || (b.display_name || "").toLowerCase().includes("calanque");
          return bCoast - aCoast;
        });
        setCitySuggestions(merged.slice(0, 6));
      } catch { setCitySuggestions([]); }
      setCityLoading(false);
    }, 500);
    return () => clearTimeout(cityDebounceRef.current);
  }, [cityInput]);

  const selectCity = async (item) => {
    const cityName = item.display_name.split(",").slice(0, 2).join(", ");
    setCityInput(cityName);
    setCitySuggestions([]);

    // Chercher un point côtier (plage, port, calanque) dans le secteur de la ville
    try {
      const bb = item.boundingbox; // [south, north, west, east]
      const coastRes = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent((item.name || cityName.split(",")[0]).trim() + " plage")}&bounded=1&viewbox=${bb[2]},${bb[0]},${bb[3]},${bb[1]}&limit=5`,
        { headers: { "Accept-Language": "fr" } }
      );
      const coastal = await coastRes.json();
      const coastTypes = ["beach", "bay", "cape", "harbour", "port", "cove", "coastline", "marina", "pier"];
      const hit = (coastal || []).find(r =>
        coastTypes.some(t => r.type === t || r.class === t) ||
        (r.display_name || "").toLowerCase().includes("plage") ||
        (r.display_name || "").toLowerCase().includes("calanque") ||
        (r.display_name || "").toLowerCase().includes("port")
      );
      if (hit) {
        setFlyTo({ lat: parseFloat(hit.lat), lon: parseFloat(hit.lon), zoom: 14, key: Date.now() });
        return;
      }
    } catch { /* ignore */ }

    // Fallback : centre ville
    setFlyTo({ lat: parseFloat(item.lat), lon: parseFloat(item.lon), zoom: 13, key: Date.now() });
  };

  const selectRecentSpot = (s) => {
    setSpot(s.spot_nom);
    if (s.lat && s.lon) {
      setPinLat(s.lat);
      setPinLon(s.lon);
      setFlyTo({ lat: s.lat, lon: s.lon, zoom: 13, key: Date.now() });
    }
  };

  const handleMapClick = (lat, lon) => {
    setPinLat(lat);
    setPinLon(lon);
    setGpsError(null);
  };

  const captureGPS = () => {
    if (!navigator.geolocation) { setGpsError("GPS non disponible"); return; }
    setGpsLoading(true); setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude: lat, longitude: lon } }) => {
        setPinLat(lat);
        setPinLon(lon);
        setFlyTo({ lat, lon, zoom: 14, key: Date.now() });
        setGpsLoading(false);
      },
      () => {
        setGpsError("Position GPS indisponible — recherche une ville ou clique sur la carte");
        setGpsLoading(false);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const especeFinale = showCustom ? especeCustom.trim() : espece;

  const addEspece = () => {
    if (!especeFinale) return;
    const qty = parseInt(quantite) || 1;
    for (let i = 0; i < qty; i++) {
      setEspeces(e => [...e, { nom: especeFinale, taille: parseFloat(taille) || null, poids: parseFloat(poids) || null }]);
    }
    setEspece(""); setEspeceCustom(""); setTaille(""); setPoids(""); setQuantite("1"); setShowCustom(false);
  };

  const removeEspece = (i) => setEspeces(e => e.filter((_, idx) => idx !== i));

  const handlePhoto = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setPhotoFile(f);
    setPhoto(URL.createObjectURL(f));
  };

  const handleVideo = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 50 * 1024 * 1024) { alert("Vidéo trop lourde (max 50 Mo)"); return; }
    setVideoFile(f);
    setVideo(URL.createObjectURL(f));
  };

  // Géocode un nom de spot/ville → coordonnées côtières (plage, port…) ou centre-ville
  const geocodeSpot = async (nom) => {
    if (!nom) return { lat: null, lon: null };
    try {
      const headers = { "Accept-Language": "fr", "User-Agent": "SpearMeet/1.0" };
      const [general, coastal] = await Promise.all([
        fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(nom)}&limit=3`, { headers }).then(r => r.json()).catch(() => []),
        fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(nom + " plage")}&limit=3`, { headers }).then(r => r.json()).catch(() => []),
      ]);
      const coastTypes = ["beach","bay","cape","harbour","port","cove","coastline","marina","pier"];
      const hit = [...(coastal||[]), ...(general||[])].find(r =>
        coastTypes.some(t => r.type===t||r.class===t) ||
        (r.display_name||"").toLowerCase().includes("plage") ||
        (r.display_name||"").toLowerCase().includes("calanque") ||
        (r.display_name||"").toLowerCase().includes("port")
      ) || (general||[])[0];
      if (hit) return { lat: parseFloat(hit.lat), lon: parseFloat(hit.lon) };
    } catch {}
    return { lat: null, lon: null };
  };

  const save = async () => {
    if (especes.length === 0) return;
    setLoading(true);
    try {
      let photo_url = null;
      if (photoFile) {
        const ext = photoFile.name.split(".").pop();
        const path = `${user.id}/${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("photos").upload(path, photoFile);
        if (!upErr) {
          const { data: { publicUrl } } = supabase.storage.from("photos").getPublicUrl(path);
          photo_url = publicUrl;
        }
      }
      let video_url = null;
      if (videoFile) {
        const ext = videoFile.name.split(".").pop();
        const path = `${user.id}/vid_${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("photos").upload(path, videoFile, { contentType: videoFile.type });
        if (!upErr) {
          const { data: { publicUrl } } = supabase.storage.from("photos").getPublicUrl(path);
          video_url = publicUrl;
        }
      }
      // Si pas de pin mais un nom de spot : géocoder automatiquement
      let finalLat = pinLat;
      let finalLon = pinLon;
      if ((finalLat == null || finalLon == null) && spot.trim()) {
        const coords = await geocodeSpot(spot.trim());
        finalLat = coords.lat;
        finalLon = coords.lon;
      }
      const totalMin = (parseInt(dureeH) || 0) * 60 + (parseInt(dureeMin) || 0);
      const payload = {
        photo_url: photo_url || existing?.photo_url || null,
        video_url: video_url || existing?.video_url || null,
        prises: especes,
        depth_m: parseFloat(profond) || null,
        duration_min: totalMin || null,
        comment: citation.trim() || null,
        spot_nom: spot.trim() || null,
        visibility,
        public: visibility === "public",  // compat backward
      };
      let error;
      if (isEdit) {
        ({ error } = await supabase.from("temoignage").update({
          ...payload, lat: finalLat, lon: finalLon,
        }).eq("id", existing.id));
      } else {
        ({ error } = await supabase.from("temoignage").insert({
          ...payload, user_id: user.id,
          lat: finalLat, lon: finalLon,
        }));
      }
      if (!error) onSaved();
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const inputStyle = {
    display: "block", width: "100%", padding: "11px 14px", borderRadius: 10,
    border: `1px solid ${T.border}`, background: T.surface,
    color: T.text, fontSize: 15, outline: "none", boxSizing: "border-box", marginBottom: 10,
  };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 500, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "flex-end" }}>
      <div style={{
        background: T.card, borderRadius: "16px 16px 0 0", width: "100%", maxWidth: 520, margin: "0 auto",
        padding: "20px 20px 40px", maxHeight: "92vh", overflowY: "auto",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {step > 1 && (
              <button onClick={() => setStep(step - 1)} style={{ background: "none", border: "none", color: T.accent, cursor: "pointer", fontSize: 20, padding: 0, lineHeight: 1 }}>
                <i className="ti ti-chevron-left"/>
              </button>
            )}
            <div style={{ fontSize: 16, fontWeight: 800, color: T.text }}>
              {isEdit ? `Modifier — Étape ${step}/3` : `Nouvelle prise — Étape ${step}/3`}
            </div>
          </div>
          <button onClick={onCancel} style={{ background: "none", border: "none", color: T.muted, cursor: "pointer", fontSize: 22 }}>
            <i className="ti ti-x"/>
          </button>
        </div>

        <div style={{ display: "flex", gap: 4, marginBottom: 20 }}>
          {[1,2,3].map(i => (
            <div key={i} style={{ flex: 1, height: 3, borderRadius: 2, background: i <= step ? T.accent : T.surface }}/>
          ))}
        </div>

        {/* ── Favoris + Spots récents (visible dès étape 1) ── */}
        {!isEdit && (favoris.length > 0 || recentSpots.length > 0) && (
          <div style={{ marginBottom: 16, background: T.surface, borderRadius: 12, padding: "10px 14px" }}>
            {favoris.length > 0 && (
              <>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#F59E0B", marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 }}>
                  ⭐ Mes favoris
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: recentSpots.length > 0 ? 10 : 0 }}>
                  {favoris.map((f, i) => (
                    <button key={i} onClick={() => {
                      setSpot(f.spot_nom);
                      if (f.lat && f.lon) { setPinLat(f.lat); setPinLon(f.lon); setFlyTo({ lat: f.lat, lon: f.lon, zoom: 13, key: Date.now() }); }
                    }} style={{
                      padding: "5px 11px", borderRadius: 20, fontSize: 12, fontWeight: 600,
                      border: `1px solid ${spot === f.spot_nom ? "#F59E0B" : "#F59E0B50"}`,
                      background: spot === f.spot_nom ? "#F59E0B20" : "#F59E0B10",
                      color: "#F59E0B", cursor: "pointer", display: "flex", alignItems: "center", gap: 5,
                    }}>
                      ⭐ {f.spot_nom}
                      {f.lat && <i className="ti ti-point-filled" style={{ fontSize: 7, color: "#22C55E" }}/>}
                    </button>
                  ))}
                </div>
              </>
            )}
            {recentSpots.length > 0 && (
              <>
                <div style={{ fontSize: 11, fontWeight: 700, color: T.muted, marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 }}>
                  🕐 Spot récent
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {recentSpots.map((s, i) => (
                    <button key={i} onClick={() => {
                      setSpot(s.spot_nom);
                      if (s.lat && s.lon) { setPinLat(s.lat); setPinLon(s.lon); setFlyTo({ lat: s.lat, lon: s.lon, zoom: 13, key: Date.now() }); }
                    }} style={{
                      padding: "5px 11px", borderRadius: 20, fontSize: 12, fontWeight: 600,
                      border: `1px solid ${spot === s.spot_nom ? T.accent : T.border}`,
                      background: spot === s.spot_nom ? T.accentBg : T.card,
                      color: spot === s.spot_nom ? T.accent : T.sub,
                      cursor: "pointer", display: "flex", alignItems: "center", gap: 5,
                    }}>
                      <i className="ti ti-map-pin" style={{ fontSize: 10 }}/>
                      {s.spot_nom}
                      {s.lat && <i className="ti ti-point-filled" style={{ fontSize: 7, color: "#22C55E" }}/>}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* ── Étape 1 : Photo & Vidéo ── */}
        {step === 1 && (
          <div>
            <input ref={fileRef} type="file" accept="image/*" capture="environment" onChange={handlePhoto} style={{ display: "none" }}/>
            <input ref={videoRef} type="file" accept="video/*" onChange={handleVideo} style={{ display: "none" }}/>

            {/* Photo */}
            <div style={{ fontSize: 13, fontWeight: 600, color: T.sub, marginBottom: 8 }}>📸 Photo (optionnel)</div>
            {photo ? (
              <div style={{ position: "relative", marginBottom: 12 }}>
                <img src={photo} alt="Preview" style={{ width: "100%", height: 180, objectFit: "cover", borderRadius: 12 }}/>
                <button onClick={() => { setPhoto(null); setPhotoFile(null); }} style={{
                  position: "absolute", top: 8, right: 8, background: "rgba(0,0,0,0.6)",
                  border: "none", color: "white", borderRadius: "50%", width: 28, height: 28,
                  cursor: "pointer", fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center",
                }}>✕</button>
              </div>
            ) : (
              <button onClick={() => fileRef.current.click()} style={{
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                width: "100%", height: 120, border: `2px dashed ${T.border}`, borderRadius: 12,
                background: T.surface, cursor: "pointer", color: T.sub, gap: 6, marginBottom: 12,
              }}>
                <i className="ti ti-camera" style={{ fontSize: 30, color: T.muted }}/>
                <span style={{ fontSize: 13 }}>Prendre une photo ou choisir</span>
              </button>
            )}

            {/* Vidéo */}
            <div style={{ fontSize: 13, fontWeight: 600, color: T.sub, marginBottom: 8 }}>🎥 Vidéo (optionnel, max 50 Mo)</div>
            {video ? (
              <div style={{ position: "relative", marginBottom: 12 }}>
                <video src={video} controls style={{ width: "100%", maxHeight: 200, borderRadius: 12, display: "block", background: "#000" }}/>
                <button onClick={() => { setVideo(null); setVideoFile(null); }} style={{
                  position: "absolute", top: 8, right: 8, background: "rgba(0,0,0,0.6)",
                  border: "none", color: "white", borderRadius: "50%", width: 28, height: 28,
                  cursor: "pointer", fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center",
                }}>✕</button>
              </div>
            ) : (
              <button onClick={() => videoRef.current.click()} style={{
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                width: "100%", height: 100, border: `2px dashed ${T.border}`, borderRadius: 12,
                background: T.surface, cursor: "pointer", color: T.sub, gap: 6, marginBottom: 16,
              }}>
                <i className="ti ti-video" style={{ fontSize: 28, color: T.muted }}/>
                <span style={{ fontSize: 13 }}>Choisir une vidéo</span>
              </button>
            )}

            <button onClick={() => setStep(2)} style={{
              display: "block", width: "100%", padding: "13px 0",
              background: T.accent, color: "white", border: "none", borderRadius: 10,
              fontSize: 15, fontWeight: 700, cursor: "pointer",
            }}>
              {(photo || video) ? "Continuer" : "Continuer sans média"}
            </button>
          </div>
        )}

        {/* ── Étape 2 : Prises ── */}
        {step === 2 && (
          <div>
            <div style={{ fontSize: 14, color: T.sub, marginBottom: 16 }}>Renseigne tes prises</div>
            {especes.map((e, i) => (
              <div key={i} style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                background: T.surface, borderRadius: 8, padding: "10px 14px", marginBottom: 8,
              }}>
                <div style={{ fontSize: 14, color: T.text }}>{e.nom}</div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  {e.taille && <span style={{ fontSize: 12, color: T.sub }}>{e.taille}cm</span>}
                  {e.poids && <span style={{ fontSize: 12, color: T.sub }}>{e.poids}kg</span>}
                  <button onClick={() => removeEspece(i)} style={{ background: "none", border: "none", color: T.danger, cursor: "pointer", fontSize: 16 }}>
                    <i className="ti ti-x"/>
                  </button>
                </div>
              </div>
            ))}

            <div style={{ background: T.surface, borderRadius: 10, padding: 14, marginBottom: 12 }}>
              <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                <button onClick={() => setShowCustom(false)} style={{
                  flex: 1, padding: "5px 0", borderRadius: 7, fontSize: 12, fontWeight: 600,
                  border: `1px solid ${!showCustom ? T.accent : T.border}`,
                  background: !showCustom ? T.accentBg : "none",
                  color: !showCustom ? T.accent : T.sub, cursor: "pointer",
                }}>Liste</button>
                <button onClick={() => setShowCustom(true)} style={{
                  flex: 1, padding: "5px 0", borderRadius: 7, fontSize: 12, fontWeight: 600,
                  border: `1px solid ${showCustom ? T.accent : T.border}`,
                  background: showCustom ? T.accentBg : "none",
                  color: showCustom ? T.accent : T.sub, cursor: "pointer",
                }}>Nom libre</button>
              </div>
              {!showCustom ? (
                <select value={espece} onChange={e => setEspece(e.target.value)} style={{ ...inputStyle, marginBottom: 8 }}>
                  <option value="">Sélectionner une espèce…</option>
                  {TOUTES_ESPECES.map(e => <option key={e} value={e}>{e}</option>)}
                </select>
              ) : (
                <input
                  value={especeCustom}
                  onChange={e => setEspeceCustom(e.target.value)}
                  placeholder="Nom de l'espèce…"
                  style={{ ...inputStyle, marginBottom: 8 }}
                />
              )}
              <div style={{ display: "flex", gap: 8 }}>
                <input value={taille} onChange={e => setTaille(e.target.value)} placeholder="Taille (cm)" type="number" style={{ ...inputStyle, flex: 1, marginBottom: 0 }}/>
                <input value={poids} onChange={e => setPoids(e.target.value)} placeholder="Poids (kg)" type="number" style={{ ...inputStyle, flex: 1, marginBottom: 0 }}/>
                <input value={quantite} onChange={e => setQuantite(e.target.value)} placeholder="Qté" type="number" min="1" style={{ ...inputStyle, flex: "0 0 54px", marginBottom: 0 }}/>
                <button onClick={addEspece} disabled={!especeFinale} style={{
                  background: especeFinale ? T.accent : T.muted, color: "white", border: "none", borderRadius: 10,
                  padding: "11px 14px", cursor: especeFinale ? "pointer" : "default", fontSize: 16,
                }}>+</button>
              </div>
            </div>
            {especes.length > 0 && (
              <button onClick={() => setStep(3)} style={{
                display: "block", width: "100%", padding: "13px 0",
                background: T.accent, color: "white", border: "none", borderRadius: 10,
                fontSize: 15, fontWeight: 700, cursor: "pointer",
              }}>
                Continuer ({especes.length} prise{especes.length > 1 ? "s" : ""})
              </button>
            )}
          </div>
        )}

        {/* ── Étape 3 : Détails + Localisation + Visibilité ── */}
        {step === 3 && (
          <div>
            <div style={{ fontSize: 14, color: T.sub, marginBottom: 16 }}>Détails de la sortie (optionnel)</div>
            <div style={{ display: "flex", gap: 8 }}>
              <input value={profond} onChange={e => setProfond(e.target.value)} placeholder="Prof. max (m)" type="number" style={{ ...inputStyle, flex: 1 }}/>
              <div style={{ flex: 1, display: "flex", alignItems: "center", background: T.surface, border: `1px solid ${T.border}`, borderRadius: 10, padding: "0 10px", marginBottom: 10 }}>
                <input value={dureeH} onChange={e => setDureeH(e.target.value)} placeholder="0" type="number" min="0" style={{ width: 32, background: "none", border: "none", color: T.text, fontSize: 15, outline: "none", textAlign: "center" }}/>
                <span style={{ color: T.sub, fontSize: 13, marginRight: 8 }}>h</span>
                <input value={dureeMin} onChange={e => setDureeMin(e.target.value)} placeholder="00" type="number" min="0" max="59" style={{ width: 36, background: "none", border: "none", color: T.text, fontSize: 15, outline: "none", textAlign: "center" }}/>
                <span style={{ color: T.sub, fontSize: 13 }}>min</span>
              </div>
            </div>

            {/* Nom du spot + favoris + mémoire */}
            <div style={{ marginBottom: 10 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input
                  value={spot}
                  onChange={e => setSpot(e.target.value)}
                  placeholder="Nom du spot (ex: Calanque de Sormiou)"
                  style={{ ...inputStyle, marginBottom: 0, flex: 1 }}
                />
                {spot.trim() && (
                  <button
                    onClick={() => toggleFavori(spot.trim(), pinLat, pinLon)}
                    title={favoris.some(f => f.spot_nom === spot.trim()) ? "Retirer des favoris" : "Ajouter aux favoris"}
                    style={{
                      background: favoris.some(f => f.spot_nom === spot.trim()) ? "#F59E0B" : T.surface,
                      border: `1px solid ${favoris.some(f => f.spot_nom === spot.trim()) ? "#F59E0B" : T.border}`,
                      color: favoris.some(f => f.spot_nom === spot.trim()) ? "white" : T.sub,
                      borderRadius: 10, padding: "11px 13px", cursor: "pointer", fontSize: 16,
                      flexShrink: 0,
                    }}>
                    <i className="ti ti-star"/>
                  </button>
                )}
              </div>
              <div style={{ marginTop: 8 }}>
                {/* Favoris */}
                {favoris.length > 0 && (
                  <div style={{ marginBottom: 8 }}>
                    <div style={{ fontSize: 11, color: "#F59E0B", marginBottom: 5, fontWeight: 700 }}>⭐ Mes favoris :</div>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {favoris.map((f, i) => (
                        <button key={i} onClick={() => {
                          setSpot(f.spot_nom);
                          if (f.lat && f.lon) { setPinLat(f.lat); setPinLon(f.lon); setFlyTo({ lat: f.lat, lon: f.lon, zoom: 13, key: Date.now() }); }
                        }} style={{
                          padding: "4px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600,
                          border: `1px solid ${spot === f.spot_nom ? "#F59E0B" : "#F59E0B50"}`,
                          background: spot === f.spot_nom ? "#F59E0B20" : "#F59E0B10",
                          color: "#F59E0B", cursor: "pointer",
                          display: "flex", alignItems: "center", gap: 5,
                        }}>
                          ⭐ {f.spot_nom}
                          {f.lat && <i className="ti ti-point-filled" style={{ fontSize: 8, color: "#22C55E" }}/>}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {/* Récents */}
                {recentSpots.length > 0 && (
                  <div>
                    <div style={{ fontSize: 11, color: T.muted, marginBottom: 5 }}>🕐 Spots récents :</div>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {recentSpots.map((s, i) => (
                        <button key={i} onClick={() => selectRecentSpot(s)} style={{
                          padding: "4px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600,
                          border: `1px solid ${spot === s.spot_nom ? T.accent : T.border}`,
                          background: spot === s.spot_nom ? T.accentBg : T.surface,
                          color: spot === s.spot_nom ? T.accent : T.sub,
                          cursor: "pointer", display: "flex", alignItems: "center", gap: 5,
                        }}>
                          <i className="ti ti-map-pin" style={{ fontSize: 11 }}/>
                          {s.spot_nom}
                          {s.lat && <i className="ti ti-point-filled" style={{ fontSize: 8, color: "#22C55E" }}/>}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* ── Localisation ── */}
            <div style={{ marginBottom: 16, background: T.surface, borderRadius: 12, padding: 14, border: `1px solid ${T.border}` }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: T.sub, marginBottom: 10 }}>
                📍 Localisation du spot
              </div>

              {/* GPS */}
              <button onClick={captureGPS} disabled={gpsLoading} style={{
                width: "100%", padding: "10px 0", borderRadius: 8,
                border: `1px solid ${T.border}`,
                background: pinLat ? T.accentBg : T.card,
                color: pinLat ? T.accent : T.sub,
                fontSize: 13, fontWeight: 600, cursor: gpsLoading ? "default" : "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                marginBottom: 10,
              }}>
                <i className={`ti ${gpsLoading ? "ti-loader-2" : "ti-current-location"}`}
                  style={{ fontSize: 15, animation: gpsLoading ? "spin 1s linear infinite" : "none" }}/>
                {gpsLoading ? "Localisation en cours…" : "📡 Me géolocaliser"}
              </button>

              {gpsError && (
                <div style={{ fontSize: 12, color: T.warn, marginBottom: 8 }}>{gpsError}</div>
              )}

              {/* Recherche ville */}
              <div style={{ position: "relative", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", background: T.card, border: `1px solid ${T.border}`, borderRadius: 10, overflow: "hidden" }}>
                  <i className="ti ti-search" style={{ fontSize: 15, color: T.muted, paddingLeft: 12 }}/>
                  <input
                    value={cityInput}
                    onChange={e => setCityInput(e.target.value)}
                    placeholder="Rechercher une ville ou un lieu…"
                    style={{ flex: 1, background: "none", border: "none", outline: "none", color: T.text, fontSize: 14, padding: "10px 12px" }}
                  />
                  {cityLoading && (
                    <i className="ti ti-loader-2" style={{ fontSize: 14, color: T.muted, paddingRight: 12, animation: "spin 1s linear infinite" }}/>
                  )}
                </div>
                {citySuggestions.length > 0 && (
                  <div style={{
                    position: "absolute", top: "100%", left: 0, right: 0, zIndex: 1000,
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
                        <i className="ti ti-map-pin" style={{ color: T.accent, marginRight: 8, fontSize: 12 }}/>
                        {item.display_name.split(",").slice(0, 3).join(", ")}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Carte */}
              <div style={{ fontSize: 12, color: T.sub, marginBottom: 6 }}>
                Clique sur la carte pour placer le point précis :
              </div>
              <LocationPicker lat={pinLat} lon={pinLon} onChange={handleMapClick} flyTo={flyTo}/>

              {pinLat != null && (
                <div style={{ fontSize: 11, color: T.success, textAlign: "center", marginTop: 6 }}>
                  ✓ Spot localisé ({pinLat.toFixed(4)}, {pinLon.toFixed(4)})
                </div>
              )}
            </div>

            {/* ── Visibilité 3 niveaux ── */}
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: T.sub, marginBottom: 8 }}>Visibilité</div>
              <div style={{ display: "flex", gap: 6 }}>
                {VIS_OPTIONS.map(opt => (
                  <button key={opt.id} onClick={() => setVisibility(opt.id)} style={{
                    flex: 1, padding: "10px 6px", borderRadius: 10, border: `1.5px solid ${visibility === opt.id ? T.accent : T.border}`,
                    background: visibility === opt.id ? T.accentBg : T.surface,
                    cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
                  }}>
                    <span style={{ fontSize: 18 }}>{opt.emoji}</span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: visibility === opt.id ? T.accent : T.text }}>{opt.label}</span>
                    <span style={{ fontSize: 10, color: T.muted, textAlign: "center", lineHeight: 1.2 }}>{opt.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <textarea value={citation} onChange={e => setCitation(e.target.value)}
              placeholder="Une phrase sur cette sortie… (optionnel)"
              rows={3} style={{ ...inputStyle, resize: "none" }}/>

            <button onClick={save} disabled={loading} style={{
              display: "block", width: "100%", padding: "13px 0",
              background: loading ? T.muted : T.accent, color: "white", border: "none", borderRadius: 10,
              fontSize: 15, fontWeight: 700, cursor: loading ? "default" : "pointer",
            }}>
              {loading ? "Enregistrement…" : "🐟 Enregistrer la prise"}
            </button>
          </div>
        )}
      </div>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ── Card prise ────────────────────────────────────────────────────────
function PriseCard({ p, onEdit, onDelete }) {
  const prises = p.prises || [];
  const especes = prises.map(e => e.nom).join(", ");
  const vis = VIS_OPTIONS.find(v => v.id === p.visibility) || VIS_OPTIONS[0];
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errMsg, setErrMsg] = useState(null);

  const doDelete = async () => {
    setDeleting(true);
    setErrMsg(null);
    const { data, error } = await supabase
      .from("temoignage")
      .delete()
      .eq("id", p.id)
      .select("id");
    if (error) {
      setErrMsg(error.message || "Erreur lors de la suppression.");
      setDeleting(false);
      return;
    }
    if (!data || data.length === 0) {
      setErrMsg("Suppression refusée — vérifiez votre connexion ou relancez l'app.");
      setDeleting(false);
      return;
    }
    onDelete(p.id);
  };

  return (
    <div style={{ background: T.card, borderRadius: 14, overflow: "hidden", marginBottom: 10, border: `1px solid ${T.border}` }}>
      {p.video_url && (
        <video src={p.video_url} controls style={{ width: "100%", maxHeight: 220, display: "block", background: "#000" }}/>
      )}
      {!p.video_url && p.photo_url && (
        <img src={p.photo_url} alt="prise" style={{ width: "100%", height: 180, objectFit: "cover", display: "block" }}/>
      )}
      <div style={{ padding: "12px 14px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: T.text }}>{especes || "Prise"}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ fontSize: 11, color: T.muted }}>
              {new Date(p.created_at).toLocaleDateString("fr-FR", { day:"numeric", month:"short" })}
            </div>
            {onEdit && (
              <button onClick={() => onEdit(p)} style={{ background: "none", border: "none", color: T.accent, cursor: "pointer", fontSize: 16, padding: 2 }}>
                <i className="ti ti-pencil"/>
              </button>
            )}
            {onDelete && !confirmDelete && (
              <button onClick={() => setConfirmDelete(true)} style={{ background: "none", border: "none", color: T.muted, cursor: "pointer", fontSize: 16, padding: 2 }}>
                <i className="ti ti-trash"/>
              </button>
            )}
          </div>
        </div>

        {/* Confirmation suppression inline */}
        {confirmDelete && (
          <div style={{ background: T.surface, borderRadius: 10, padding: "10px 12px", marginTop: 10, border: `1px solid ${T.danger}40` }}>
            <div style={{ fontSize: 13, color: T.text, marginBottom: 8 }}>
              🗑️ Supprimer cette sortie ? Elle disparaîtra de la carte pour tout le monde.
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={doDelete} disabled={deleting} style={{
                flex: 1, padding: "8px 0", borderRadius: 8, border: "none",
                background: T.danger, color: "white", fontSize: 13, fontWeight: 700, cursor: deleting ? "default" : "pointer",
              }}>
                {deleting ? "Suppression…" : "Supprimer"}
              </button>
              <button onClick={() => setConfirmDelete(false)} style={{
                flex: 1, padding: "8px 0", borderRadius: 8, border: `1px solid ${T.border}`,
                background: "none", color: T.sub, fontSize: 13, cursor: "pointer",
              }}>
                Annuler
              </button>
            </div>
            {errMsg && (
              <div style={{ marginTop: 8, fontSize: 12, color: T.danger }}>⚠️ {errMsg}</div>
            )}
          </div>
        )}

        <div style={{ display: "flex", gap: 10, marginTop: 8, flexWrap: "wrap" }}>
          {prises.map((e, i) => (
            <div key={i} style={{ background: T.surface, borderRadius: 6, padding: "3px 8px", fontSize: 12, color: T.sub }}>
              {e.nom}{e.taille ? ` ${e.taille}cm` : ""}{e.poids ? ` ${e.poids}kg` : ""}
            </div>
          ))}
        </div>
        {(p.depth_m || p.duration_min || p.spot_nom) && (
          <div style={{ display: "flex", gap: 12, marginTop: 10, color: T.muted, fontSize: 12, flexWrap: "wrap" }}>
            {p.depth_m && <span><i className="ti ti-arrow-down"/> {p.depth_m}m</span>}
            {p.duration_min && <span><i className="ti ti-clock"/> {p.duration_min}min</span>}
            {p.spot_nom && <span><i className="ti ti-map-pin"/> {p.spot_nom}</span>}
          </div>
        )}
        {p.comment && <p style={{ fontSize: 13, color: T.sub, marginTop: 8, fontStyle: "italic", lineHeight: 1.5 }}>"{p.comment}"</p>}
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8 }}>
          <span style={{ fontSize: 14 }}>{vis.emoji}</span>
          <span style={{ fontSize: 11, color: T.muted }}>{vis.label}</span>
          {p.lat && <span style={{ fontSize: 11, color: T.success, marginLeft: 4 }}>· 📍 Géolocalisée</span>}
        </div>
      </div>
    </div>
  );
}

// ── Page principale ───────────────────────────────────────────────────
export default function CarnetDeChasse() {
  const { user } = useAuth();
  const [prises, setPrises]     = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [filter, setFilter]     = useState("tout");
  const [stats, setStats]       = useState(null);

  const handleDelete = (id) => {
    setPrises(prev => prev.filter(p => p.id !== id));
  };

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("temoignage")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setPrises(data || []);
    if (data?.length) {
      let totalPoissons = 0, maxPoids = 0;
      for (const t of data) {
        const pr = Array.isArray(t.prises) ? t.prises : [];
        totalPoissons += pr.length;
        for (const p of pr) { if (p.poids > maxPoids) maxPoids = p.poids; }
      }
      setStats({ sorties: data.length, totalPoissons, maxPoids });
    }
    setLoading(false);
  };

  useEffect(() => { if (user) load(); }, [user]);

  const displayed = prises.filter((p) => {
    if (filter === "public")  return p.visibility === "public"  || p.public;
    if (filter === "friends") return p.visibility === "friends";
    if (filter === "prive")   return p.visibility === "private" || (!p.public && !p.visibility);
    return true;
  });

  return (
    <div style={{ fontFamily: '"Outfit", system-ui, sans-serif', paddingBottom: 80 }}>
      <div style={{ background: T.nav, padding: "14px 16px", borderBottom: `1px solid ${T.border}`,
        display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ fontSize: 22, fontWeight: 700, color: T.text, fontFamily: '"Bebas Neue", system-ui, sans-serif' }}>
            <span style={{ color: T.accent }}>Carnet</span> de chasse
          </div>
          <div style={{ fontSize: 12, color: T.sub, marginTop: 2 }}>Tes sorties et prises</div>
        </div>
        {user && (
          <button onClick={() => { setEditTarget(null); setShowForm(true); }} style={{
            background: T.accent, color: "#fff", border: "none", borderRadius: 20,
            padding: "8px 16px", fontSize: 13, fontWeight: 700, cursor: "pointer",
          }}>
            + Nouvelle prise
          </button>
        )}
      </div>

      {stats && (
        <div style={{ display: "flex", borderBottom: `1px solid ${T.border}` }}>
          {[
            { label: "Sorties", value: stats.sorties },
            { label: "Poissons", value: stats.totalPoissons },
            { label: "Max poids", value: stats.maxPoids ? `${stats.maxPoids} kg` : "—" },
          ].map((s, i) => (
            <div key={i} style={{
              flex: 1, padding: "12px 0", textAlign: "center",
              borderRight: i < 2 ? `1px solid ${T.border}` : "none",
              background: T.card,
            }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: T.accent }}>{s.value}</div>
              <div style={{ fontSize: 11, color: T.sub, marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </div>
      )}

      <div style={{ padding: "10px 12px", display: "flex", gap: 6, overflowX: "auto" }}>
        {[["tout","Tout"],["public","🌍 Public"],["friends","👥 Amis"],["prive","🔒 Privé"]].map(([id, label]) => (
          <Pill key={id} active={filter === id} onClick={() => setFilter(id)}>{label}</Pill>
        ))}
      </div>

      <div style={{ padding: "0 12px" }}>
        {loading ? (
          <div style={{ textAlign: "center", padding: 40, color: T.sub }}>Chargement…</div>
        ) : displayed.length === 0 ? (
          <div style={{
            display: "flex", flexDirection: "column", alignItems: "center",
            padding: "60px 32px", gap: 16, textAlign: "center",
          }}>
            <div style={{ fontSize: 56 }}>🐟</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: T.text,
              fontFamily: '"Bebas Neue", system-ui, sans-serif', letterSpacing: 1 }}>
              Carnet vide pour l'instant
            </div>
            <div style={{ fontSize: 13, color: T.sub, lineHeight: 1.6, maxWidth: 240 }}>
              Enregistre ta première prise et commence à construire ton historique de chasse.
            </div>
            <button onClick={() => setShowForm(true)} style={{
              marginTop: 8, padding: "12px 28px",
              background: T.accent, color: "#000",
              border: "none", borderRadius: 10, fontSize: 14, fontWeight: 700,
              cursor: "pointer", fontFamily: '"Outfit", system-ui, sans-serif',
            }}>
              + Nouvelle prise
            </button>
          </div>
        ) : (
          displayed.map((p) => (
            <PriseCard key={p.id} p={p}
              onEdit={(item) => { setEditTarget(item); setShowForm(true); }}
              onDelete={handleDelete}/>
          ))
        )}
      </div>

      {showForm && (
        <NouvelleCapture
          existing={editTarget}
          onSaved={() => { setShowForm(false); setEditTarget(null); load(); }}
          onCancel={() => { setShowForm(false); setEditTarget(null); }}
        />
      )}
    </div>
  );
}
