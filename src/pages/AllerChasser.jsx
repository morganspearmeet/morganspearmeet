import { useState, useEffect, useCallback } from "react";
import { T, FONT } from "@/theme";
import { cacheGet, cacheSet } from "@/hooks/useOffline";
import ReglementationSection from "@/components/ReglementationSection";

// ── Ports côtiers mondiaux (référence pour données marines) ────
// country:"fr" → SHOM iframe | autres → lien externe marées
const COASTAL_PORTS = [
  // ── France Atlantique & Manche ─────────────────────────────
  { shomId:"BREST",                  nom:"Brest",              lat:48.3828, lon:-4.4950,  country:"fr" },
  { shomId:"SAINT-MALO",             nom:"Saint-Malo",         lat:48.6493, lon:-2.0205,  country:"fr" },
  { shomId:"LES_SABLES-D_OLONNE",    nom:"Les Sables-d'Olonne",lat:46.4943, lon:-1.7977,  country:"fr" },
  { shomId:"LA_ROCHELLE-LA_PALLICE", nom:"La Rochelle",        lat:46.1667, lon:-1.2000,  country:"fr" },
  { shomId:"ARCACHON",               nom:"Arcachon",           lat:44.6600, lon:-1.1700,  country:"fr" },
  { shomId:"BAYONNE",                nom:"Bayonne",            lat:43.4900, lon:-1.4800,  country:"fr" },
  { shomId:"SAINT-NAZAIRE",          nom:"Saint-Nazaire",      lat:47.2737, lon:-2.2142,  country:"fr" },
  { shomId:"CHERBOURG",              nom:"Cherbourg",          lat:49.6453, lon:-1.6222,  country:"fr" },
  { shomId:"DUNKERQUE",              nom:"Dunkerque",          lat:51.0370, lon: 2.3770,  country:"fr" },
  { shomId:"LE_HAVRE",               nom:"Le Havre",           lat:49.4936, lon: 0.1145,  country:"fr" },
  { shomId:"CALAIS",                 nom:"Calais",             lat:50.9652, lon: 1.8500,  country:"fr" },
  // ── France Méditerranée & Corse ────────────────────────────
  { shomId:"MARSEILLE",              nom:"Marseille",          lat:43.2965, lon: 5.3800,  country:"fr" },
  { shomId:"TOULON",                 nom:"Toulon",             lat:43.1167, lon: 5.9333,  country:"fr" },
  { shomId:"NICE",                   nom:"Nice",               lat:43.7025, lon: 7.2667,  country:"fr" },
  { shomId:"BASTIA",                 nom:"Bastia",             lat:42.6963, lon: 9.4503,  country:"fr" },
  { shomId:"AJACCIO",                nom:"Ajaccio",            lat:41.9200, lon: 8.7380,  country:"fr" },
  // ── Espagne ────────────────────────────────────────────────
  { shomId:null, nom:"Barcelone",    lat:41.3799, lon: 2.1756, country:"es" },
  { shomId:null, nom:"Valence",      lat:39.4699, lon:-0.3763, country:"es" },
  { shomId:null, nom:"Alicante",     lat:38.3452, lon:-0.4815, country:"es" },
  { shomId:null, nom:"Málaga",       lat:36.7196, lon:-4.4214, country:"es" },
  { shomId:null, nom:"Cadix",        lat:36.5297, lon:-6.2993, country:"es" },
  { shomId:null, nom:"Tarifa",       lat:36.0143, lon:-5.6008, country:"es" },
  { shomId:null, nom:"Vigo",         lat:42.2406, lon:-8.7207, country:"es" },
  { shomId:null, nom:"Bilbao",       lat:43.3619, lon:-3.0200, country:"es" },
  { shomId:null, nom:"Palma",        lat:39.5696, lon: 2.6502, country:"es" },
  { shomId:null, nom:"Ibiza",        lat:38.9067, lon: 1.4206, country:"es" },
  { shomId:null, nom:"Las Palmas",   lat:28.1235, lon:-15.4366,country:"es" },
  { shomId:null, nom:"Santa Cruz Tenerife", lat:28.4636, lon:-16.2518, country:"es" },
  // ── Italie ─────────────────────────────────────────────────
  { shomId:null, nom:"Gênes",        lat:44.4056, lon: 8.9463, country:"it" },
  { shomId:null, nom:"Livourne",     lat:43.5481, lon:10.3154, country:"it" },
  { shomId:null, nom:"Civitavecchia",lat:42.0908, lon:11.7976, country:"it" },
  { shomId:null, nom:"Naples",       lat:40.8388, lon:14.2574, country:"it" },
  { shomId:null, nom:"Palerme",      lat:38.1156, lon:13.3613, country:"it" },
  { shomId:null, nom:"Messine",      lat:38.1938, lon:15.5542, country:"it" },
  { shomId:null, nom:"Cagliari",     lat:39.2097, lon: 9.1135, country:"it" },
  { shomId:null, nom:"Venise",       lat:45.4408, lon:12.3155, country:"it" },
  { shomId:null, nom:"Trieste",      lat:45.6495, lon:13.7768, country:"it" },
  { shomId:null, nom:"Bari",         lat:41.1171, lon:16.8719, country:"it" },
  // ── Grèce ──────────────────────────────────────────────────
  { shomId:null, nom:"Le Pirée",     lat:37.9438, lon:23.6459, country:"gr" },
  { shomId:null, nom:"Thessalonique",lat:40.6401, lon:22.9444, country:"gr" },
  { shomId:null, nom:"Patras",       lat:38.2462, lon:21.7346, country:"gr" },
  { shomId:null, nom:"Héraklion",    lat:35.3387, lon:25.1442, country:"gr" },
  { shomId:null, nom:"Rhodes",       lat:36.4341, lon:28.2176, country:"gr" },
  { shomId:null, nom:"Corfou",       lat:39.6243, lon:19.9217, country:"gr" },
  // ── Portugal ───────────────────────────────────────────────
  { shomId:null, nom:"Lisbonne",     lat:38.7169, lon:-9.1395, country:"pt" },
  { shomId:null, nom:"Porto",        lat:41.1579, lon:-8.6291, country:"pt" },
  { shomId:null, nom:"Faro",         lat:37.0194, lon:-7.9322, country:"pt" },
  { shomId:null, nom:"Funchal",      lat:32.6669, lon:-16.9241,country:"pt" },
  { shomId:null, nom:"Ponta Delgada",lat:37.7412, lon:-25.6756,country:"pt" },
  // ── Croatie ────────────────────────────────────────────────
  { shomId:null, nom:"Split",        lat:43.5081, lon:16.4402, country:"hr" },
  { shomId:null, nom:"Dubrovnik",    lat:42.6507, lon:18.0944, country:"hr" },
  { shomId:null, nom:"Rijeka",       lat:45.3271, lon:14.4422, country:"hr" },
  { shomId:null, nom:"Zadar",        lat:44.1194, lon:15.2314, country:"hr" },
  // ── Maroc ──────────────────────────────────────────────────
  { shomId:null, nom:"Casablanca",   lat:33.5731, lon:-7.5898, country:"ma" },
  { shomId:null, nom:"Tanger",       lat:35.7595, lon:-5.8340, country:"ma" },
  { shomId:null, nom:"Agadir",       lat:30.4278, lon:-9.5981, country:"ma" },
  // ── Turquie ────────────────────────────────────────────────
  { shomId:null, nom:"Istanbul",     lat:41.0082, lon:28.9784, country:"tr" },
  { shomId:null, nom:"Izmir",        lat:38.4189, lon:27.1287, country:"tr" },
  { shomId:null, nom:"Antalya",      lat:36.8969, lon:30.7133, country:"tr" },
  { shomId:null, nom:"Bodrum",       lat:37.0344, lon:27.4305, country:"tr" },
  // ── Royaume-Uni / Channel ──────────────────────────────────
  { shomId:null, nom:"Dover",        lat:51.1279, lon: 1.3134, country:"gb" },
  { shomId:null, nom:"Plymouth",     lat:50.3755, lon:-4.1427, country:"gb" },
  { shomId:null, nom:"Brighton",     lat:50.8225, lon:-0.1372, country:"gb" },
  // ── Tunisie & Algérie ──────────────────────────────────────
  { shomId:null, nom:"Tunis",        lat:36.8190, lon:10.1658, country:"tn" },
  { shomId:null, nom:"Alger",        lat:36.7372, lon: 3.0886, country:"dz" },
];

function distKm(lat1, lon1, lat2, lon2) {
  const R = 6371, dLat = (lat2-lat1)*Math.PI/180, dLon = (lon2-lon1)*Math.PI/180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function nearestPort(lat, lon) {
  return COASTAL_PORTS.reduce((best, p) => {
    const d = distKm(lat, lon, p.lat, p.lon);
    return d < best.d ? { ...p, d } : best;
  }, { ...COASTAL_PORTS[0], d: Infinity });
}

// ── Libellé pays ──────────────────────────────────────────────
const COUNTRY_LABELS = {
  fr:"France", es:"Espagne", it:"Italie", gr:"Grèce", pt:"Portugal",
  hr:"Croatie", ma:"Maroc", tr:"Turquie", gb:"Royaume-Uni",
  tn:"Tunisie", dz:"Algérie",
};

// ── Icône météo WMO ───────────────────────────────────────────
function wmoIcon(code) {
  if (!code) return "ti-cloud-question";
  if (code === 0)  return "ti-sun";
  if (code <= 2)   return "ti-cloud-sun";
  if (code <= 3)   return "ti-cloud";
  if (code <= 49)  return "ti-cloud-fog";
  if (code <= 59)  return "ti-cloud-drizzle";
  if (code <= 69)  return "ti-cloud-rain";
  if (code <= 79)  return "ti-snowflake";
  if (code <= 82)  return "ti-cloud-rain";
  if (code <= 84)  return "ti-cloud-snow";
  if (code <= 94)  return "ti-cloud-storm";
  return "ti-lightning-bolt";
}
function wmoLabel(code) {
  if (!code) return "Inconnu";
  if (code === 0)  return "Soleil";
  if (code <= 2)   return "Peu nuageux";
  if (code <= 3)   return "Nuageux";
  if (code <= 49)  return "Brouillard";
  if (code <= 59)  return "Bruine";
  if (code <= 69)  return "Pluie";
  if (code <= 79)  return "Neige";
  if (code <= 82)  return "Averses";
  if (code <= 84)  return "Grêle";
  if (code <= 94)  return "Orage";
  return "Orage violent";
}

// ── Direction vent ────────────────────────────────────────────
function degToCard(deg) {
  const dirs = ["N","NE","E","SE","S","SO","O","NO"];
  return dirs[Math.round((deg % 360) / 45) % 8];
}

// ── Score "conditions de chasse" ──────────────────────────────
function scoreConditions(marine, wind) {
  if (!marine || !wind) return null;
  let score = 100;
  const vagues = marine.current?.wave_height || 0;
  const sst    = marine.current?.sea_surface_temperature || 18;
  const ventKm = wind.current?.wind_speed_10m || 0;
  if (vagues > 2.0)   score -= 40;
  else if (vagues > 1.2) score -= 20;
  else if (vagues > 0.6) score -= 10;
  if (ventKm > 40)    score -= 30;
  else if (ventKm > 25) score -= 15;
  else if (ventKm > 15) score -= 5;
  if (sst < 14)       score -= 20;
  else if (sst < 17)  score -= 8;
  return Math.max(0, Math.min(100, score));
}

function ScoreBar({ score }) {
  const color = score >= 70 ? T.success : score >= 45 ? T.warn : T.danger;
  const label = score >= 70 ? "Bonnes conditions" : score >= 45 ? "Conditions moyennes" : "Conditions difficiles";
  return (
    <div style={{ background: T.card, borderRadius: 14, padding: "14px 16px", marginBottom: 12, border: `1px solid ${T.border}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: T.text }}>Conditions de chasse</span>
        <span style={{ fontSize: 20, fontWeight: 800, color }}>{score}/100</span>
      </div>
      <div style={{ height: 8, background: T.surface, borderRadius: 4, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${score}%`, background: color, borderRadius: 4, transition: "width 0.6s ease" }}/>
      </div>
      <div style={{ fontSize: 12, color, marginTop: 6, fontWeight: 600 }}>{label}</div>
    </div>
  );
}

function Card({ title, icon, children }) {
  return (
    <div style={{ background: T.card, borderRadius: 14, padding: "14px 16px", marginBottom: 12, border: `1px solid ${T.border}` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
        <i className={`ti ${icon}`} style={{ fontSize: 18, color: T.accent }}/>
        <span style={{ fontSize: 13, fontWeight: 700, color: T.sub, letterSpacing: 0.4, textTransform: "uppercase" }}>{title}</span>
      </div>
      {children}
    </div>
  );
}

function Stat({ label, value, unit, sub }) {
  return (
    <div style={{ flex: 1, minWidth: 0, textAlign: "center" }}>
      <div style={{ fontSize: 26, fontWeight: 700, color: T.text, fontFamily: '"Bebas Neue", system-ui, sans-serif', lineHeight: 1.1 }}>
        {value ?? "—"}<span style={{ fontSize: 12, fontWeight: 400, color: T.sub }}>{unit}</span>
      </div>
      <div style={{ fontSize: 11, color: T.sub, marginTop: 3 }}>{label}</div>
      {sub && <div style={{ fontSize: 10, color: T.muted, marginTop: 1 }}>{sub}</div>}
    </div>
  );
}

// ── CHECKLIST SÉCURITÉ ────────────────────────────────────────
const CHECKLIST = [
  "Drapeau alpha à la surface",
  "Équipier présent en surface",
  "Couteau de plongée",
  "Combinaison adaptée à la température",
  "Gilet de signalisation",
  "Chargeur de fusil-harpon vide avant l'eau",
  "Conditions météo vérifiées",
  "Quelqu'un à terre sait où tu es",
];

function ChecklistCard() {
  const [checked, setChecked] = useState({});
  const toggle = (i) => setChecked(v => ({ ...v, [i]: !v[i] }));
  const done = Object.values(checked).filter(Boolean).length;
  return (
    <Card title="Checklist sécurité" icon="ti-shield-check">
      <div style={{ marginBottom: 10 }}>
        <div style={{ height: 4, background: T.surface, borderRadius: 2 }}>
          <div style={{ height: "100%", width: `${(done/CHECKLIST.length)*100}%`, background: done === CHECKLIST.length ? T.success : T.accent, borderRadius: 2, transition: "width 0.3s" }}/>
        </div>
        <div style={{ fontSize: 11, color: T.sub, marginTop: 4 }}>{done}/{CHECKLIST.length} éléments vérifiés</div>
      </div>
      {CHECKLIST.map((item, i) => (
        <button key={i} onClick={() => toggle(i)} style={{
          display: "flex", alignItems: "center", gap: 10, width: "100%",
          background: "none", border: "none", cursor: "pointer",
          padding: "8px 0", borderBottom: i < CHECKLIST.length - 1 ? `1px solid ${T.border}` : "none",
          color: checked[i] ? T.success : T.sub, textAlign: "left",
        }}>
          <i className={`ti ${checked[i] ? "ti-circle-check-filled" : "ti-circle"}`} style={{ fontSize: 18, flexShrink: 0 }}/>
          <span style={{ fontSize: 13, textDecoration: checked[i] ? "line-through" : "none" }}>{item}</span>
        </button>
      ))}
    </Card>
  );
}

// ── Marées : SHOM (France) ou lien externe ────────────────────
function TidesCard({ port, windTz }) {
  const isMed = ["it","gr","hr","tn","dz","tr"].includes(port.country);
  const countryName = COUNTRY_LABELS[port.country] || port.country?.toUpperCase();

  // Lien marées selon pays
  const tideLinks = {
    es: `https://puertos.es/es-es/oceanografia/Paginas/portus.aspx`,
    pt: `https://www.ipma.pt/pt/maritima/mares/previsao/`,
    gb: `https://www.bbc.co.uk/weather/coast-and-sea/tide-tables`,
    ma: `https://www.marees.info/`,
    default: `https://www.tide-forecast.com/`,
  };
  const link = tideLinks[port.country] || tideLinks.default;

  if (port.country === "fr" && port.shomId) {
    const shomUrl = `https://maree.shom.fr/harbor/${port.shomId}`;
    return (
      <Card title={`Marées — ${port.nom}`} icon="ti-anchor">
        <div style={{ fontSize: 12, color: T.sub, marginBottom: 12 }}>
          Prédictions officielles SHOM · Port de référence le plus proche
        </div>
        <a href={shomUrl} target="_blank" rel="noopener noreferrer" style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          background: T.accentBg, border: `1px solid ${T.accent}30`,
          borderRadius: 12, padding: "14px 16px", textDecoration: "none",
          color: T.accent, fontSize: 14, fontWeight: 700,
        }}>
          <span><i className="ti ti-anchor" style={{ marginRight: 8 }}/>Voir les marées — {port.nom}</span>
          <i className="ti ti-external-link" style={{ fontSize: 16 }}/>
        </a>
        <div style={{ fontSize: 11, color: T.muted, marginTop: 8 }}>
          Ouvre maree.shom.fr · Source officielle SHOM
        </div>
      </Card>
    );
  }

  return (
    <Card title={`Marées — ${port.nom}`} icon="ti-anchor">
      {isMed && (
        <div style={{ background: T.accentBg, border: `1px solid ${T.accent}`, borderRadius: 10, padding: "10px 12px", marginBottom: 12, fontSize: 12, color: T.accent }}>
          <i className="ti ti-info-circle" style={{ marginRight: 6 }}/>
          En Méditerranée, le marnage est faible (&lt;30 cm) — l'état de la mer prime sur les marées.
        </div>
      )}
      <div style={{ fontSize: 13, color: T.sub, marginBottom: 12 }}>
        Marées locales pour <strong style={{ color: T.text }}>{port.nom}</strong>
        {countryName && <span style={{ color: T.muted }}> ({countryName})</span>}
      </div>
      <a href={link} target="_blank" rel="noopener noreferrer" style={{
        display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
        width: "100%", padding: "12px 16px", borderRadius: 10,
        background: T.accentBg, border: `1px solid ${T.accent}`,
        color: T.accent, fontSize: 13, fontWeight: 700,
        textDecoration: "none", cursor: "pointer",
      }}>
        <i className="ti ti-external-link" style={{ fontSize: 16 }}/>
        Voir les prédictions de marées
      </a>
      <div style={{ fontSize: 11, color: T.muted, marginTop: 8, textAlign: "center" }}>
        Service de marées officiel pour cette région
      </div>
    </Card>
  );
}

export default function AllerChasser() {
  const [location, setLocation]         = useState(null);
  const [locationName, setLocationName] = useState("Localisation…");
  const [marine, setMarine]             = useState(null);
  const [wind, setWind]                 = useState(null);
  const [sun, setSun]                   = useState(null);
  const [port, setPort]                 = useState(COASTAL_PORTS[0]);
  const [loading, setLoading]           = useState(true);
  const [lastRefresh, setLastRefresh]   = useState(null);
  const [userCoords, setUserCoords]     = useState(null);

  const fetchAll = useCallback(async (lat, lon) => {
    setLoading(true);
    const key = `meteo_${Math.round(lat*10)}_${Math.round(lon*10)}`;
    const cached = cacheGet(key);
    if (cached) {
      setMarine(cached.marine); setWind(cached.wind); setSun(cached.sun);
      setPort(cached.port); setLastRefresh(cached.ts);
      setLoading(false); return;
    }

    const p = nearestPort(lat, lon);
    setPort(p);

    try {
      // Données marines depuis le port côtier le plus proche
      // (garantit des données même pour les utilisateurs à l'intérieur des terres)
      const [marineRes, windRes, sunRes] = await Promise.allSettled([
        fetch(`https://api.open-meteo.com/v1/marine?latitude=${p.lat}&longitude=${p.lon}&current=wave_height,wave_direction,wave_period,swell_wave_height,swell_wave_direction,swell_wave_period,sea_surface_temperature&timezone=auto`).then(r => r.json()),
        fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,weathercode&hourly=visibility&daily=sunrise,sunset&timezone=auto&forecast_days=1`).then(r => r.json()),
        fetch(`https://api.sunrise-sunset.org/json?lat=${lat}&lng=${lon}&formatted=0`).then(r => r.json()),
      ]);

      const m = marineRes.status === "fulfilled" ? marineRes.value : null;
      const w = windRes.status  === "fulfilled" ? windRes.value  : null;
      const s = sunRes.status   === "fulfilled" ? sunRes.value   : null;

      setMarine(m); setWind(w); setSun(s);
      const ts = new Date().toLocaleTimeString("fr-FR", { hour:"2-digit", minute:"2-digit" });
      setLastRefresh(ts);
      cacheSet(key, { marine: m, wind: w, sun: s, port: p, ts }, 15*60*1000);
    } catch (e) {
      console.error("Erreur météo:", e);
    }

    // Géocodage inverse (ville + pays)
    try {
      const geo = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`,
        { headers: { "User-Agent": "SpearMeet/1.0 (contact@spearmeet.fr)" } }
      ).then(r => r.json());
      const city    = geo.address?.city || geo.address?.town || geo.address?.village || geo.address?.county || "";
      const country = geo.address?.country_code === "fr" ? "" : `, ${geo.address?.country}`;
      if (city) setLocationName(`${city}${country}`);
    } catch {}

    setLoading(false);
  }, []);

  useEffect(() => {
    if (!navigator.geolocation) {
      fetchAll(43.2965, 5.3800); // Marseille par défaut
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        setUserCoords({ lat, lon }); setLocation({ lat, lon });
        fetchAll(lat, lon);
      },
      () => fetchAll(43.2965, 5.3800),
      { timeout: 8000, enableHighAccuracy: false }
    );
  }, [fetchAll]);

  useEffect(() => {
    if (!userCoords) return;
    const iv = setInterval(() => fetchAll(userCoords.lat, userCoords.lon), 15 * 60 * 1000);
    return () => clearInterval(iv);
  }, [userCoords, fetchAll]);

  // ── Données calculées ───────────────────────────────────────
  const wh    = marine?.current?.wave_height?.toFixed(1) ?? "—";
  const sh    = marine?.current?.swell_wave_height?.toFixed(1) ?? "—";
  const sp    = marine?.current?.swell_wave_period?.toFixed(0) ?? "—";
  const wd    = marine?.current?.wave_direction ?? null;
  const sst   = marine?.current?.sea_surface_temperature?.toFixed(1) ?? "—";
  const temp  = wind?.current?.temperature_2m?.toFixed(0) ?? "—";
  const windK = wind?.current?.wind_speed_10m?.toFixed(0) ?? "—";
  const windG = wind?.current?.wind_gusts_10m?.toFixed(0) ?? "—";
  const windD = wind?.current?.wind_direction_10m ?? null;
  const wcode = wind?.current?.weathercode ?? null;
  const vis   = wind?.hourly?.visibility?.[0];
  const visKm = vis != null ? (vis/1000).toFixed(1) : "—";

  // Lever/coucher adapté au timezone local de l'utilisateur
  const tz = wind?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const sunriseLocal = sun?.results?.sunrise
    ? new Date(sun.results.sunrise).toLocaleTimeString("fr-FR", { hour:"2-digit", minute:"2-digit", timeZone: tz })
    : "—";
  const sunsetLocal = sun?.results?.sunset
    ? new Date(sun.results.sunset).toLocaleTimeString("fr-FR", { hour:"2-digit", minute:"2-digit", timeZone: tz })
    : "—";

  const score = scoreConditions(marine, wind);

  if (loading) return (
    <div style={{ fontFamily: '"Outfit", system-ui, sans-serif', paddingBottom: 80 }}>
      <div style={{ background: T.nav, padding: "14px 16px", borderBottom: `1px solid ${T.border}` }}>
        <div style={{ fontSize: 22, fontWeight: 700, color: T.text, fontFamily: '"Bebas Neue", system-ui, sans-serif' }}>Aller Chasser</div>
        <div style={{ fontSize: 12, color: T.sub, marginTop: 3 }}>Chargement des conditions…</div>
      </div>
      <div style={{ display: "flex", justifyContent: "center", padding: 40 }}>
        <div style={{ width: 28, height: 28, borderRadius: "50%", border: `2px solid ${T.accentBg}`, borderTop: `2px solid ${T.accent}`, animation: "spin 1s linear infinite" }}/>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    </div>
  );

  return (
    <div style={{ fontFamily: '"Outfit", system-ui, sans-serif', paddingBottom: 80 }}>
      {/* Header */}
      <div style={{ background: T.nav, padding: "14px 16px", borderBottom: `1px solid ${T.border}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: T.text, fontFamily: '"Bebas Neue", system-ui, sans-serif' }}>Aller Chasser</div>
            <div style={{ fontSize: 12, color: T.sub, marginTop: 3 }}>
              <i className="ti ti-map-pin" style={{ fontSize: 11 }}/> {locationName}
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <button onClick={() => userCoords && fetchAll(userCoords.lat, userCoords.lon)} style={{
              background: T.accentBg, border: `1px solid ${T.accent}`, color: T.accent,
              borderRadius: 8, padding: "5px 10px", fontSize: 12, cursor: "pointer",
            }}>
              <i className="ti ti-refresh" style={{ fontSize: 12 }}/> Actualiser
            </button>
            {lastRefresh && <div style={{ fontSize: 10, color: T.muted, marginTop: 3 }}>Màj {lastRefresh}</div>}
          </div>
        </div>
      </div>

      <div style={{ padding: "12px 16px" }}>
        {score !== null && <ScoreBar score={score}/>}

        {/* Météo générale */}
        <Card title="Météo" icon={`ti ${wmoIcon(wcode)}`}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
            <i className={`ti ${wmoIcon(wcode)}`} style={{ fontSize: 40, color: T.accent }}/>
            <div>
              <div style={{ fontSize: 28, fontWeight: 800, color: T.text }}>{temp}°C</div>
              <div style={{ fontSize: 13, color: T.sub }}>{wmoLabel(wcode)}</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "stretch" }}>
            {/* Boussole vent */}
            <div style={{ flex: 2, background: T.surface, borderRadius: 10, padding: "10px 12px" }}>
              <div style={{ fontSize: 11, color: T.sub, marginBottom: 6 }}>Vent</div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{
                  width: 44, height: 44, borderRadius: "50%",
                  border: `2px solid ${T.border}`, flexShrink: 0,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  background: T.card, position: "relative",
                }}>
                  {windD !== null ? (
                    <i className="ti ti-arrow-up" style={{
                      fontSize: 20, color: T.accent,
                      display: "block",
                      transform: `rotate(${windD}deg)`,
                      lineHeight: 1,
                    }}/>
                  ) : (
                    <span style={{ fontSize: 11, color: T.muted }}>—</span>
                  )}
                </div>
                <div>
                  <div style={{ fontSize: 26, fontWeight: 700, color: T.text, fontFamily: '"Bebas Neue", system-ui, sans-serif', lineHeight: 1 }}>
                    {windK}<span style={{ fontSize: 12, fontWeight: 400, color: T.sub }}> km/h</span>
                  </div>
                  {windD !== null && (
                    <div style={{ fontSize: 12, color: T.accent, fontWeight: 600, marginTop: 2 }}>
                      {degToCard(windD)} · {windD}°
                    </div>
                  )}
                  <div style={{ fontSize: 11, color: T.muted, marginTop: 1 }}>
                    Rafales {windG} km/h
                  </div>
                </div>
              </div>
            </div>
            <Stat label="Visibilité" value={visKm} unit="km"/>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 10, paddingTop: 10, borderTop: `1px solid ${T.border}` }}>
            <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 6, color: T.sub, fontSize: 13 }}>
              <i className="ti ti-sunrise" style={{ color: "#F5C518", fontSize: 16 }}/> {sunriseLocal}
            </div>
            <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 6, color: T.sub, fontSize: 13 }}>
              <i className="ti ti-sunset" style={{ color: "#E67E22", fontSize: 16 }}/> {sunsetLocal}
            </div>
          </div>
        </Card>

        {/* État de la mer */}
        <Card title="État de la mer" icon="ti-waves">
          <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
            <Stat label="Hauteur vagues" value={wh} unit="m"/>
            <Stat label="Houle" value={sh} unit="m" sub={sp !== "—" ? `Période ${sp}s` : ""}/>
            <Stat label="Temp. eau" value={sst} unit="°C"/>
          </div>
          {wd !== null && (
            <div style={{ fontSize: 12, color: T.sub }}>
              <i className="ti ti-arrow-up" style={{ display: "inline-block", transform: `rotate(${wd}deg)`, fontSize: 12 }}/>{" "}
              Direction houle : {degToCard(wd)} ({wd}°)
            </div>
          )}
          <div style={{ fontSize: 11, color: T.muted, marginTop: 8 }}>
            Référence côtière : {port.nom}{port.country !== "fr" ? ` (${COUNTRY_LABELS[port.country] || ""})` : ""}
          </div>
          {parseFloat(wh) > 1.5 && (
            <div style={{ background: T.warnBg, borderRadius: 8, padding: "8px 12px", marginTop: 10, fontSize: 12, color: T.warn }}>
              ⚠️ Mer formée — chasse sous-marine difficile
            </div>
          )}
          {parseFloat(sst) < 15 && (
            <div style={{ background: T.dangerBg, borderRadius: 8, padding: "8px 12px", marginTop: 8, fontSize: 12, color: T.danger }}>
              🧊 Eau froide — combinaison épaisse recommandée
            </div>
          )}
        </Card>

        {/* Marées */}
        <TidesCard port={port} windTz={tz}/>

        {/* Carte Windy */}
        {location && <WindyWidget lat={location.lat} lon={location.lon}/>}

        {/* Checklist */}
        <ChecklistCard/>

        {/* Réglementation */}
        <ReglementationSection/>

        {/* Webcams côtières */}
        {location && <CoastalCams lat={location.lat} lon={location.lon}/>}
      </div>
    </div>
  );
}

// ── Widget Windy carte interactive ────────────────────────────
function WindyWidget({ lat, lon }) {
  const [overlay, setOverlay] = useState("wind");
  const OVERLAYS = [
    { id: "wind",   label: "Vent",   icon: "ti-wind" },
    { id: "waves",  label: "Vagues", icon: "ti-waves" },
    { id: "rain",   label: "Pluie",  icon: "ti-cloud-rain" },
    { id: "temp",   label: "Temp.",  icon: "ti-temperature" },
  ];
  const src = `https://embed.windy.com/embed2.html?lat=${lat.toFixed(3)}&lon=${lon.toFixed(3)}&detailLat=${lat.toFixed(3)}&detailLon=${lon.toFixed(3)}&zoom=8&level=surface&overlay=${overlay}&product=ecmwf&menu=&message=true&marker=true&metricWind=km%2Fh&metricTemp=%C2%B0C`;

  return (
    <div style={{ background: T.card, borderRadius: 14, padding: "14px 16px", marginBottom: 12, border: `1px solid ${T.border}` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
        <i className="ti ti-map" style={{ fontSize: 18, color: T.accent }}/>
        <span style={{ fontSize: 13, fontWeight: 700, color: T.sub, letterSpacing: 0.4, textTransform: "uppercase" }}>
          Carte météo Windy
        </span>
      </div>
      <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
        {OVERLAYS.map(o => (
          <button key={o.id} onClick={() => setOverlay(o.id)} style={{
            flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
            padding: "6px 4px", borderRadius: 8,
            border: `1px solid ${overlay === o.id ? T.accent : T.border}`,
            background: overlay === o.id ? T.accentBg : "none",
            color: overlay === o.id ? T.accent : T.sub,
            fontSize: 11, fontWeight: 600, cursor: "pointer",
          }}>
            <i className={`ti ${o.icon}`} style={{ fontSize: 16 }}/>
            {o.label}
          </button>
        ))}
      </div>
      <div style={{ borderRadius: 10, overflow: "hidden", border: `1px solid ${T.border}` }}>
        <iframe
          key={src}
          src={src}
          title="Windy météo marine"
          style={{ width: "100%", height: 320, border: "none", display: "block" }}
          loading="lazy"
          allow="geolocation"
        />
      </div>
      <div style={{ fontSize: 11, color: T.muted, marginTop: 8 }}>
        Source : Windy.com · Modèle ECMWF
      </div>
    </div>
  );
}

// ── Webcams côtières mondiales ────────────────────────────────
const COASTAL_CAMS = [
  // France
  { id:"biarritz",   nom:"Biarritz",               lat:43.4832, lon:-1.5586, country:"fr", embed:"https://www.skylinewebcams.com/en/webcam/france/nouvelle-aquitaine/pyrenees-atlantiques/biarritz.html" },
  { id:"marseille",  nom:"Marseille — Vieux-Port",  lat:43.2965, lon: 5.3698, country:"fr", embed:"https://www.skylinewebcams.com/en/webcam/france/provence-alpes-cote-dazur/bouches-du-rhone/marseille.html" },
  { id:"nice",       nom:"Nice",                    lat:43.6946, lon: 7.2632, country:"fr", embed:"https://www.skylinewebcams.com/en/webcam/france/provence-alpes-cote-dazur/alpes-maritimes/nice.html" },
  { id:"sables",     nom:"Les Sables-d'Olonne",     lat:46.4943, lon:-1.7977, country:"fr", embed:"https://www.skylinewebcams.com/en/webcam/france/pays-de-la-loire/vendee/les-sables-d-olonne.html" },
  { id:"saint-malo", nom:"Saint-Malo",              lat:48.6493, lon:-2.0205, country:"fr", embed:"https://www.skylinewebcams.com/en/webcam/france/bretagne/ille-et-vilaine/saint-malo.html" },
  { id:"ajaccio",    nom:"Ajaccio",                 lat:41.9194, lon: 8.7386, country:"fr", embed:"https://www.skylinewebcams.com/en/webcam/france/corse/corse-du-sud/ajaccio.html" },
  { id:"cannes",     nom:"Cannes",                  lat:43.5528, lon: 7.0174, country:"fr", embed:"https://www.skylinewebcams.com/en/webcam/france/provence-alpes-cote-dazur/alpes-maritimes/cannes.html" },
  { id:"cap-dagde",  nom:"Cap d'Agde",              lat:43.2786, lon: 3.5028, country:"fr", embed:"https://www.skylinewebcams.com/en/webcam/france/occitanie/herault/cap-dagde.html" },
  // Espagne
  { id:"barcelona",  nom:"Barcelone",               lat:41.3999, lon: 2.1588, country:"es", embed:"https://www.skylinewebcams.com/en/webcam/espana/cataluna/barcelona/barceloneta.html" },
  { id:"palma",      nom:"Palma de Majorque",        lat:39.5696, lon: 2.6502, country:"es", embed:"https://www.skylinewebcams.com/en/webcam/espana/islas-baleares/illes-balears/palma.html" },
  { id:"malaga",     nom:"Málaga",                  lat:36.7196, lon:-4.4214, country:"es", embed:"https://www.skylinewebcams.com/en/webcam/espana/andalucia/malaga/malaga.html" },
  { id:"tarifa",     nom:"Tarifa",                  lat:36.0143, lon:-5.6008, country:"es", embed:"https://www.skylinewebcams.com/en/webcam/espana/andalucia/cadiz/tarifa.html" },
  { id:"tenerife",   nom:"Tenerife",                lat:28.4636, lon:-16.2518,country:"es", embed:"https://www.skylinewebcams.com/en/webcam/espana/canarias/santa-cruz-de-tenerife/santa-cruz-de-tenerife.html" },
  // Italie
  { id:"naples",     nom:"Naples",                  lat:40.8388, lon:14.2574, country:"it", embed:"https://www.skylinewebcams.com/en/webcam/italia/campania/napoli/naples.html" },
  { id:"palermo",    nom:"Palerme",                 lat:38.1156, lon:13.3613, country:"it", embed:"https://www.skylinewebcams.com/en/webcam/italia/sicilia/palermo/palermo.html" },
  { id:"amalfi",     nom:"Côte Amalfitaine",        lat:40.6340, lon:14.6026, country:"it", embed:"https://www.skylinewebcams.com/en/webcam/italia/campania/salerno/positano.html" },
  { id:"cagliari",   nom:"Cagliari",                lat:39.2097, lon: 9.1135, country:"it", embed:"https://www.skylinewebcams.com/en/webcam/italia/sardinia/cagliari/cagliari.html" },
  { id:"portofino",  nom:"Portofino",               lat:44.3030, lon: 9.2100, country:"it", embed:"https://www.skylinewebcams.com/en/webcam/italia/liguria/genova/portofino.html" },
  // Croatie
  { id:"dubrovnik",  nom:"Dubrovnik",               lat:42.6507, lon:18.0944, country:"hr", embed:"https://www.skylinewebcams.com/en/webcam/hrvatska/dubrovacko-neretvanska/dubrovnik/old-town.html" },
  { id:"split",      nom:"Split",                   lat:43.5081, lon:16.4402, country:"hr", embed:"https://www.skylinewebcams.com/en/webcam/hrvatska/splitsko-dalmatinska/split/riva-promenade.html" },
  // Portugal
  { id:"cascais",    nom:"Cascais",                 lat:38.6979, lon:-9.4215, country:"pt", embed:"https://www.skylinewebcams.com/en/webcam/portugal/lisboa/cascais/cascais.html" },
  { id:"faro",       nom:"Faro",                    lat:37.0194, lon:-7.9322, country:"pt", embed:"https://www.skylinewebcams.com/en/webcam/portugal/faro/faro/faro.html" },
  // Grèce
  { id:"santorini",  nom:"Santorin",                lat:36.3932, lon:25.4615, country:"gr", embed:"https://www.skylinewebcams.com/en/webcam/hellas/notio-aigaio/santorini/oia.html" },
  { id:"mykonos",    nom:"Mykonos",                 lat:37.4467, lon:25.3289, country:"gr", embed:"https://www.skylinewebcams.com/en/webcam/hellas/notio-aigaio/mykonos/mykonos.html" },
];

function CoastalCams({ lat, lon }) {
  const sorted = [...COASTAL_CAMS]
    .map(c => ({ ...c, dist: distKm(lat, lon, c.lat, c.lon) }))
    .sort((a, b) => a.dist - b.dist)
    .slice(0, 3); // 3 plus proches

  const [selected, setSelected] = useState(sorted[0]?.id);
  const cam = sorted.find(c => c.id === selected) || sorted[0];
  if (!cam) return null;

  const countryFlag = {
    fr:"🇫🇷", es:"🇪🇸", it:"🇮🇹", hr:"🇭🇷", pt:"🇵🇹", gr:"🇬🇷",
    ma:"🇲🇦", tr:"🇹🇷", gb:"🇬🇧", tn:"🇹🇳", dz:"🇩🇿",
  };

  return (
    <div style={{ background: T.card, borderRadius: 14, padding: "14px 16px", marginBottom: 12, border: `1px solid ${T.border}` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
        <i className="ti ti-camera" style={{ fontSize: 18, color: T.accent }}/>
        <span style={{ fontSize: 13, fontWeight: 700, color: T.sub, letterSpacing: 0.4, textTransform: "uppercase" }}>
          Webcam côtière en direct
        </span>
      </div>
      {/* Sélecteur 3 caméras proches */}
      <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
        {sorted.map(c => (
          <button key={c.id} onClick={() => setSelected(c.id)} style={{
            flex: 1, padding: "6px 8px", borderRadius: 8, fontSize: 11,
            border: `1px solid ${selected === c.id ? T.accent : T.border}`,
            background: selected === c.id ? T.accentBg : "none",
            color: selected === c.id ? T.accent : T.sub,
            cursor: "pointer", fontWeight: 600, textAlign: "left",
          }}>
            <div style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {countryFlag[c.country] || ""} {c.nom}
            </div>
            <div style={{ fontSize: 10, color: T.muted, marginTop: 1 }}>{Math.round(c.dist)} km</div>
          </button>
        ))}
      </div>
      <div style={{ borderRadius: 10, overflow: "hidden", border: `1px solid ${T.border}` }}>
        <iframe
          key={cam.embed}
          src={cam.embed}
          title={cam.nom}
          style={{ width: "100%", height: 260, border: "none", display: "block" }}
          loading="lazy"
          allowFullScreen
        />
      </div>
      <div style={{ fontSize: 11, color: T.muted, marginTop: 8 }}>
        Source : SkylineWebcams · {cam.nom}
      </div>
    </div>
  );
}
