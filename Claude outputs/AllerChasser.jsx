import { useState, useEffect, useCallback } from "react";
import { T, FONT } from "@/theme";
import { cacheGet, cacheSet } from "@/hooks/useOffline";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase";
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
// Facteurs : visibilité eau uniquement (houle + météo) + température
// Vent et vagues exclus : leur impact varie trop selon la région
function scoreConditions(marine, wind) {
  if (!marine) return null;
  let score = 100;

  const houlH = marine.current?.swell_wave_height  || 0;
  const houlP = marine.current?.swell_wave_period  || 8;
  const sst   = marine.current?.sea_surface_temperature || 18;
  const wcode = wind?.current?.weathercode || 0;

  // ── 1. Visibilité eau — facteur principal (jusqu'à -65) ────────
  // Période de houle courte = mer hachée = eau turbide
  if      (houlP < 5)  score -= 45;
  else if (houlP < 7)  score -= 30;
  else if (houlP < 9)  score -= 15;
  else if (houlP < 11) score -= 5;
  // Hauteur de houle → fond remuée
  if      (houlH > 2.5) score -= 20;
  else if (houlH > 1.5) score -= 12;
  else if (houlH > 0.8) score -= 5;
  // Pluie/orage → eau trouble (ruissellement côtier)
  if      (wcode >= 80) score -= 20;
  else if (wcode >= 60) score -= 12;
  else if (wcode >= 50) score -= 5;

  // ── 2. Température eau — confort (jusqu'à -15) ─────────────────
  if      (sst < 12) score -= 15;
  else if (sst < 15) score -= 8;
  else if (sst < 17) score -= 3;

  return Math.max(0, Math.min(100, score));
}

function ScoreBar({ score, communityCount = 0 }) {
  const color = score >= 70 ? T.success : score >= 40 ? T.warn : T.danger;
  const label = score >= 70 ? "Bonnes conditions" : score >= 40 ? "Conditions moyennes" : "Conditions difficiles";
  const subtitle = communityCount > 0
    ? `Météo + ${communityCount} retour${communityCount > 1 ? "s" : ""} chasseur${communityCount > 1 ? "s" : ""}`
    : "Score météo · visibilité eau + temp.";
  return (
    <div style={{ background: T.card, borderRadius: 14, padding: "14px 16px", marginBottom: 12, border: `1px solid ${T.border}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <div>
          <span style={{ fontSize: 13, fontWeight: 700, color: T.text }}>Conditions de chasse</span>
          <div style={{ fontSize: 10, color: communityCount > 0 ? T.accent : T.muted, marginTop: 1 }}>{subtitle}</div>
        </div>
        <span style={{ fontSize: 20, fontWeight: 800, color }}>{score}/100</span>
      </div>
      <div style={{ height: 8, background: T.surface, borderRadius: 4, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${score}%`, background: color, borderRadius: 4, transition: "width 0.6s ease" }}/>
      </div>
      <div style={{ fontSize: 12, color, marginTop: 6, fontWeight: 600 }}>{label}</div>
    </div>
  );
}

// ── Retours chasseurs locaux ───────────────────────────────────
const VIS_OPTIONS = [
  { v: 1, label: "Trouble", color: T.danger,  icon: "ti-eye-off" },
  { v: 2, label: "Moyenne", color: T.warn,    icon: "ti-eye" },
  { v: 3, label: "Claire",  color: "#27AE60", icon: "ti-eye-check" },
];

function CommunityReportCard({ port, user, reports = [], onNewReport }) {
  const [showForm,   setShowForm]   = useState(false);
  const [submitted,  setSubmitted]  = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (vis) => {
    if (!user) return;
    setSubmitting(true);
    await supabase.from("condition_reports").insert({
      user_id:   user.id,
      port_name: port.nom,
      lat:       port.lat,
      lon:       port.lon,
      visibility: vis,
    });
    setSubmitting(false);
    setSubmitted(true);
    setShowForm(false);
    if (onNewReport) onNewReport();
  };

  const avg = reports.length > 0
    ? reports.reduce((s, r) => s + r.visibility, 0) / reports.length
    : null;
  const avgOpt = avg === null ? null
    : avg < 1.5 ? VIS_OPTIONS[0] : avg < 2.5 ? VIS_OPTIONS[1] : VIS_OPTIONS[2];

  return (
    <Card title="Retours chasseurs" icon="ti-users">
      {avgOpt ? (
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 11, color: T.muted, marginBottom: 8 }}>
            {reports.length} signalement{reports.length > 1 ? "s" : ""} · dernières 24h · {port.nom}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, background: T.surface, borderRadius: 10, padding: "10px 12px" }}>
            <i className={`ti ${avgOpt.icon}`} style={{ fontSize: 22, color: avgOpt.color, flexShrink: 0 }}/>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: avgOpt.color }}>Visibilité {avgOpt.label}</div>
              <div style={{ fontSize: 10, color: T.muted }}>Moyenne communautaire</div>
            </div>
          </div>
        </div>
      ) : (
        <div style={{ fontSize: 12, color: T.muted, marginBottom: 12 }}>
          Aucun signalement pour <strong style={{ color: T.text }}>{port.nom}</strong> ces dernières 24h.
        </div>
      )}

      {user && !submitted && !showForm && (
        <button onClick={() => setShowForm(true)} style={{
          width: "100%", padding: "10px", borderRadius: 10,
          border: `1px solid ${T.accent}`, background: T.accentBg,
          color: T.accent, fontSize: 13, fontWeight: 700, cursor: "pointer",
        }}>
          <i className="ti ti-plus" style={{ marginRight: 6 }}/>
          Signaler les conditions actuelles
        </button>
      )}

      {user && showForm && (
        <div>
          <div style={{ fontSize: 12, color: T.sub, marginBottom: 10 }}>Quelle est la visibilité dans l'eau ?</div>
          <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            {VIS_OPTIONS.map(({ v, label, color, icon }) => (
              <button key={v} onClick={() => submit(v)} disabled={submitting} style={{
                flex: 1, padding: "12px 6px", borderRadius: 10,
                border: `1px solid ${color}`, background: `${color}22`,
                color, fontSize: 12, fontWeight: 700, cursor: "pointer",
                display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
                opacity: submitting ? 0.6 : 1,
              }}>
                <i className={`ti ${icon}`} style={{ fontSize: 20 }}/>
                {label}
              </button>
            ))}
          </div>
          <button onClick={() => setShowForm(false)} style={{
            width: "100%", padding: "8px", borderRadius: 8,
            border: `1px solid ${T.border}`, background: "none",
            color: T.muted, fontSize: 12, cursor: "pointer",
          }}>Annuler</button>
        </div>
      )}

      {submitted && (
        <div style={{ fontSize: 12, color: "#27AE60", fontWeight: 600 }}>
          <i className="ti ti-check" style={{ marginRight: 4 }}/>Merci pour ton signalement !
        </div>
      )}

      {!user && (
        <div style={{ background: T.surface, borderRadius: 12, padding: "14px 16px", border: `1px solid ${T.border}` }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: T.text, marginBottom: 4 }}>
            Signale les conditions actuelles
          </div>
          <div style={{ fontSize: 12, color: T.muted, marginBottom: 12 }}>
            Tu passes voir la mer ? Donne l'info aux autres chasseurs en 10 secondes.
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <button onClick={() => supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.href } })}
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
                padding: "11px 16px", borderRadius: 10, border: `1px solid ${T.border}`,
                background: T.card, color: T.text, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
              <svg width="18" height="18" viewBox="0 0 48 48">
                <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.2l6.8-6.8C35.8 2.5 30.2 0 24 0 14.7 0 6.7 5.5 2.9 13.6l7.9 6.1C12.6 13.4 17.9 9.5 24 9.5z"/>
                <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17z"/>
                <path fill="#FBBC05" d="M10.8 28.3A14.6 14.6 0 0 1 9.5 24c0-1.5.3-3 .8-4.3l-7.9-6.1A23.9 23.9 0 0 0 0 24c0 3.9.9 7.5 2.5 10.8l8.3-6.5z"/>
                <path fill="#34A853" d="M24 48c6.2 0 11.4-2 15.2-5.5l-7.5-5.8c-2 1.4-4.6 2.3-7.7 2.3-6.1 0-11.4-4-13.2-9.4l-8.3 6.5C6.7 42.5 14.7 48 24 48z"/>
              </svg>
              Continuer avec Google
            </button>
            <button onClick={() => supabase.auth.signInWithOAuth({ provider: "apple", options: { redirectTo: window.location.href } })}
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
                padding: "11px 16px", borderRadius: 10, border: `1px solid ${T.border}`,
                background: "#000", color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
              <svg width="16" height="18" viewBox="0 0 814 1000" fill="white">
                <path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76 0-103.7 40.8-165.9 40.8s-105-37.3-152.8-91.1C66.8 793.7 1 696.2 1 606.6c0-178.3 116.4-272.7 230.8-272.7 59.1 0 108.3 38.9 145.6 38.9 36 0 92.4-41.6 160.9-41.6 25.8 0 128.3 2.6 198.3 99.7zm-234-181.5c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z"/>
              </svg>
              Continuer avec Apple
            </button>
          </div>
        </div>
      )}
    </Card>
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

// ── Barre de recherche de zone ────────────────────────────────
function ZoneSearch({ onSelect, onMyLocation }) {
  const [query, setQuery]       = useState("");
  const [results, setResults]   = useState([]);
  const [focused, setFocused]   = useState(false);

  const handleChange = (e) => {
    const q = e.target.value;
    setQuery(q);
    if (q.trim().length < 2) { setResults([]); return; }
    const lower = q.toLowerCase().normalize("NFD").replace(/\p{Mn}/gu,"");
    const matches = COASTAL_PORTS.filter(p => {
      const name = p.nom.toLowerCase().normalize("NFD").replace(/\p{Mn}/gu,"");
      const country = (COUNTRY_LABELS[p.country]||"").toLowerCase().normalize("NFD").replace(/\p{Mn}/gu,"");
      return name.includes(lower) || country.includes(lower);
    }).slice(0, 8);
    setResults(matches);
  };

  const select = (p) => {
    setQuery(p.nom + (p.country !== "fr" ? ` (${COUNTRY_LABELS[p.country]||""})` : ""));
    setResults([]);
    onSelect(p);
  };

  const clear = () => { setQuery(""); setResults([]); onMyLocation(); };

  return (
    <div style={{ position: "relative", marginBottom: 12 }}>
      <div style={{ display: "flex", gap: 8 }}>
        <div style={{ position: "relative", flex: 1 }}>
          <i className="ti ti-search" style={{
            position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)",
            fontSize: 15, color: T.sub, pointerEvents: "none",
          }}/>
          <input
            value={query}
            onChange={handleChange}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 150)}
            placeholder="Chercher une zone (Brest, Barcelone…)"
            style={{
              width: "100%", boxSizing: "border-box",
              background: T.card, border: `1px solid ${focused ? T.accent : T.border}`,
              borderRadius: 10, padding: "9px 36px 9px 32px",
              fontSize: 13, color: T.text, outline: "none",
              fontFamily: '"Outfit", system-ui, sans-serif',
            }}
          />
          {query.length > 0 && (
            <button onClick={clear} style={{
              position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)",
              background: "none", border: "none", cursor: "pointer",
              color: T.sub, fontSize: 16, lineHeight: 1, padding: 2,
            }}>×</button>
          )}
        </div>
        <button onClick={onMyLocation} title="Ma position" style={{
          background: T.accentBg, border: `1px solid ${T.accent}`, color: T.accent,
          borderRadius: 10, padding: "0 12px", fontSize: 18, cursor: "pointer", flexShrink: 0,
        }}>
          <i className="ti ti-current-location"/>
        </button>
      </div>
      {results.length > 0 && focused && (
        <div style={{
          position: "absolute", top: "calc(100% + 4px)", left: 0, right: 48,
          background: T.card, border: `1px solid ${T.border}`, borderRadius: 10,
          boxShadow: "0 4px 20px rgba(0,0,0,0.3)", zIndex: 100, overflow: "hidden",
        }}>
          {results.map((p, i) => (
            <button key={p.nom} onMouseDown={() => select(p)} style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              width: "100%", padding: "10px 14px",
              background: "none", border: "none", cursor: "pointer",
              borderBottom: i < results.length - 1 ? `1px solid ${T.border}` : "none",
              textAlign: "left",
            }}>
              <span style={{ fontSize: 13, color: T.text, fontWeight: 600 }}>{p.nom}</span>
              <span style={{ fontSize: 11, color: T.sub }}>{COUNTRY_LABELS[p.country] || p.country?.toUpperCase()}</span>
            </button>
          ))}
        </div>
      )}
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
        <span style={{ fontSize: 13, fontWeight: 700, color: T.sub, letterSpacing: 0.4, textTransform: "uppercase" }}>Carte météo Windy</span>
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
            <i className={`ti ${o.icon}`} style={{ fontSize: 16 }}/>{o.label}
          </button>
        ))}
      </div>
      <div style={{ borderRadius: 10, overflow: "hidden", border: `1px solid ${T.border}` }}>
        <iframe key={src} src={src} title="Windy météo marine"
          style={{ width: "100%", height: 320, border: "none", display: "block" }}
          loading="lazy" allow="geolocation"/>
      </div>
      <div style={{ fontSize: 11, color: T.muted, marginTop: 8 }}>Source : Windy.com · Modèle ECMWF</div>
    </div>
  );
}

// ── Webcams côtières mondiales ────────────────────────────────
const COASTAL_CAMS = [
  { id:"biarritz",   nom:"Biarritz",               lat:43.4832, lon:-1.5586, country:"fr", embed:"https://www.skylinewebcams.com/en/webcam/france/nouvelle-aquitaine/pyrenees-atlantiques/biarritz.html" },
  { id:"marseille",  nom:"Marseille — Vieux-Port",  lat:43.2965, lon: 5.3698, country:"fr", embed:"https://www.skylinewebcams.com/en/webcam/france/provence-alpes-cote-dazur/bouches-du-rhone/marseille.html" },
  { id:"nice",       nom:"Nice",                    lat:43.6946, lon: 7.2632, country:"fr", embed:"https://www.skylinewebcams.com/en/webcam/france/provence-alpes-cote-dazur/alpes-maritimes/nice.html" },
  { id:"sables",     nom:"Les Sables-d'Olonne",     lat:46.4943, lon:-1.7977, country:"fr", embed:"https://www.skylinewebcams.com/en/webcam/france/pays-de-la-loire/vendee/les-sables-d-olonne.html" },
  { id:"saint-malo", nom:"Saint-Malo",              lat:48.6493, lon:-2.0205, country:"fr", embed:"https://www.skylinewebcams.com/en/webcam/france/bretagne/ille-et-vilaine/saint-malo.html" },
  { id:"ajaccio",    nom:"Ajaccio",                 lat:41.9194, lon: 8.7386, country:"fr", embed:"https://www.skylinewebcams.com/en/webcam/france/corse/corse-du-sud/ajaccio.html" },
  { id:"cannes",     nom:"Cannes",                  lat:43.5528, lon: 7.0174, country:"fr", embed:"https://www.skylinewebcams.com/en/webcam/france/provence-alpes-cote-dazur/alpes-maritimes/cannes.html" },
  { id:"cap-dagde",  nom:"Cap d'Agde",              lat:43.2786, lon: 3.5028, country:"fr", embed:"https://www.skylinewebcams.com/en/webcam/france/occitanie/herault/cap-dagde.html" },
  { id:"barcelona",  nom:"Barcelone",               lat:41.3999, lon: 2.1588, country:"es", embed:"https://www.skylinewebcams.com/en/webcam/espana/cataluna/barcelona/barceloneta.html" },
  { id:"palma",      nom:"Palma de Majorque",        lat:39.5696, lon: 2.6502, country:"es", embed:"https://www.skylinewebcams.com/en/webcam/espana/islas-baleares/illes-balears/palma.html" },
  { id:"malaga",     nom:"Málaga",                  lat:36.7196, lon:-4.4214, country:"es", embed:"https://www.skylinewebcams.com/en/webcam/espana/andalucia/malaga/malaga.html" },
  { id:"tarifa",     nom:"Tarifa",                  lat:36.0143, lon:-5.6008, country:"es", embed:"https://www.skylinewebcams.com/en/webcam/espana/andalucia/cadiz/tarifa.html" },
  { id:"tenerife",   nom:"Tenerife",                lat:28.4636, lon:-16.2518,country:"es", embed:"https://www.skylinewebcams.com/en/webcam/espana/canarias/santa-cruz-de-tenerife/santa-cruz-de-tenerife.html" },
  { id:"naples",     nom:"Naples",                  lat:40.8388, lon:14.2574, country:"it", embed:"https://www.skylinewebcams.com/en/webcam/italia/campania/napoli/naples.html" },
  { id:"palermo",    nom:"Palerme",                 lat:38.1156, lon:13.3613, country:"it", embed:"https://www.skylinewebcams.com/en/webcam/italia/sicilia/palermo/palermo.html" },
  { id:"amalfi",     nom:"Côte Amalfitaine",        lat:40.6340, lon:14.6026, country:"it", embed:"https://www.skylinewebcams.com/en/webcam/italia/campania/salerno/positano.html" },
  { id:"cagliari",   nom:"Cagliari",                lat:39.2097, lon: 9.1135, country:"it", embed:"https://www.skylinewebcams.com/en/webcam/italia/sardinia/cagliari/cagliari.html" },
  { id:"portofino",  nom:"Portofino",               lat:44.3030, lon: 9.2100, country:"it", embed:"https://www.skylinewebcams.com/en/webcam/italia/liguria/genova/portofino.html" },
  { id:"dubrovnik",  nom:"Dubrovnik",               lat:42.6507, lon:18.0944, country:"hr", embed:"https://www.skylinewebcams.com/en/webcam/hrvatska/dubrovacko-neretvanska/dubrovnik/old-town.html" },
  { id:"split",      nom:"Split",                   lat:43.5081, lon:16.4402, country:"hr", embed:"https://www.skylinewebcams.com/en/webcam/hrvatska/splitsko-dalmatinska/split/riva-promenade.html" },
  { id:"cascais",    nom:"Cascais",                 lat:38.6979, lon:-9.4215, country:"pt", embed:"https://www.skylinewebcams.com/en/webcam/portugal/lisboa/cascais/cascais.html" },
  { id:"faro",       nom:"Faro",                    lat:37.0194, lon:-7.9322, country:"pt", embed:"https://www.skylinewebcams.com/en/webcam/portugal/faro/faro/faro.html" },
  { id:"santorini",  nom:"Santorin",                lat:36.3932, lon:25.4615, country:"gr", embed:"https://www.skylinewebcams.com/en/webcam/hellas/notio-aigaio/santorini/oia.html" },
  { id:"mykonos",    nom:"Mykonos",                 lat:37.4467, lon:25.3289, country:"gr", embed:"https://www.skylinewebcams.com/en/webcam/hellas/notio-aigaio/mykonos/mykonos.html" },
];

function CoastalCams({ lat, lon }) {
  const sorted = [...COASTAL_CAMS]
    .map(c => ({ ...c, dist: distKm(lat, lon, c.lat, c.lon) }))
    .sort((a, b) => a.dist - b.dist)
    .slice(0, 3);
  const [selected, setSelected] = useState(sorted[0]?.id);
  const cam = sorted.find(c => c.id === selected) || sorted[0];
  if (!cam) return null;
  const countryFlag = { fr:"🇫🇷", es:"🇪🇸", it:"🇮🇹", hr:"🇭🇷", pt:"🇵🇹", gr:"🇬🇷", ma:"🇲🇦", tr:"🇹🇷", gb:"🇬🇧", tn:"🇹🇳", dz:"🇩🇿" };
  return (
    <div style={{ background: T.card, borderRadius: 14, padding: "14px 16px", marginBottom: 12, border: `1px solid ${T.border}` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
        <i className="ti ti-camera" style={{ fontSize: 18, color: T.accent }}/>
        <span style={{ fontSize: 13, fontWeight: 700, color: T.sub, letterSpacing: 0.4, textTransform: "uppercase" }}>Webcam côtière en direct</span>
      </div>
      {/* Liens webcams — les iframes skylinewebcams sont bloquées par X-Frame-Options */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {sorted.map(c => (
          <a key={c.id} href={c.embed} target="_blank" rel="noopener noreferrer" style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            background: T.surface, borderRadius: 10, padding: "12px 14px",
            border: `1px solid ${selected === c.id ? T.accent : T.border}`,
            textDecoration: "none", color: T.text,
          }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{countryFlag[c.country] || ""} {c.nom}</div>
              <div style={{ fontSize: 11, color: T.muted, marginTop: 2 }}>{Math.round(c.dist)} km · skylinewebcams.com</div>
            </div>
            <i className="ti ti-external-link" style={{ fontSize: 16, color: T.accent, flexShrink: 0 }}/>
          </a>
        ))}
      </div>
      <div style={{ fontSize: 11, color: T.muted, marginTop: 8 }}>Ouvre la webcam dans un nouvel onglet</div>
    </div>
  );
}

export default function AllerChasser() {
  const { user } = useAuth();
  const [location, setLocation]         = useState(null);
  const [locationName, setLocationName] = useState("Localisation…");
  const [marine, setMarine]             = useState(null);
  const [wind, setWind]                 = useState(null);
  const [sun, setSun]                   = useState(null);
  const [port, setPort]                 = useState(COASTAL_PORTS[0]);
  const [loading, setLoading]           = useState(true);
  const [lastRefresh, setLastRefresh]   = useState(null);
  const [userCoords, setUserCoords]     = useState(null);
  const [searchMode, setSearchMode]     = useState(false);
  const [communityReports, setCommunityReports] = useState([]);

  const fetchCommunityReports = useCallback(async (portNom) => {
    if (!portNom) return;
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data } = await supabase
      .from("condition_reports")
      .select("visibility, created_at")
      .eq("port_name", portNom)
      .gte("created_at", since)
      .order("created_at", { ascending: false });
    setCommunityReports(data || []);
  }, []);

  useEffect(() => { fetchCommunityReports(port?.nom); }, [port?.nom, fetchCommunityReports]);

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

  // Fetch conditions for a manually selected port
  const fetchForPort = useCallback(async (p) => {
    setSearchMode(true);
    setLocationName(`${p.nom}${p.country !== "fr" ? ` (${COUNTRY_LABELS[p.country]||""})` : ""}`);
    setLocation({ lat: p.lat, lon: p.lon });
    setLoading(true);
    const key = `meteo_${Math.round(p.lat*10)}_${Math.round(p.lon*10)}`;
    const cached = cacheGet(key);
    if (cached) {
      setMarine(cached.marine); setWind(cached.wind); setSun(cached.sun);
      setPort(cached.port); setLastRefresh(cached.ts);
      setLoading(false); return;
    }
    setPort(p);
    try {
      const [marineRes, windRes, sunRes] = await Promise.allSettled([
        fetch(`https://api.open-meteo.com/v1/marine?latitude=${p.lat}&longitude=${p.lon}&current=wave_height,wave_direction,wave_period,swell_wave_height,swell_wave_direction,swell_wave_period,sea_surface_temperature&timezone=auto`).then(r => r.json()),
        fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&current=temperature_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,weathercode&hourly=visibility&daily=sunrise,sunset&timezone=auto&forecast_days=1`).then(r => r.json()),
        fetch(`https://api.sunrise-sunset.org/json?lat=${p.lat}&lng=${p.lon}&formatted=0`).then(r => r.json()),
      ]);
      const m = marineRes.status === "fulfilled" ? marineRes.value : null;
      const w = windRes.status  === "fulfilled" ? windRes.value  : null;
      const s = sunRes.status   === "fulfilled" ? sunRes.value   : null;
      setMarine(m); setWind(w); setSun(s);
      const ts = new Date().toLocaleTimeString("fr-FR", { hour:"2-digit", minute:"2-digit" });
      setLastRefresh(ts);
      cacheSet(key, { marine: m, wind: w, sun: s, port: p, ts }, 15*60*1000);
    } catch (e) { console.error("Erreur météo zone:", e); }
    setLoading(false);
  }, []);

  const handleMyLocation = useCallback(() => {
    setSearchMode(false);
    if (userCoords) {
      fetchAll(userCoords.lat, userCoords.lon);
    } else {
      setLocationName("Localisation…");
      navigator.geolocation?.getCurrentPosition(
        (pos) => {
          const { latitude: lat, longitude: lon } = pos.coords;
          setUserCoords({ lat, lon }); setLocation({ lat, lon });
          fetchAll(lat, lon);
        },
        () => fetchAll(43.2965, 5.3800),
        { timeout: 8000, enableHighAccuracy: false }
      );
    }
  }, [userCoords, fetchAll]);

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

  const meteoScore = scoreConditions(marine, wind);
  const score = (() => {
    if (meteoScore === null) return null;
    if (communityReports.length === 0) return meteoScore;
    const avgVis = communityReports.reduce((s, r) => s + r.visibility, 0) / communityReports.length;
    // vis 1-3 → score 0-100 : trouble=0, moyenne=50, claire=100
    const communityScore = (avgVis - 1) / 2 * 100;
    // 40% météo + 60% retours chasseurs (ground truth prime sur le modèle)
    return Math.round(meteoScore * 0.4 + communityScore * 0.6);
  })();

  if (loading) return (
    <div style={{ fontFamily: '"Outfit", system-ui, sans-serif', paddingBottom: 80 }}>
      <div style={{ background: T.nav, padding: "14px 16px", borderBottom: `1px solid ${T.border}` }}>
        <div style={{ fontSize: 22, fontWeight: 700, color: T.text, fontFamily: '"Bebas Neue", system-ui, sans-serif' }}>Aller Chasser</div>
        <div style={{ fontSize: 12, color: T.sub, marginTop: 3 }}>Chargement des conditions…</div>
        <div style={{ marginTop: 10 }}><ZoneSearch onSelect={fetchForPort} onMyLocation={handleMyLocation}/></div>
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
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: T.text, fontFamily: '"Bebas Neue", system-ui, sans-serif' }}>Aller Chasser</div>
            <div style={{ fontSize: 12, color: T.sub, marginTop: 3 }}>
              <i className={`ti ${searchMode ? "ti-map-pin-search" : "ti-map-pin"}`} style={{ fontSize: 11 }}/> {locationName}
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <button onClick={() => searchMode ? fetchForPort(port) : (userCoords && fetchAll(userCoords.lat, userCoords.lon))} style={{
              background: T.accentBg, border: `1px solid ${T.accent}`, color: T.accent,
              borderRadius: 8, padding: "5px 10px", fontSize: 12, cursor: "pointer",
            }}>
              <i className="ti ti-refresh" style={{ fontSize: 12 }}/> Actualiser
            </button>
            {lastRefresh && <div style={{ fontSize: 10, color: T.muted, marginTop: 3 }}>Màj {lastRefresh}</div>}
          </div>
        </div>
        <ZoneSearch onSelect={fetchForPort} onMyLocation={handleMyLocation}/>
      </div>

      <div style={{ padding: "12px 16px" }}>

        {/* ① Score global */}
        {score !== null && <ScoreBar score={score} communityCount={communityReports.length}/>}

        {/* ② Retours chasseurs locaux */}
        <CommunityReportCard port={port} user={user} reports={communityReports} onNewReport={() => fetchCommunityReports(port?.nom)}/>

        {/* ③ État de la mer */}
        <Card title="État de la mer" icon="ti-waves">
          <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
            <Stat label="Vagues" value={wh} unit="m"/>
            <Stat label="Houle" value={sh} unit="m" sub={sp !== "—" ? `Pér. ${sp}s` : ""}/>
            <Stat label="Temp. eau" value={sst} unit="°C"/>
          </div>

          {/* Visibilité eau estimée via période de houle */}
          {(() => {
            const hP = marine?.current?.swell_wave_period ?? null;
            if (hP === null) return null;
            const v = hP < 5  ? { label: "Très mauvaise", color: T.danger }
                    : hP < 7  ? { label: "Mauvaise",      color: T.warn }
                    : hP < 9  ? { label: "Moyenne",        color: "#F39C12" }
                    : hP < 11 ? { label: "Bonne",          color: "#27AE60" }
                    :           { label: "Excellente",      color: T.accent };
            return (
              <div style={{
                display: "flex", alignItems: "center", gap: 10,
                background: T.surface, borderRadius: 10, padding: "10px 12px", marginBottom: 10,
              }}>
                <i className="ti ti-eye" style={{ fontSize: 22, color: v.color, flexShrink: 0 }}/>
                <div>
                  <div style={{ fontSize: 11, color: T.sub }}>Visibilité eau estimée</div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: v.color }}>{v.label}</div>
                  <div style={{ fontSize: 10, color: T.muted }}>Basé sur la période de houle ({sp !== "—" ? `${sp}s` : "—"})</div>
                </div>
              </div>
            );
          })()}

          {wd !== null && (
            <div style={{ fontSize: 12, color: T.sub, marginBottom: 8 }}>
              <i className="ti ti-arrow-up" style={{ display: "inline-block", transform: `rotate(${wd}deg)`, fontSize: 12 }}/>{" "}
              Direction houle : {degToCard(wd)} ({wd}°)
            </div>
          )}
          <div style={{ fontSize: 11, color: T.muted }}>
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

        {/* ③ Vent — carte dédiée */}
        <Card title="Vent" icon="ti-wind">
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{
              width: 72, height: 72, borderRadius: "50%", flexShrink: 0,
              border: `2px solid ${T.border}`,
              display: "flex", alignItems: "center", justifyContent: "center",
              background: T.surface,
            }}>
              {windD !== null ? (
                <i className="ti ti-arrow-up" style={{
                  fontSize: 32, color: T.accent, display: "block",
                  transform: `rotate(${windD}deg)`, lineHeight: 1,
                }}/>
              ) : (
                <span style={{ fontSize: 13, color: T.muted }}>—</span>
              )}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 38, fontWeight: 800, color: T.text, fontFamily: '"Bebas Neue", system-ui, sans-serif', lineHeight: 1 }}>
                {windK}<span style={{ fontSize: 14, fontWeight: 400, color: T.sub }}> km/h</span>
              </div>
              {windD !== null && (
                <div style={{ fontSize: 14, color: T.accent, fontWeight: 600, marginTop: 2 }}>
                  {degToCard(windD)} · {windD}°
                </div>
              )}
              <div style={{ fontSize: 12, color: T.muted, marginTop: 2 }}>
                Rafales <strong style={{ color: T.text }}>{windG}</strong> km/h
              </div>
            </div>
          </div>
          {parseFloat(windK) > 25 && (
            <div style={{ background: T.warnBg, borderRadius: 8, padding: "8px 12px", marginTop: 12, fontSize: 12, color: T.warn }}>
              ⚠️ Vent fort — sortie en mer déconseillée
            </div>
          )}
        </Card>

        {/* ④ Marées */}
        <TidesCard port={port} windTz={tz}/>

        {/* ⑤ Météo générale */}
        <Card title="Météo" icon={`ti ${wmoIcon(wcode)}`}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
            <i className={`ti ${wmoIcon(wcode)}`} style={{ fontSize: 36, color: T.accent }}/>
            <div>
              <div style={{ fontSize: 26, fontWeight: 800, color: T.text }}>{temp}°C</div>
              <div style={{ fontSize: 13, color: T.sub }}>{wmoLabel(wcode)}</div>
            </div>
            <div style={{ marginLeft: "auto" }}>
              <Stat label="Visibilité" value={visKm} unit="km"/>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, paddingTop: 10, borderTop: `1px solid ${T.border}` }}>
            <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 6, color: T.sub, fontSize: 13 }}>
              <i className="ti ti-sunrise" style={{ color: "#F5C518", fontSize: 16 }}/> {sunriseLocal}
            </div>
            <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 6, color: T.sub, fontSize: 13 }}>
              <i className="ti ti-sunset" style={{ color: "#E67E22", fontSize: 16 }}/> {sunsetLocal}
            </div>
          </div>
        </Card>

        {/* ⑥ Webcams — confirmation visuelle */}
        {location && <CoastalCams lat={location.lat} lon={location.lon}/>}

        {/* ⑦ Checklist sécurité */}
        <ChecklistCard/>

        {/* ⑧ Réglementation */}
        <ReglementationSection/>

        {/* ⑨ Windy */}
        {location && <WindyWidget lat={location.lat} lon={location.lon}/>}

      </div>
    </div>
  );
}

