import { useState, useEffect, useRef, useCallback } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { useFavoris } from "@/hooks/useFavoris";
import { T, FONT } from "@/theme";

// ── Distance haversine (km) ─────────────────────────────────
function distKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2
    + Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) * Math.sin(dLon/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function fmtDist(km) {
  if (km < 1) return `${Math.round(km*1000)} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}

function fmtDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const now = new Date();
  const diffH = (now - d) / 3600000;
  if (diffH < 1) return "Il y a moins d'1h";
  if (diffH < 24) return `Il y a ${Math.floor(diffH)}h`;
  if (diffH < 48) return "Hier";
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

// Extrait la liste d'espèces depuis le champ prises (JSONB [{espece, taille, poids, quantite}])
function getEspeces(prises) {
  if (!prises) return [];
  try {
    const arr = typeof prises === "string" ? JSON.parse(prises) : prises;
    if (!Array.isArray(arr)) return [];
    return arr.map(e => {
      if (typeof e === "string") return e;
      return e.espece || e.nom || e.name || "Prise";
    }).filter(Boolean);
  } catch { return []; }
}

// ── Icônes Leaflet ──────────────────────────────────────────
function makeIcon(color = T.accent, size = 30) {
  return L.divIcon({
    className: "",
    html: `<div style="width:${size}px;height:${size}px;border-radius:50% 50% 50% 0;background:${color};border:2px solid white;transform:rotate(-45deg);box-shadow:0 2px 8px rgba(0,0,0,0.4)"></div>`,
    iconSize: [size, size], iconAnchor: [size/2, size], popupAnchor: [0, -size],
  });
}
function makeShopIcon(type = "magasin", premium = false) {
  const cfg = {
    magasin:  { emoji: "🏪", bg: "#E8A020" },
    club:     { emoji: "🤿", bg: "#0EA5E9" },
    moniteur: { emoji: "🎓", bg: "#8B5CF6" },
    location: { emoji: "🎣", bg: "#10B981" },
  }[type] || { emoji: "🏪", bg: "#E8A020" };
  const border = premium ? "2.5px solid #FFD700" : "2px solid white";
  const shadow = premium ? "0 2px 10px rgba(255,215,0,0.6)" : "0 2px 8px rgba(0,0,0,0.4)";
  return L.divIcon({
    className: "",
    html: `<div style="width:32px;height:32px;border-radius:8px;background:${cfg.bg};border:${border};display:flex;align-items:center;justify-content:center;box-shadow:${shadow};font-size:16px">${cfg.emoji}</div>`,
    iconSize: [32, 32], iconAnchor: [16, 16], popupAnchor: [0, -20],
  });
}
const iconSpot   = makeIcon(T.accent);
const iconUser   = makeIcon("#27AE60");
const iconAlerte = makeIcon(T.danger);
const iconShop   = makeShopIcon();

function makePriseIcon(especes = []) {
  const esp = especes[0] || "";
  const emoji = esp.toLowerCase().includes("mérou") || esp.toLowerCase().includes("merou") ? "🐠"
    : esp.toLowerCase().includes("dorade") ? "🐟"
    : esp.toLowerCase().includes("bar") ? "🐟"
    : esp.toLowerCase().includes("poulpe") ? "🐙"
    : "🐟";
  return L.divIcon({
    className: "",
    html: `<div style="width:28px;height:28px;border-radius:50%;background:${T.nav};border:2px solid ${T.accent};display:flex;align-items:center;justify-content:center;font-size:13px;box-shadow:0 2px 6px rgba(0,0,0,0.4)">${emoji}</div>`,
    iconSize: [28, 28], iconAnchor: [14, 14], popupAnchor: [0, -20],
  });
}

function FlyToPosition({ pos }) {
  const map = useMap();
  useEffect(() => { if (pos) map.flyTo([pos.lat, pos.lon], 11, { duration: 1.2 }); }, [pos, map]);
  return null;
}

// Capture un clic sur la carte pour poser un point
function MapClickPicker({ active, onPick }) {
  useMapEvents({
    click(e) {
      if (active) onPick({ lat: e.latlng.lat, lon: e.latlng.lng });
    }
  });
  return null;
}

// ── Webcams plages France ───────────────────────────────────
// IDs Windy : vérifiables sur windy.com/webcams/{id}
const WEBCAMS_FR = [
  // Méditerranée
  { id: "wc-marseille-cassis", nom: "Cassis - Calanques", lat: 43.215, lon: 5.537,
    src: "https://www.windy.com/embed/webcams/player/1544709601.html",
    ext: "https://www.windy.com/fr/-Webcams/France/Provence-Alpes-Cote-d-Azur/Cassis/webcams" },
  { id: "wc-nice", nom: "Nice - Promenade des Anglais", lat: 43.695, lon: 7.271,
    src: "https://www.windy.com/embed/webcams/player/1547161201.html",
    ext: "https://www.windy.com/fr/-Webcams/France/Provence-Alpes-Cote-d-Azur/Nice/webcams" },
  { id: "wc-cannes", nom: "Cannes - La Croisette", lat: 43.549, lon: 7.017,
    src: "https://www.windy.com/embed/webcams/player/1506296401.html",
    ext: "https://www.windy.com/fr/-Webcams/France/Provence-Alpes-Cote-d-Azur/Cannes/webcams" },
  { id: "wc-toulon", nom: "Toulon - Plage du Mourillon", lat: 43.116, lon: 5.938,
    src: "https://www.windy.com/embed/webcams/player/1540040401.html",
    ext: "https://www.windy.com/fr/-Webcams/France/Provence-Alpes-Cote-d-Azur/Toulon/webcams" },
  { id: "wc-antibes", nom: "Antibes - Cap d'Antibes", lat: 43.580, lon: 7.128,
    src: "https://www.windy.com/embed/webcams/player/1499779201.html",
    ext: "https://www.windy.com/fr/-Webcams/France/Provence-Alpes-Cote-d-Azur/Antibes/webcams" },
  { id: "wc-sete", nom: "Sète - Languedoc", lat: 43.401, lon: 3.697,
    src: "https://www.windy.com/embed/webcams/player/1527508801.html",
    ext: "https://www.windy.com/fr/-Webcams/France/Occitanie/Sete/webcams" },
  // Corse
  { id: "wc-ajaccio", nom: "Ajaccio - Golfe", lat: 41.919, lon: 8.738,
    src: "https://www.windy.com/embed/webcams/player/1563667201.html",
    ext: "https://www.windy.com/fr/-Webcams/France/Corse/Ajaccio/webcams" },
  { id: "wc-bonifacio", nom: "Bonifacio - Bouches", lat: 41.387, lon: 9.159,
    src: "https://www.windy.com/embed/webcams/player/1518307201.html",
    ext: "https://www.windy.com/fr/-Webcams/France/Corse/Bonifacio/webcams" },
  // Atlantique / Basque
  { id: "wc-biarritz", nom: "Biarritz - Grande Plage", lat: 43.480, lon: -1.559,
    src: "https://www.windy.com/embed/webcams/player/1496060571.html",
    ext: "https://www.windy.com/fr/-Webcams/France/Nouvelle-Aquitaine/Biarritz/webcams" },
  { id: "wc-stjeanluz", nom: "Saint-Jean-de-Luz", lat: 43.387, lon: -1.661,
    src: "https://www.windy.com/embed/webcams/player/1499947201.html",
    ext: "https://www.windy.com/fr/-Webcams/France/Nouvelle-Aquitaine/Saint-Jean-de-Luz/webcams" },
  { id: "wc-hossegor", nom: "Hossegor - Surf", lat: 43.660, lon: -1.408,
    src: "https://www.windy.com/embed/webcams/player/1497359581.html",
    ext: "https://www.windy.com/fr/-Webcams/France/Nouvelle-Aquitaine/Hossegor/webcams" },
  { id: "wc-arcachon", nom: "Arcachon - Bassin", lat: 44.660, lon: -1.175,
    src: "https://www.windy.com/embed/webcams/player/1577001601.html",
    ext: "https://www.windy.com/fr/-Webcams/France/Nouvelle-Aquitaine/Arcachon/webcams" },
  { id: "wc-sables", nom: "Les Sables-d'Olonne", lat: 46.497, lon: -1.783,
    src: "https://www.windy.com/embed/webcams/player/1534003201.html",
    ext: "https://www.windy.com/fr/-Webcams/France/Pays-de-la-Loire/Les-Sables-d-Olonne/webcams" },
  // Bretagne
  { id: "wc-quiberon", nom: "Quiberon - Côte sauvage", lat: 47.487, lon: -3.120,
    src: "https://www.windy.com/embed/webcams/player/1572393601.html",
    ext: "https://www.windy.com/fr/-Webcams/France/Bretagne/Quiberon/webcams" },
  { id: "wc-labaule", nom: "La Baule - Grande Plage", lat: 47.285, lon: -2.393,
    src: "https://www.windy.com/embed/webcams/player/1578528001.html",
    ext: "https://www.windy.com/fr/-Webcams/France/Pays-de-la-Loire/La-Baule/webcams" },
  { id: "wc-concarneau", nom: "Concarneau - Finistère", lat: 47.871, lon: -3.920,
    src: "https://www.windy.com/embed/webcams/player/1556150401.html",
    ext: "https://www.windy.com/fr/-Webcams/France/Bretagne/Concarneau/webcams" },
  // Normandie / Nord
  { id: "wc-etretat", nom: "Étretat - Falaises", lat: 49.706, lon: 0.199,
    src: "https://www.windy.com/embed/webcams/player/1543449601.html",
    ext: "https://www.windy.com/fr/-Webcams/France/Normandie/Etretat/webcams" },
];

function makeWebcamIcon() {
  return L.divIcon({
    className: "",
    html: `<div style="width:34px;height:34px;border-radius:10px;background:#7C3AED;border:2px solid white;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 10px rgba(124,58,237,0.6);font-size:17px">📹</div>`,
    iconSize: [34, 34], iconAnchor: [17, 17], popupAnchor: [0, -22],
  });
}
const iconWebcam = makeWebcamIcon();

// ── Panel webcam (bottom sheet) ─────────────────────────────
function WebcamPanel({ cam, onClose }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <div style={{
      position: "absolute", bottom: 0, left: 0, right: 0, zIndex: 3000,
      background: T.card, borderRadius: "16px 16px 0 0",
      boxShadow: "0 -4px 24px rgba(0,0,0,0.6)",
      borderTop: `1px solid ${T.border}`,
      display: "flex", flexDirection: "column",
      maxHeight: "82vh",
    }}>
      {/* Poignée + titre */}
      <div style={{ padding: "12px 16px 10px", flexShrink: 0 }}>
        <div style={{ width: 36, height: 4, background: T.muted, borderRadius: 2, margin: "0 auto 12px" }}/>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 800, color: T.text, display: "flex", alignItems: "center", gap: 7 }}>
              <span style={{ fontSize: 18 }}>📹</span> {cam.nom}
            </div>
            <div style={{ fontSize: 11, color: T.muted, marginTop: 2 }}>
              📡 Webcam live · {cam.lat.toFixed(3)}, {cam.lon.toFixed(3)}
            </div>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: T.muted, cursor: "pointer", fontSize: 22 }}>
            <i className="ti ti-x"/>
          </button>
        </div>
      </div>

      {/* Lecteur */}
      <div style={{ flex: 1, overflow: "hidden", position: "relative", minHeight: 220, maxHeight: 380 }}>
        {!loaded && !failed && (
          <div style={{
            position: "absolute", inset: 0, display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center", gap: 10, color: T.muted,
          }}>
            <i className="ti ti-loader-2" style={{ fontSize: 32, animation: "spin 1s linear infinite" }}/>
            <div style={{ fontSize: 13 }}>Chargement du flux live…</div>
          </div>
        )}
        {!failed ? (
          <iframe
            key={cam.id}
            src={cam.src}
            allow="fullscreen"
            title={cam.nom}
            onLoad={() => setLoaded(true)}
            onError={() => { setFailed(true); setLoaded(false); }}
            style={{
              width: "100%", height: "100%", border: "none",
              opacity: loaded ? 1 : 0, transition: "opacity 0.3s",
              minHeight: 220,
            }}
          />
        ) : (
          <div style={{
            display: "flex", flexDirection: "column", alignItems: "center",
            justifyContent: "center", height: "100%", gap: 12, padding: 24,
          }}>
            <div style={{ fontSize: 36 }}>📡</div>
            <div style={{ fontSize: 14, color: T.text, fontWeight: 700 }}>Flux non disponible</div>
            <div style={{ fontSize: 12, color: T.muted, textAlign: "center" }}>
              La webcam bloque l'intégration directe. Ouvre-la dans Windy pour voir le live.
            </div>
          </div>
        )}
      </div>

      {/* Boutons d'action */}
      <div style={{ padding: "10px 16px 20px", display: "flex", gap: 8, flexShrink: 0 }}>
        <a href={cam.ext} target="_blank" rel="noreferrer" style={{
          flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
          background: "#7C3AED", color: "white", borderRadius: 10, padding: "11px 0",
          fontSize: 13, fontWeight: 700, textDecoration: "none",
        }}>
          <i className="ti ti-external-link"/> Ouvrir sur Windy
        </a>
        <a href={`https://www.google.com/search?q=webcam+live+${encodeURIComponent(cam.nom)}`}
          target="_blank" rel="noreferrer" style={{
            padding: "11px 14px", background: T.surface, color: T.sub,
            border: `1px solid ${T.border}`, borderRadius: 10,
            fontSize: 13, fontWeight: 600, textDecoration: "none",
            display: "flex", alignItems: "center", gap: 5,
          }}>
          <i className="ti ti-search"/> Autres
        </a>
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ── Constantes formulaire rapide ────────────────────────────
const VIS_OPTS = [
  { id: "public",  emoji: "🌍", label: "Public"  },
  { id: "friends", emoji: "👥", label: "Amis"    },
  { id: "private", emoji: "🔒", label: "Privé"   },
];
const QUICK_ESP = ["Mérou", "Dorade", "Bar", "Poulpe", "Denti", "Sarde", "Loup"];

// ── Saisie rapide depuis la carte ───────────────────────────
function QuickCatchSheet({ prefill, pickedPos, onClose, onSaved, user }) {
  const [especes, setEspeces] = useState([]);
  const [customEsp, setCustomEsp]     = useState("");
  const [depth, setDepth]             = useState("");
  const [duration, setDuration]       = useState("");
  const [comment, setComment]         = useState("");
  const [vis, setVis]                 = useState("public");
  const [saving, setSaving]           = useState(false);

  const toggleEsp = (nom) => {
    if (especes.find(e => e.nom === nom)) setEspeces(especes.filter(e => e.nom !== nom));
    else setEspeces([...especes, { nom, taille: "", poids: "" }]);
  };
  const addCustom = () => {
    const nom = customEsp.trim();
    if (!nom || especes.find(e => e.nom === nom)) return;
    setEspeces([...especes, { nom, taille: "", poids: "" }]);
    setCustomEsp("");
  };
  const updEsp = (nom, field, val) =>
    setEspeces(especes.map(e => e.nom === nom ? { ...e, [field]: val } : e));

  const save = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("temoignage").insert({
      user_id:      user.id,
      lat:          pickedPos?.lat ?? null,
      lon:          pickedPos?.lon ?? null,
      spot_nom:     prefill?.nom || prefill?.spot_nom || null,
      prises:       especes,
      depth_m:      depth    ? parseFloat(depth)    : null,
      duration_min: duration ? parseInt(duration)   : null,
      comment:      comment || null,
      visibility:   vis,
      public:       vis === "public",
    });
    setSaving(false);
    if (!error) { onSaved?.(); onClose(); }
  };

  return (
    <div style={{
      position: "absolute", bottom: 0, left: 0, right: 0, zIndex: 3000,
      background: T.card, borderRadius: "16px 16px 0 0",
      maxHeight: "78vh", overflow: "hidden", display: "flex", flexDirection: "column",
      boxShadow: "0 -4px 24px rgba(0,0,0,0.6)", borderTop: `1px solid ${T.border}`,
    }}>
      {/* Poignée + titre */}
      <div style={{ padding: "12px 16px 0", flexShrink: 0 }}>
        <div style={{ width: 36, height: 4, background: T.muted, borderRadius: 2, margin: "0 auto 12px" }}/>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <div style={{ fontSize: 15, fontWeight: 800, color: T.text }}>📝 Saisir une sortie</div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: T.muted, cursor: "pointer", fontSize: 20 }}>
            <i className="ti ti-x"/>
          </button>
        </div>
        {prefill?.nom && (
          <div style={{ fontSize: 12, color: T.accent, marginBottom: 8 }}>
            <i className="ti ti-map-pin"/> {prefill.nom}
          </div>
        )}
      </div>

      {/* Corps scrollable */}
      <div style={{ overflowY: "auto", flex: 1, padding: "0 16px 12px" }}>

        {/* GPS */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 11, color: T.muted, fontWeight: 700, marginBottom: 6, letterSpacing: 0.5 }}>POSITION GPS</div>
          {pickedPos ? (
            <div style={{ background: T.surface, borderRadius: 8, padding: "8px 12px", fontSize: 12, color: T.success, display: "flex", gap: 6, alignItems: "center" }}>
              <i className="ti ti-point-filled" style={{ fontSize: 10 }}/>
              {pickedPos.lat.toFixed(5)}, {pickedPos.lon.toFixed(5)}
            </div>
          ) : (
            <div style={{ background: T.accentBg, borderRadius: 8, padding: "8px 12px", fontSize: 12, color: T.accent, border: `1px dashed ${T.accent}60`, fontWeight: 600 }}>
              👆 Touche la carte au-dessus pour placer le point
            </div>
          )}
        </div>

        {/* Espèces */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 11, color: T.muted, fontWeight: 700, marginBottom: 8, letterSpacing: 0.5 }}>ESPÈCES</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
            {QUICK_ESP.map(nom => {
              const sel = !!especes.find(e => e.nom === nom);
              return (
                <button key={nom} onClick={() => toggleEsp(nom)} style={{
                  padding: "5px 11px", borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: "pointer",
                  border: `1px solid ${sel ? T.accent : T.border}`,
                  background: sel ? T.accentBg : "none", color: sel ? T.accent : T.sub,
                }}>🐟 {nom}</button>
              );
            })}
          </div>
          {/* Espèce custom */}
          <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
            <input value={customEsp} onChange={e => setCustomEsp(e.target.value)}
              onKeyDown={e => e.key === "Enter" && addCustom()}
              placeholder="Autre espèce…"
              style={{ flex: 1, padding: "7px 10px", borderRadius: 8, border: `1px solid ${T.border}`, background: T.surface, color: T.text, fontSize: 13, outline: "none" }}/>
            <button onClick={addCustom} style={{ padding: "7px 12px", borderRadius: 8, background: T.accent, color: "white", border: "none", cursor: "pointer", fontSize: 13, fontWeight: 700 }}>+</button>
          </div>
          {/* Taille/poids par espèce */}
          {especes.map(e => (
            <div key={e.nom} style={{ display: "flex", gap: 8, marginTop: 6, alignItems: "center" }}>
              <div style={{ fontSize: 12, color: T.accent, fontWeight: 600, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                🐟 {e.nom}
              </div>
              <input value={e.taille} onChange={ev => updEsp(e.nom, "taille", ev.target.value)}
                placeholder="cm" type="number"
                style={{ width: 55, padding: "5px 8px", borderRadius: 6, border: `1px solid ${T.border}`, background: T.surface, color: T.text, fontSize: 12, outline: "none" }}/>
              <input value={e.poids} onChange={ev => updEsp(e.nom, "poids", ev.target.value)}
                placeholder="kg" type="number" step="0.1"
                style={{ width: 55, padding: "5px 8px", borderRadius: 6, border: `1px solid ${T.border}`, background: T.surface, color: T.text, fontSize: 12, outline: "none" }}/>
              <button onClick={() => setEspeces(especes.filter(x => x.nom !== e.nom))}
                style={{ background: "none", border: "none", color: T.muted, cursor: "pointer", padding: 2 }}>
                <i className="ti ti-x" style={{ fontSize: 12 }}/>
              </button>
            </div>
          ))}
        </div>

        {/* Profondeur + Durée */}
        <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11, color: T.muted, fontWeight: 700, marginBottom: 5, letterSpacing: 0.5 }}>PROFONDEUR</div>
            <input value={depth} onChange={e => setDepth(e.target.value)} type="number" placeholder="m"
              style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: `1px solid ${T.border}`, background: T.surface, color: T.text, fontSize: 14, boxSizing: "border-box", outline: "none" }}/>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11, color: T.muted, fontWeight: 700, marginBottom: 5, letterSpacing: 0.5 }}>DURÉE</div>
            <input value={duration} onChange={e => setDuration(e.target.value)} type="number" placeholder="min"
              style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: `1px solid ${T.border}`, background: T.surface, color: T.text, fontSize: 14, boxSizing: "border-box", outline: "none" }}/>
          </div>
        </div>

        {/* Commentaire */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 11, color: T.muted, fontWeight: 700, marginBottom: 5, letterSpacing: 0.5 }}>COMMENTAIRE</div>
          <textarea value={comment} onChange={e => setComment(e.target.value)} rows={2}
            placeholder="Conditions, observations…"
            style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: `1px solid ${T.border}`, background: T.surface, color: T.text, fontSize: 13, resize: "none", boxSizing: "border-box", outline: "none" }}/>
        </div>

        {/* Visibilité */}
        <div style={{ marginBottom: 8 }}>
          <div style={{ fontSize: 11, color: T.muted, fontWeight: 700, marginBottom: 6, letterSpacing: 0.5 }}>VISIBILITÉ</div>
          <div style={{ display: "flex", gap: 6 }}>
            {VIS_OPTS.map(opt => (
              <button key={opt.id} onClick={() => setVis(opt.id)} style={{
                flex: 1, padding: "8px 4px", borderRadius: 10, cursor: "pointer",
                border: `1.5px solid ${vis === opt.id ? T.accent : T.border}`,
                background: vis === opt.id ? T.accentBg : T.surface,
                display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
              }}>
                <span style={{ fontSize: 16 }}>{opt.emoji}</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: vis === opt.id ? T.accent : T.sub }}>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bouton enregistrer */}
      <div style={{ padding: "12px 16px 28px", borderTop: `1px solid ${T.border}`, flexShrink: 0 }}>
        <button onClick={save} disabled={saving} style={{
          display: "block", width: "100%", padding: "13px 0",
          background: T.accent, color: "white", border: "none", borderRadius: 10,
          fontSize: 15, fontWeight: 700, cursor: saving ? "default" : "pointer",
          opacity: saving ? 0.7 : 1,
        }}>
          {saving ? "Enregistrement…" : "✓ Enregistrer la sortie"}
        </button>
      </div>
    </div>
  );
}

// ── Card de prise dans le fil ───────────────────────────────
function CatchCard({ prise, userPos, currentUser, follows, onFollow, isFavori, onToggleFavori }) {
  const especes = getEspeces(prise.prises);
  const dist = userPos && prise.lat && prise.lon
    ? distKm(userPos.lat, userPos.lon, prise.lat, prise.lon) : null;
  const initials = (prise.profil?.pseudo || "?").slice(0,2).toUpperCase();
  const isOwn     = currentUser && prise.user_id === currentUser.id;
  const isFollowed = prise.user_id && follows?.has(prise.user_id);
  const isFriendsOnly = prise.visibility === "friends";

  return (
    <div style={{
      background: T.card, borderRadius: 14, overflow: "hidden",
      border: isFriendsOnly ? `1px solid ${T.accent}50` : `1px solid ${T.border}`,
      marginBottom: 12,
    }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px 10px" }}>
        <div style={{
          width: 36, height: 36, borderRadius: "50%",
          background: T.accentBg, border: `1.5px solid ${T.accent}`,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 13, fontWeight: 700, color: T.accent, flexShrink: 0, overflow: "hidden",
        }}>
          {prise.profil?.avatar_url
            ? <img src={prise.profil.avatar_url} style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }}/>
            : initials}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: T.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", display: "flex", alignItems: "center", gap: 6 }}>
            {prise.profil?.pseudo || "Chasseur"}
            {isFriendsOnly && <span style={{ fontSize: 10, color: T.accent, fontWeight: 500 }}>👥 amis</span>}
          </div>
          <div style={{ fontSize: 11, color: T.sub, display: "flex", gap: 8, marginTop: 1, flexWrap: "wrap" }}>
            {dist !== null && (
              <span><i className="ti ti-map-pin" style={{ fontSize: 10 }}/> {fmtDist(dist)}</span>
            )}
            {prise.spot_nom && (
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                <i className="ti ti-anchor" style={{ fontSize: 10 }}/> {prise.spot_nom}
              </span>
            )}
            {prise.depth_m && (
              <span><i className="ti ti-arrow-down" style={{ fontSize: 10, color: T.accent }}/> {prise.depth_m}m</span>
            )}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
          <div style={{ fontSize: 11, color: T.muted }}>{fmtDate(prise.created_at)}</div>
          {/* Bouton Suivre (si connecté, pas soi-même, pas déjà suivi) */}
          {currentUser && !isOwn && onFollow && (
            <button onClick={() => onFollow(prise.user_id, isFollowed)} style={{
              padding: "2px 9px", borderRadius: 12, fontSize: 11, fontWeight: 600, cursor: "pointer",
              border: `1px solid ${isFollowed ? T.border : T.accent}`,
              background: isFollowed ? T.surface : T.accentBg,
              color: isFollowed ? T.muted : T.accent,
            }}>
              {isFollowed ? "✓ Abonné" : "+ Suivre"}
            </button>
          )}
        </div>
      </div>

      {/* Média */}
      {prise.video_url && (
        <div style={{ width: "100%", overflow: "hidden" }}>
          <video src={prise.video_url} controls style={{ width: "100%", maxHeight: 240, display: "block", background: "#000" }}/>
        </div>
      )}
      {!prise.video_url && prise.photo_url && (
        <div style={{ width: "100%", maxHeight: 240, overflow: "hidden" }}>
          <img src={prise.photo_url} alt="prise"
            style={{ width: "100%", height: 240, objectFit: "cover", display: "block" }}/>
        </div>
      )}

      {/* Espèces + commentaire */}
      <div style={{ padding: "10px 14px 14px" }}>
        {especes.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: prise.comment ? 8 : 0 }}>
            {especes.map((e, i) => (
              <span key={i} style={{
                background: T.accentBg, color: T.accent,
                fontSize: 12, fontWeight: 600, borderRadius: 20,
                padding: "3px 10px", border: `1px solid ${T.accent}30`,
              }}>
                🐟 {e}
              </span>
            ))}
          </div>
        )}
        {prise.comment && (
          <p style={{ fontSize: 13, color: T.sub, margin: 0, lineHeight: 1.5 }}>{prise.comment}</p>
        )}
        {!prise.photo_url && !prise.video_url && especes.length === 0 && !prise.comment && (
          <div style={{ fontSize: 12, color: T.muted }}>Prise partagée</div>
        )}
      </div>
      {/* Favori spot */}
      {(prise.spot_nom || (prise.lat && prise.lon)) && (
        <div style={{ borderTop: `1px solid ${T.border}`, padding: "6px 10px" }}>
          <button
            onClick={() => onToggleFavori?.({ spot_nom: prise.spot_nom, lat: prise.lat, lng: prise.lon })}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              background: "none", border: "none", cursor: "pointer", padding: "4px 8px", borderRadius: 8,
              color: isFavori?.({ spot_nom: prise.spot_nom, lat: prise.lat, lng: prise.lon }) ? T.accent : T.muted,
              fontSize: 12, fontWeight: 600,
            }}
          >
            <i className={`ti ${isFavori?.({ spot_nom: prise.spot_nom, lat: prise.lat, lng: prise.lon }) ? "ti-bookmark-filled" : "ti-bookmark"}`} style={{ fontSize: 16 }}/>
            {isFavori?.({ spot_nom: prise.spot_nom, lat: prise.lat, lng: prise.lon })
              ? "Spot favori ✓"
              : `${prise.spot_nom ? `Favoriser "${prise.spot_nom}"` : "Favoriser ce spot"}`}
          </button>
        </div>
      )}
    </div>
  );
}

// ── Panel spot — prises récentes ────────────────────────────
function SpotPanel({ spot, userPos, onClose, onAddCatch, isFav, onToggleFav }) {
  const [recentPrises, setRecentPrises] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!spot.lat || !spot.lon) { setLoading(false); return; }
    supabase.from("temoignage")
      .select("id, lat, lon, prises, photo_url, video_url, created_at, comment, profil:profil_public(pseudo, avatar_url)")
      .or('visibility.eq.public,"public".eq.true')
      .not("lat", "is", null)
      .order("created_at", { ascending: false })
      .limit(50)
      .then(({ data }) => {
        const nearby = (data || []).filter(p =>
          p.lat && p.lon && distKm(spot.lat, spot.lon, p.lat, p.lon) < 5
        ).slice(0, 6);
        setRecentPrises(nearby);
        setLoading(false);
      });
  }, [spot]);

  const dist = userPos && spot.lat && spot.lon
    ? distKm(userPos.lat, userPos.lon, spot.lat, spot.lon) : null;

  return (
    <div style={{
      position: "absolute", bottom: 0, left: 0, right: 0, zIndex: 2000,
      background: T.card, borderRadius: "16px 16px 0 0",
      maxHeight: "70vh", overflow: "hidden", display: "flex", flexDirection: "column",
      boxShadow: "0 -4px 20px rgba(0,0,0,0.5)", borderTop: `1px solid ${T.border}`,
    }}>
      <div style={{ padding: "16px 16px 0", flexShrink: 0 }}>
        <div style={{ width: 36, height: 4, background: T.muted, borderRadius: 2, margin: "0 auto 14px" }}/>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
          <div>
            <div style={{ fontSize: 17, fontWeight: 800, color: T.text }}>{spot.nom}</div>
            <div style={{ fontSize: 12, color: T.sub, marginTop: 3, display: "flex", gap: 10 }}>
              <span><i className="ti ti-map-pin" style={{ fontSize: 11 }}/> {spot.region || "Zone côtière"}</span>
              {dist !== null && <span><i className="ti ti-navigation" style={{ fontSize: 11 }}/> {fmtDist(dist)}</span>}
            </div>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            {onToggleFav && (
              <button onClick={() => onToggleFav(spot.id, isFav)} title={isFav ? "Retirer des favoris" : "Ajouter aux favoris"} style={{
                background: "none", border: "none", cursor: "pointer", fontSize: 20, padding: 4,
                color: isFav ? "#F59E0B" : T.muted,
              }}>
                <i className={`ti ti-star${isFav ? "-filled" : ""}`}/>
              </button>
            )}
            <button onClick={onClose} style={{ background: "none", border: "none", color: T.muted, cursor: "pointer", fontSize: 20, padding: 4 }}>
              <i className="ti ti-x"/>
            </button>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
          {spot.profondeur_max && (
            <div style={{ background: T.surface, borderRadius: 8, padding: "5px 10px", fontSize: 12, color: T.sub }}>
              <i className="ti ti-arrow-down" style={{ color: T.accent }}/> {spot.profondeur_max}m
            </div>
          )}
          {spot.visibilite_moy && (
            <div style={{ background: T.surface, borderRadius: 8, padding: "5px 10px", fontSize: 12, color: T.sub }}>
              <i className="ti ti-eye" style={{ color: T.accent }}/> Visib. {spot.visibilite_moy}m
            </div>
          )}
          {spot.difficulte && (
            <div style={{ background: T.surface, borderRadius: 8, padding: "5px 10px", fontSize: 12, color: T.sub }}>
              Niv. {spot.difficulte}
            </div>
          )}
        </div>
      </div>

      {/* Dernières prises sur ce spot */}
      <div style={{ overflowY: "auto", flex: 1, padding: "0 16px" }}>
        {loading ? (
          <div style={{ fontSize: 13, color: T.muted, padding: "8px 0" }}>Chargement…</div>
        ) : recentPrises.length > 0 ? (
          <>
            <div style={{ fontSize: 12, fontWeight: 700, color: T.sub, marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 }}>
              Dernières prises sur ce spot
            </div>
            {recentPrises.map(p => {
              const esp = getEspeces(p.prises);
              return (
                <div key={p.id} style={{ display: "flex", gap: 10, marginBottom: 10, alignItems: "flex-start" }}>
                  <div style={{
                    width: 30, height: 30, borderRadius: "50%", flexShrink: 0,
                    background: T.surface, border: `1px solid ${T.border}`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 11, fontWeight: 700, color: T.accent,
                  }}>
                    {(p.profil?.pseudo || "?").slice(0,2).toUpperCase()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: T.text }}>{p.profil?.pseudo || "Chasseur"}</div>
                    <div style={{ fontSize: 11, color: T.sub }}>
                      {esp.length > 0 ? esp.slice(0,2).join(", ") : "Prise"}
                    </div>
                  </div>
                  <div style={{ fontSize: 11, color: T.muted, flexShrink: 0 }}>{fmtDate(p.created_at)}</div>
                </div>
              );
            })}
          </>
        ) : (
          <div style={{ fontSize: 12, color: T.muted, padding: "4px 0 8px", fontStyle: "italic" }}>
            Aucune prise récente sur ce spot — sois le premier !
          </div>
        )}
      </div>

      <div style={{ padding: "12px 16px 28px", flexShrink: 0, borderTop: `1px solid ${T.border}` }}>
        <button onClick={() => onAddCatch(spot)} style={{
          display: "block", width: "100%", padding: "12px 0",
          background: T.accent, color: "white", border: "none", borderRadius: 10,
          fontSize: 14, fontWeight: 700, cursor: "pointer",
        }}>
          <i className="ti ti-plus"/> Ajouter une prise ici
        </button>
      </div>
    </div>
  );
}

// ── Charger magasins Overpass ───────────────────────────────
async function fetchShops(lat, lon, radiusKm = 80) {
  const r = radiusKm * 1000;
  const query = `[out:json][timeout:15];(node["shop"="diving"](around:${r},${lat},${lon});node["sport"="diving"](around:${r},${lat},${lon});node["name"~"plongée|plongee|chasse|diving|apnée|apnee",i](around:${r},${lat},${lon}););out body;`;
  try {
    const res = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: query });
    const data = await res.json();
    return (data.elements || []).filter(e => e.lat && e.lon).map(e => ({
      id: e.id, lat: e.lat, lon: e.lon,
      nom: e.tags?.name || "Magasin plongée",
      adresse: [e.tags?.["addr:street"], e.tags?.["addr:city"]].filter(Boolean).join(", "),
      tel: e.tags?.phone || null,
      site: e.tags?.website || null,
    }));
  } catch { return []; }
}

// ── Composant principal ─────────────────────────────────────
export default function Decouvrir() {
  const { user } = useAuth();
  const { isFavori, toggleFavori } = useFavoris();
  const [view, setView]         = useState("fil");   // "fil" | "carte"
  const [spots, setSpots]       = useState([]);
  const [prises, setPrises]     = useState([]);
  const [alertes, setAlertes]   = useState([]);
  const [shops, setShops]       = useState([]);
  const [shopsLoading, setShopsLoading] = useState(false);
  const [partenaires, setPartenaires] = useState([]);
  const [partenairesLoaded, setPartenairesLoaded] = useState(false);
  const [userPos, setUserPos]   = useState(null);
  const [flyTo, setFlyTo]       = useState(null);
  const [selectedSpot, setSelectedSpot] = useState(null);
  const [search, setSearch]     = useState("");
  const [searching, setSearching] = useState(false);
  const [filter, setFilter]     = useState("tous");
  const [liveCount, setLiveCount] = useState(0);
  const [follows, setFollows]   = useState(new Set());   // IDs des gens suivis
  const [favSpots, setFavSpots] = useState(new Set());   // IDs des spots favoris
  const [quickCatch, setQuickCatch] = useState(null);    // { prefill } | null
  const [pickedPos, setPickedPos]   = useState(null);    // { lat, lon } posé sur la carte
  const [selectedWebcam, setSelectedWebcam] = useState(null); // webcam ouverte
  const mapRef = useRef(null);

  const DEFAULT = { lat: 46.4943, lon: -1.7977 };

  const TEMOIGNAGE_SELECT = "id, user_id, lat, lon, prises, photo_url, video_url, created_at, comment, spot_nom, depth_m, duration_min, visibility, profil:profil_public(pseudo, avatar_url)";

  // ── Charger les abonnements ─────────────────────────────────
  useEffect(() => {
    if (!user) return;
    supabase.from("suivi").select("suivi_id").eq("follower_id", user.id)
      .then(({ data }) => setFollows(new Set((data || []).map(r => r.suivi_id))));
  }, [user]);

  // ── Charger les spots favoris ───────────────────────────────
  useEffect(() => {
    if (!user) return;
    supabase.from("spot_favori").select("spot_id").eq("user_id", user.id)
      .then(({ data }) => setFavSpots(new Set((data || []).map(r => r.spot_id))));
  }, [user]);

  const handleToggleFav = async (spotId, isAlreadyFav) => {
    if (!user || !spotId) return;
    if (isAlreadyFav) {
      await supabase.from("spot_favori").delete().eq("user_id", user.id).eq("spot_id", spotId);
      setFavSpots(prev => { const s = new Set(prev); s.delete(spotId); return s; });
    } else {
      await supabase.from("spot_favori").insert({ user_id: user.id, spot_id: spotId });
      setFavSpots(prev => new Set([...prev, spotId]));
    }
  };

  // ── Chargement initial ─────────────────────────────────────
  useEffect(() => {
    // Spots référencés
    supabase.from("spot").select("*").limit(200).then(({ data }) => setSpots(data || []));

    // Alertes actives
    supabase.from("alerte_zone")
      .select("*")
      .gt("expire_at", new Date().toISOString())
      .then(({ data }) => setAlertes(data || []));
  }, []);

  // ── Chargement prises (publiques + amis si connecté) ───────
  useEffect(() => {
    const load = async () => {
      // 1. Prises publiques (visibility='public' OU public=true pour rétrocompat)
      const { data: pub } = await supabase.from("temoignage")
        .select(TEMOIGNAGE_SELECT)
        .or('visibility.eq.public,"public".eq.true')
        .neq("masked", true)
        .order("created_at", { ascending: false })
        .limit(300);

      let merged = pub || [];

      // 2. Prises "amis" des gens suivis (si connecté et has follows)
      if (user && follows.size > 0) {
        const followArr = [...follows];
        const { data: friendPosts } = await supabase.from("temoignage")
          .select(TEMOIGNAGE_SELECT)
          .eq("visibility", "friends")
          .in("user_id", followArr)
          .not("lat", "is", null)
          .order("created_at", { ascending: false })
          .limit(200);

        if (friendPosts?.length) {
          const seen = new Set(merged.map(p => p.id));
          const unique = friendPosts.filter(p => !seen.has(p.id));
          merged = [...merged, ...unique].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        }
      }

      setPrises(merged);
      setLiveCount(merged.length);
    };

    load();
  }, [user, follows]);

  // ── Follow / Unfollow ──────────────────────────────────────
  const handleFollow = async (targetId, isFollowed) => {
    if (!user || !targetId) return;
    if (isFollowed) {
      await supabase.from("suivi").delete().eq("follower_id", user.id).eq("suivi_id", targetId);
      setFollows(prev => { const s = new Set(prev); s.delete(targetId); return s; });
      // Retirer les posts "amis" de cet utilisateur du fil
      setPrises(prev => prev.filter(p => !(p.user_id === targetId && p.visibility === "friends")));
    } else {
      await supabase.from("suivi").insert({ follower_id: user.id, suivi_id: targetId });
      setFollows(prev => new Set([...prev, targetId]));
      // Charger les posts amis de ce nouvel abonné
      const { data } = await supabase.from("temoignage")
        .select(TEMOIGNAGE_SELECT)
        .eq("visibility", "friends")
        .eq("user_id", targetId)
        .neq("masked", true)
        .not("lat", "is", null)
        .order("created_at", { ascending: false })
        .limit(50);
      if (data?.length) {
        setPrises(prev => {
          const seen = new Set(prev.map(p => p.id));
          const fresh = data.filter(p => !seen.has(p.id));
          return [...fresh, ...prev].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        });
      }
    }
  };

  // ── Realtime : nouvelles prises ────────────────────────────
  useEffect(() => {
    const channel = supabase.channel("decouvrir_live")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "temoignage" },
        async (payload) => {
          const row = payload.new;
          const isPublic  = row.public || row.visibility === "public";
          const isFriends = row.visibility === "friends";
          const fromFollow = follows.has(row.user_id);
          if (!isPublic && !(isFriends && fromFollow)) return;
          const { data: profil } = await supabase
            .from("profil_public").select("pseudo, avatar_url")
            .eq("user_id", row.user_id).single();
          setPrises(prev => [{ ...row, profil: profil || null }, ...prev]);
          setLiveCount(prev => prev + 1);
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "temoignage" },
        (payload) => {
          const row = payload.new;
          const isVisible = (row.public || row.visibility === "public")
            || (row.visibility === "friends" && follows.has(row.user_id));
          if (isVisible) {
            setPrises(prev => {
              const exists = prev.find(p => p.id === row.id);
              if (exists) return prev.map(p => p.id === row.id ? { ...p, ...row } : p);
              return prev;
            });
          } else {
            setPrises(prev => prev.filter(p => p.id !== row.id));
            setLiveCount(prev => Math.max(0, prev - 1));
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "temoignage" },
        (payload) => {
          const id = payload.old?.id;
          if (!id) return;
          setPrises(prev => prev.filter(p => p.id !== id));
          setLiveCount(prev => Math.max(0, prev - 1));
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [follows]);

  // ── Géolocalisation ────────────────────────────────────────
  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      pos => setUserPos({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      () => {}
    );
  }, []);

  // ── Partenaires Supabase (chargés une fois) ────────────────
  useEffect(() => {
    supabase.from("partenaire")
      .select("id, nom, type, lat, lon, region, adresse, telephone, lien, premium, logo_url, description")
      .eq("actif", true)
      .order("premium", { ascending: false })
      .then(({ data, error }) => {
        setPartenaires(data || []);
        setPartenairesLoaded(true);
      });
  }, []);

  // ── Magasins Overpass (fallback si table partenaire vide) ──
  useEffect(() => {
    if (filter !== "magasins" && filter !== "tous") return;
    if (!partenairesLoaded) return;
    if (shops.length > 0 || partenaires.length > 0) return;
    const pos = userPos || DEFAULT;
    setShopsLoading(true);
    fetchShops(pos.lat, pos.lon).then(r => { setShops(r); setShopsLoading(false); });
  }, [filter, userPos, partenairesLoaded, partenaires.length]);

  // ── Tri par proximité ──────────────────────────────────────
  const prisesSorted = [...prises].sort((a, b) => {
    if (!userPos) return 0;
    const da = (a.lat && a.lon) ? distKm(userPos.lat, userPos.lon, a.lat, a.lon) : 9999;
    const db = (b.lat && b.lon) ? distKm(userPos.lat, userPos.lon, b.lat, b.lon) : 9999;
    return da - db;
  });

  // ── Recherche de ville ─────────────────────────────────────
  const searchPlace = useCallback(async () => {
    if (!search.trim()) return;
    setSearching(true);
    try {
      const headers = { "User-Agent": "SpearMeet/1.0", "Accept-Language": "fr" };
      // 1. Chercher d'abord la ville exacte
      const rGeneral = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(search.trim())}&format=json&countrycodes=fr&limit=5`,
        { headers }
      ).then(r => r.json()).catch(() => []);

      const city = (rGeneral || [])[0];
      if (!city) { setSearching(false); return; }

      // 2. Chercher une plage/port dans la bounding box de cette ville
      const bb = city.boundingbox; // [south, north, west, east]
      if (bb) {
        const rCoast = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(search.trim() + " plage")}&format=json&bounded=1&viewbox=${bb[2]},${bb[0]},${bb[3]},${bb[1]}&limit=5`,
          { headers }
        ).then(r => r.json()).catch(() => []);
        const coastTypes = ["beach","bay","cape","harbour","port","cove","coastline","marina","pier"];
        const hit = (rCoast || []).find(r =>
          coastTypes.some(t => r.type===t||r.class===t) ||
          (r.display_name||"").toLowerCase().includes("plage") ||
          (r.display_name||"").toLowerCase().includes("calanque") ||
          (r.display_name||"").toLowerCase().includes("port")
        );
        if (hit) {
          setFlyTo({ lat: parseFloat(hit.lat), lon: parseFloat(hit.lon) });
          setView("carte");
          setSearching(false);
          return;
        }
      }
      // Fallback : centre de la ville
      setFlyTo({ lat: parseFloat(city.lat), lon: parseFloat(city.lon) });
      setView("carte");
    } catch {}
    setSearching(false);
  }, [search]);

  const center = userPos ? [userPos.lat, userPos.lon] : [DEFAULT.lat, DEFAULT.lon];

  const FILTERS = [
    { id: "tous",     label: "Tout",     icon: "ti-layout-grid" },
    { id: "spots",    label: "Spots",    icon: "ti-map-pin" },
    { id: "favoris",  label: "Favoris",  icon: "ti-star" },
    { id: "prises",   label: "Prises",   icon: "ti-fish" },
    { id: "magasins", label: "Magasins", icon: "ti-building-store" },
    { id: "webcams",  label: "Webcams",  icon: "ti-video" },
  ];

  const localCount = userPos
    ? prisesSorted.filter(p => p.lat && p.lon && distKm(userPos.lat, userPos.lon, p.lat, p.lon) < 100).length
    : 0;

  return (
    <div style={{ fontFamily: "system-ui", height: "auto", display: "flex", flexDirection: "column", background: T.bg }}>

      {/* ── Header ─────────────────────────────────────────── */}
      <div style={{ background: T.nav, padding: "14px 16px 10px", borderBottom: `1px solid ${T.border}`, flexShrink: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: T.text, fontFamily: '"Bebas Neue", system-ui, sans-serif', lineHeight: 1 }}>
              Découvrir
            </div>
            {/* Badge temps réel */}
            <div style={{ fontSize: 11, color: T.sub, marginTop: 2, display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#22C55E", display: "inline-block" }}/>
              {liveCount} prise{liveCount !== 1 ? "s" : ""} partagée{liveCount !== 1 ? "s" : ""} · Temps réel
            </div>
          </div>
          {/* Toggle Fil / Carte */}
          <div style={{ display: "flex", background: T.surface, borderRadius: 10, padding: 3, gap: 2 }}>
            {[["fil","ti-layout-list","Fil"], ["carte","ti-map-2","Carte"]].map(([id, icon, label]) => (
              <button key={id} onClick={() => setView(id)} style={{
                display: "flex", alignItems: "center", gap: 5,
                padding: "5px 12px", borderRadius: 8,
                background: view === id ? T.accent : "none",
                color: view === id ? "white" : T.sub,
                border: "none", fontSize: 12, fontWeight: 600, cursor: "pointer",
              }}>
                <i className={`ti ${icon}`} style={{ fontSize: 14 }}/> {label}
              </button>
            ))}
          </div>
        </div>

        {/* Barre de recherche */}
        <div style={{ display: "flex", gap: 8, marginBottom: view === "carte" ? 10 : 0 }}>
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            onKeyDown={e => e.key === "Enter" && searchPlace()}
            placeholder={view === "fil" ? "Rechercher une zone, un spot…" : "Rechercher une ville, une zone…"}
            style={{
              flex: 1, padding: "9px 14px", borderRadius: 10,
              border: `1px solid ${T.border}`, background: T.surface,
              color: T.text, fontSize: 14, outline: "none",
            }}
          />
          <button onClick={searchPlace} disabled={searching} style={{
            background: T.accent, border: "none", color: "white",
            borderRadius: 10, padding: "9px 14px", cursor: "pointer", fontSize: 14,
          }}>
            <i className={`ti ti-${searching ? "loader" : "search"}`}/>
          </button>
        </div>

        {/* Filtres carte */}
        {view === "carte" && (
          <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2 }}>
            {FILTERS.map(({ id, label, icon }) => (
              <button key={id} onClick={() => { setFilter(id); setSelectedWebcam(null); }} style={{
                display: "flex", alignItems: "center", gap: 5,
                padding: "5px 11px", borderRadius: 20, flexShrink: 0,
                border: `1px solid ${filter === id ? T.accent : T.border}`,
                background: filter === id ? T.accentBg : "none",
                color: filter === id ? T.accent : T.sub,
                fontSize: 12, fontWeight: 600, cursor: "pointer",
              }}>
                <i className={`ti ${icon}`} style={{ fontSize: 13 }}/>{label}
              </button>
            ))}
          </div>
        )}
        {view === "carte" && filter === "magasins" && shopsLoading && (
          <div style={{ marginTop: 8, fontSize: 12, color: T.warn }}>
            <i className="ti ti-loader"/> Recherche des magasins…
          </div>
        )}
      </div>

      {/* ── VUE FIL ──────────────────────────────────────── */}
      {view === "fil" && (
        <div style={{ flex: 1, overflowY: "auto", padding: "14px 14px 20px" }}>

          {/* Bandeau position */}
          {userPos && localCount > 0 && (
            <div style={{
              background: T.accentBg, border: `1px solid ${T.accent}30`,
              borderRadius: 10, padding: "8px 12px", marginBottom: 14,
              display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: T.accent,
            }}>
              <i className="ti ti-current-location" style={{ fontSize: 14 }}/>
              {localCount} prise{localCount !== 1 ? "s" : ""} dans un rayon de 100 km · Locales d'abord
            </div>
          )}

          {prisesSorted.length === 0 && (
            <div style={{ textAlign: "center", color: T.muted, marginTop: 60 }}>
              <i className="ti ti-fish-off" style={{ fontSize: 40 }}/>
              <div style={{ marginTop: 12, fontSize: 14 }}>Aucune prise partagée pour l'instant</div>
              <div style={{ fontSize: 12, marginTop: 4 }}>Ajoute une prise publique dans ton Carnet !</div>
            </div>
          )}

          {prisesSorted.map(p => (
            <CatchCard key={p.id} prise={p} userPos={userPos}
              currentUser={user} follows={follows} onFollow={handleFollow}
              isFavori={isFavori} onToggleFavori={toggleFavori}/>
          ))}
        </div>
      )}

      {/* ── VUE CARTE ─────────────────────────────────────── */}
      {view === "carte" && (
        <div style={{ flex: 1, position: "relative", minHeight: 400 }}>
          <MapContainer
            center={center} zoom={9}
            style={{ height: "100%", width: "100%", minHeight: 400 }}
            ref={mapRef} zoomControl={false}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            />
            {flyTo && <FlyToPosition pos={flyTo}/>}
            {/* Capture de position pour la saisie rapide */}
            <MapClickPicker active={!!quickCatch && !pickedPos} onPick={setPickedPos}/>

            {/* Position utilisateur */}
            {userPos && (
              <Marker position={[userPos.lat, userPos.lon]} icon={iconUser}>
                <Popup>📍 Vous êtes ici</Popup>
              </Marker>
            )}

            {/* Spots référencés (+ favoris) */}
            {(filter === "tous" || filter === "spots" || filter === "favoris") && spots
              .filter(spot => filter === "favoris" ? favSpots.has(spot.id) : true)
              .map(spot =>
                spot.lat && spot.lon && (
                  <Marker key={spot.id} position={[spot.lat, spot.lon]}
                    icon={favSpots.has(spot.id) ? makeIcon("#F59E0B") : iconSpot}
                    eventHandlers={{ click: () => setSelectedSpot(spot) }}>
                    <Popup>
                      <div style={{ fontFamily: "system-ui", minWidth: 140 }}>
                        <div style={{ fontWeight: 700, marginBottom: 4, display: "flex", alignItems: "center", gap: 6 }}>
                          {favSpots.has(spot.id) && <span style={{ color: "#F59E0B" }}>⭐</span>}
                          {spot.nom}
                        </div>
                        {spot.description && <div style={{ fontSize: 12, color: "#666" }}>{spot.description?.slice(0,80)}</div>}
                      </div>
                    </Popup>
                  </Marker>
                )
              )
            }

            {/* Prises publiques en temps réel */}
            {(filter === "tous" || filter === "prises") && prises.map(p =>
              p.lat && p.lon && (
                <Marker key={p.id} position={[p.lat, p.lon]}
                  icon={makePriseIcon(getEspeces(p.prises))}>
                  <Popup maxWidth={260} minWidth={220}>
                    <div style={{ fontFamily: "'Outfit', system-ui, sans-serif", width: 240, padding: 0 }}>

                      {/* Média */}
                      {p.video_url && (
                        <div style={{ margin: "-13px -20px 10px", overflow: "hidden", borderRadius: "8px 8px 0 0" }}>
                          <video src={p.video_url} controls style={{ width: "100%", maxHeight: 140, display: "block", background: "#000" }}/>
                        </div>
                      )}
                      {!p.video_url && p.photo_url && (
                        <div style={{ margin: "-13px -20px 10px", overflow: "hidden", borderRadius: "8px 8px 0 0", height: 140 }}>
                          <img src={p.photo_url} alt=""
                            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}/>
                        </div>
                      )}

                      {/* Header chasseur */}
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                        <div style={{
                          width: 30, height: 30, borderRadius: "50%",
                          background: "#EFF6FF", border: "1.5px solid #2563EB",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontSize: 11, fontWeight: 700, color: "#2563EB", flexShrink: 0, overflow: "hidden",
                        }}>
                          {p.profil?.avatar_url
                            ? <img src={p.profil.avatar_url} style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }}/>
                            : (p.profil?.pseudo || "?").slice(0,2).toUpperCase()}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: 13, color: "#111", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {p.profil?.pseudo || "Chasseur"}
                          </div>
                          <div style={{ fontSize: 11, color: "#888" }}>{fmtDate(p.created_at)}</div>
                        </div>
                      </div>

                      {/* Spot */}
                      {p.spot_nom && (
                        <div style={{ fontSize: 12, color: "#555", marginBottom: 8, display: "flex", alignItems: "center", gap: 4 }}>
                          📍 <span style={{ fontWeight: 600 }}>{p.spot_nom}</span>
                        </div>
                      )}

                      {/* Espèces avec taille/poids */}
                      {(() => {
                        const priseArr = typeof p.prises === "string" ? (() => { try { return JSON.parse(p.prises); } catch { return []; } })() : (p.prises || []);
                        return priseArr.length > 0 && (
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 8 }}>
                            {priseArr.map((e, i) => (
                              <div key={i} style={{
                                background: "#EFF6FF", border: "1px solid #2563EB30",
                                borderRadius: 6, padding: "3px 7px", fontSize: 11, color: "#1D4ED8",
                                fontWeight: 600,
                              }}>
                                🐟 {e.nom || e.espece || "Prise"}
                                {e.taille ? <span style={{ fontWeight: 400, color: "#555" }}> {e.taille}cm</span> : ""}
                                {e.poids ? <span style={{ fontWeight: 400, color: "#555" }}> {e.poids}kg</span> : ""}
                              </div>
                            ))}
                          </div>
                        );
                      })()}

                      {/* Infos profondeur / durée */}
                      {(p.depth_m || p.duration_min) && (
                        <div style={{ display: "flex", gap: 12, fontSize: 11, color: "#666", marginBottom: 8 }}>
                          {p.depth_m && <span>⬇️ {p.depth_m} m</span>}
                          {p.duration_min && <span>⏱ {p.duration_min} min</span>}
                        </div>
                      )}

                      {/* Commentaire */}
                      {p.comment && (
                        <div style={{
                          fontSize: 12, color: "#444", fontStyle: "italic",
                          background: "#F8F9FA", borderRadius: 6, padding: "6px 8px",
                          lineHeight: 1.5, borderLeft: "3px solid #2563EB",
                        }}>
                          "{p.comment}"
                        </div>
                      )}
                    </div>
                  </Popup>
                </Marker>
              )
            )}

            {/* Alertes */}
            {alertes.map(a =>
              a.lat && a.lon && (
                <Marker key={a.id} position={[a.lat, a.lon]} icon={iconAlerte}>
                  <Popup>
                    <div style={{ fontFamily: "system-ui", minWidth: 140 }}>
                      <div style={{ fontWeight: 700, color: "#C0392B", marginBottom: 4 }}>⚠️ {a.type}</div>
                      <div style={{ fontSize: 12 }}>{a.description}</div>
                    </div>
                  </Popup>
                </Marker>
              )
            )}

            {/* ── Partenaires Supabase ──────────────────────── */}
            {(filter === "magasins" || filter === "tous") && partenaires.map(p => (
              <Marker key={`part-${p.id}`} position={[p.lat, p.lon]}
                icon={makeShopIcon(p.type, p.premium)}>
                <Popup maxWidth={260} minWidth={220}>
                  <div style={{ fontFamily: "system-ui", width: 240 }}>
                    {p.premium && (
                      <div style={{ margin: "-13px -20px 10px", padding: "6px 12px", background: "linear-gradient(90deg,#B45309,#D97706)", color: "white", fontSize: 11, fontWeight: 700 }}>
                        ⭐ Partenaire Certifié
                      </div>
                    )}
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                      {p.logo_url ? (
                        <img src={p.logo_url} alt={p.nom} style={{ width: 36, height: 36, borderRadius: 6, objectFit: "cover", flexShrink: 0 }}/>
                      ) : (
                        <div style={{ width: 36, height: 36, borderRadius: 6, flexShrink: 0, background: "#E8A02020", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>
                          {p.type === "club" ? "🤿" : p.type === "moniteur" ? "🎓" : p.type === "location" ? "🎣" : "🏪"}
                        </div>
                      )}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 14, color: "#111" }}>{p.nom}</div>
                        <div style={{ fontSize: 11, color: "#888", textTransform: "capitalize" }}>{p.type}{p.region ? ` · ${p.region}` : ""}</div>
                      </div>
                    </div>
                    {p.description && <div style={{ fontSize: 12, color: "#555", marginBottom: 8, fontStyle: "italic" }}>{p.description}</div>}
                    {p.adresse && <div style={{ fontSize: 12, color: "#666", marginBottom: 4 }}>📍 {p.adresse}</div>}
                    {p.telephone && <a href={`tel:${p.telephone}`} style={{ display: "block", fontSize: 12, color: "#2563EB", marginBottom: 2, textDecoration: "none" }}>📞 {p.telephone}</a>}
                    {p.lien && <a href={p.lien} target="_blank" rel="noreferrer" style={{ display: "block", fontSize: 12, color: "#2563EB", fontWeight: 600, textDecoration: "none", marginTop: 4 }}>🌐 Voir le site</a>}
                  </div>
                </Popup>
              </Marker>
            ))}

            {/* Fallback Overpass si table vide */}
            {(filter === "magasins" || filter === "tous") && partenaires.length === 0 && shops.map(shop => (
              <Marker key={shop.id} position={[shop.lat, shop.lon]} icon={iconShop}>
                <Popup>
                  <div style={{ fontFamily: "system-ui", minWidth: 150 }}>
                    <div style={{ fontWeight: 700, marginBottom: 4, fontSize: 14 }}>🏪 {shop.nom}</div>
                    {shop.adresse && <div style={{ fontSize: 12, color: "#666", marginBottom: 4 }}>📍 {shop.adresse}</div>}
                    {shop.tel && <a href={`tel:${shop.tel}`} style={{ display: "block", fontSize: 12, color: "#3E6E94", marginBottom: 2 }}>📞 {shop.tel}</a>}
                    {shop.site && <a href={shop.site} target="_blank" rel="noreferrer" style={{ display: "block", fontSize: 12, color: "#3E6E94" }}>🌐 Site web</a>}
                  </div>
                </Popup>
              </Marker>
            ))}

            {/* 📹 Webcams plages */}
            {(filter === "webcams" || filter === "tous") && WEBCAMS_FR.map(cam => (
              <Marker key={cam.id} position={[cam.lat, cam.lon]} icon={iconWebcam}
                eventHandlers={{ click: () => { setSelectedWebcam(cam); setSelectedSpot(null); setQuickCatch(null); } }}>
                <Popup>
                  <div style={{ fontFamily: "system-ui", minWidth: 150 }}>
                    <div style={{ fontWeight: 700, marginBottom: 6, fontSize: 13, display: "flex", alignItems: "center", gap: 5 }}>
                      📹 {cam.nom}
                    </div>
                    <button
                      onClick={() => { setSelectedWebcam(cam); setSelectedSpot(null); setQuickCatch(null); }}
                      style={{
                        display: "block", width: "100%", padding: "6px 0",
                        background: "#7C3AED", color: "white", border: "none",
                        borderRadius: 6, fontSize: 12, fontWeight: 700, cursor: "pointer",
                      }}>
                      ▶ Voir le live
                    </button>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>

          {/* Badge temps réel */}
          <div style={{
            position: "absolute", top: 12, right: 12, zIndex: 1000,
            background: T.nav, border: `1px solid ${T.border}30`,
            borderRadius: 20, padding: "5px 12px",
            fontSize: 11, color: T.text, fontWeight: 600,
            display: "flex", alignItems: "center", gap: 5,
            boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
          }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#22C55E" }}/>
            {prises.length} prises · Live
          </div>

          {/* Compteurs bas */}
          <div style={{
            position: "absolute", bottom: 0, left: 0, right: 0, zIndex: 500,
            background: T.nav, padding: "8px 16px", display: "flex", gap: 16,
            borderTop: `1px solid ${T.border}`,
          }}>
            <span style={{ fontSize: 12, color: T.sub }}>
              <i className="ti ti-map-pin" style={{ color: T.accent }}/> {spots.length} spots
            </span>
            <span style={{ fontSize: 12, color: T.sub }}>
              <i className="ti ti-fish" style={{ color: T.accent }}/> {prises.length} prises publiques
            </span>
            {alertes.length > 0 && (
              <span style={{ fontSize: 12, color: T.danger }}>
                <i className="ti ti-alert-triangle"/> {alertes.length} alerte{alertes.length > 1 ? "s" : ""}
              </span>
            )}
          </div>

          {/* Indicateur "touche la carte" pendant la saisie rapide */}
          {quickCatch && !pickedPos && (
            <div style={{
              position: "absolute", top: 12, left: "50%", transform: "translateX(-50%)",
              zIndex: 2000, background: T.accent, color: "white",
              borderRadius: 20, padding: "8px 16px", fontSize: 13, fontWeight: 700,
              boxShadow: "0 2px 12px rgba(0,0,0,0.4)", pointerEvents: "none",
              display: "flex", alignItems: "center", gap: 6,
            }}>
              <i className="ti ti-map-pin"/> Touche la carte pour placer le point
            </div>
          )}

          {/* FAB "+" saisie rapide */}
          {!quickCatch && !selectedSpot && (
            <button onClick={() => { setPickedPos(null); setQuickCatch({ prefill: null }); }} style={{
              position: "absolute", bottom: 90, right: 12, zIndex: 1000,
              background: T.accent, border: "none", borderRadius: "50%",
              width: 50, height: 50, display: "flex", alignItems: "center", justifyContent: "center",
              cursor: "pointer", boxShadow: "0 4px 14px rgba(37,99,235,0.5)", color: "white",
              fontSize: 22,
            }}>
              <i className="ti ti-plus"/>
            </button>
          )}

          {/* Bouton recentrer */}
          <button onClick={() => userPos && setFlyTo(userPos)} style={{
            position: "absolute", bottom: 90, left: 12, zIndex: 1000,
            background: T.nav, border: `1px solid ${T.border}`, borderRadius: 10,
            width: 40, height: 40, display: "flex", alignItems: "center", justifyContent: "center",
            cursor: "pointer", boxShadow: "0 2px 8px rgba(0,0,0,0.4)",
          }}>
            <i className="ti ti-current-location" style={{ color: T.accent, fontSize: 20 }}/>
          </button>

          {/* Panel spot */}
          {selectedSpot && !quickCatch && (
            <SpotPanel
              spot={selectedSpot}
              userPos={userPos}
              isFav={favSpots.has(selectedSpot.id)}
              onToggleFav={user ? handleToggleFav : null}
              onClose={() => setSelectedSpot(null)}
              onAddCatch={(spot) => {
                setSelectedSpot(null);
                setPickedPos(spot.lat && spot.lon ? { lat: spot.lat, lon: spot.lon } : null);
                setQuickCatch({ prefill: spot });
              }}
            />
          )}

          {/* QuickCatchSheet */}
          {quickCatch && (
            <QuickCatchSheet
              prefill={quickCatch.prefill}
              pickedPos={pickedPos}
              user={user}
              onClose={() => { setQuickCatch(null); setPickedPos(null); }}
              onSaved={() => {}}
            />
          )}

          {/* 📹 Panel webcam */}
          {selectedWebcam && !quickCatch && (
            <WebcamPanel
              cam={selectedWebcam}
              onClose={() => setSelectedWebcam(null)}
            />
          )}

          {/* Badge webcams actives */}
          {filter === "webcams" && !selectedWebcam && filter !== "tous" && (
            <div style={{
              position: "absolute", top: 12, left: "50%", transform: "translateX(-50%)",
              zIndex: 999, background: "#7C3AED", color: "white",
              borderRadius: 20, padding: "6px 14px", fontSize: 12, fontWeight: 700,
              boxShadow: "0 2px 10px rgba(124,58,237,0.5)",
              display: "flex", alignItems: "center", gap: 6,
            }}>
              📹 {WEBCAMS_FR.length} webcams disponibles · Tape pour voir le live
            </div>
          )}
        </div>
      )}
    </div>
  );
}
