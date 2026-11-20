import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { T, FONT } from "@/theme";
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

const NIVEAUX   = ["Débutant","Intermédiaire","Confirmé","Expert","Spécialiste"];
const REGIONS   = ["Manche","Bretagne Nord","Bretagne Sud","Vendée / Charente","Gironde / Landes","Pays Basque","Catalogne","Languedoc","PACA","Corse"];
const FREQ      = ["Occasionnel (1×/mois)","Régulier (1×/sem)","Intensif (3×+/sem)"];

// ── Leaflet helpers ──────────────────────────────────────────────────
function makeIcon(color = T.accent, size = 28) {
  return L.divIcon({
    className: "",
    html: `<div style="width:${size}px;height:${size}px;border-radius:50% 50% 50% 0;background:${color};border:2px solid white;transform:rotate(-45deg);box-shadow:0 2px 8px rgba(0,0,0,0.35)"></div>`,
    iconSize: [size, size], iconAnchor: [size / 2, size], popupAnchor: [0, -size],
  });
}

function MapClickCapture({ onClick }) {
  useMapEvents({ click: (e) => onClick(e.latlng.lat, e.latlng.lng) });
  return null;
}

function FlyTo({ pos, zoom = 12 }) {
  const map = useMap();
  useEffect(() => {
    if (pos) map.flyTo([pos.lat, pos.lon], zoom, { duration: 1.2 });
  }, [pos, map, zoom]);
  return null;
}

// ── Avatar & badges ──────────────────────────────────────────────────
function Avatar({ profil, size = 44 }) {
  if (profil?.avatar_url) return (
    <img src={profil.avatar_url} alt=""
      style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }}/>
  );
  const initials = (profil?.pseudo || "?").slice(0, 2).toUpperCase();
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%", background: T.accentBg,
      display: "flex", alignItems: "center", justifyContent: "center",
      color: T.accent, fontSize: size * 0.35, fontWeight: 800, flexShrink: 0,
    }}>{initials}</div>
  );
}

function NiveauBadge({ niveau }) {
  const colors = { Débutant: "#27AE60", Intermédiaire: "#2980B9", Confirmé: T.accent,
    Expert: "#8E44AD", Spécialiste: "#C0392B" };
  return (
    <span style={{ fontSize: 10, padding: "2px 8px", borderRadius: 20, fontWeight: 700,
      background: (colors[niveau] || T.accent) + "22", color: colors[niveau] || T.accent }}>
      {niveau || "Non renseigné"}
    </span>
  );
}

// ── Fiche buddy ──────────────────────────────────────────────────────
function BuddyCard({ buddy, onContact }) {
  const [expanded, setExpanded] = useState(false);
  const p = buddy.profil_public || {};
  return (
    <div style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 14, marginBottom: 10, overflow: "hidden" }}>
      <div style={{ padding: "13px 14px", display: "flex", gap: 12, alignItems: "flex-start" }}>
        <Avatar profil={p} size={46}/>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span style={{ fontSize: 15, fontWeight: 800, color: T.text }}>{p.pseudo || "Chasseur"}</span>
            <NiveauBadge niveau={p.niveau}/>
          </div>
          <div style={{ fontSize: 12, color: T.sub, marginTop: 2 }}>
            <i className="ti ti-map-pin" style={{ marginRight: 3 }}/>{p.region || "Région non renseignée"}
          </div>
          {buddy.frequence && (
            <div style={{ fontSize: 11, color: T.muted, marginTop: 2 }}>{buddy.frequence}</div>
          )}
          {buddy.message_intro && (
            <div style={{ fontSize: 13, color: T.text, marginTop: 6, lineHeight: 1.45,
              display: expanded ? "block" : "-webkit-box",
              WebkitLineClamp: expanded ? undefined : 2,
              WebkitBoxOrient: "vertical", overflow: "hidden" }}>
              "{buddy.message_intro}"
            </div>
          )}
          {buddy.message_intro?.length > 90 && (
            <button onClick={() => setExpanded(!expanded)} style={{
              background: "none", border: "none", color: T.accent, fontSize: 11,
              cursor: "pointer", padding: "2px 0", marginTop: 2 }}>
              {expanded ? "Réduire" : "Lire plus"}
            </button>
          )}
        </div>
      </div>
      <div style={{ borderTop: `1px solid ${T.border}`, padding: "8px 14px",
        display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <button onClick={() => onContact(buddy)} style={{
          background: T.accent, color: "#fff", border: "none", borderRadius: 8,
          padding: "7px 16px", fontSize: 13, fontWeight: 700, cursor: "pointer",
          display: "flex", alignItems: "center", gap: 6,
        }}>
          <i className="ti ti-message-circle"/>Contacter
        </button>
      </div>
    </div>
  );
}

// ── Formulaire d'inscription buddy ───────────────────────────────────
function MonAnnonceForm({ existing, onSaved, onDelete }) {
  const { user } = useAuth();
  const [form, setForm] = useState(existing || {
    frequence: FREQ[1],
    regions_souhaitees: [],
    message_intro: "",
    niveau_min: NIVEAUX[0],
    visible: true,
  });
  const [saving, setSaving] = useState(false);

  const set = (field) => (val) => setForm((f) => ({ ...f, [field]: val }));

  const toggleRegion = (r) => {
    const arr = form.regions_souhaitees || [];
    set("regions_souhaitees")(arr.includes(r) ? arr.filter((x) => x !== r) : [...arr, r]);
  };

  const save = async () => {
    if (!user) return;
    setSaving(true);
    await supabase.from("buddy_annonce").upsert({ user_id: user.id, ...form }, { onConflict: "user_id" });
    setSaving(false);
    onSaved();
  };

  const del = async () => {
    if (!user || !existing) return;
    if (!confirm("Retirer ton annonce ?")) return;
    await supabase.from("buddy_annonce").delete().eq("user_id", user.id);
    onDelete();
  };

  return (
    <div style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 14, padding: 16, marginBottom: 12 }}>
      <div style={{ fontSize: 14, fontWeight: 800, color: T.text, marginBottom: 12 }}>
        {existing ? "Modifier mon annonce" : "Créer mon annonce buddy"}
      </div>
      <div style={{ marginBottom: 10 }}>
        <label style={{ fontSize: 11, color: T.sub, display: "block", marginBottom: 4 }}>Ma fréquence de sortie</label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {FREQ.map((f) => (
            <button key={f} onClick={() => set("frequence")(f)} style={{
              background: form.frequence === f ? T.accent : T.surface,
              color: form.frequence === f ? "#fff" : T.sub,
              border: `1px solid ${form.frequence === f ? T.accent : T.border}`,
              borderRadius: 20, padding: "5px 12px", fontSize: 12, cursor: "pointer",
            }}>{f}</button>
          ))}
        </div>
      </div>
      <div style={{ marginBottom: 10 }}>
        <label style={{ fontSize: 11, color: T.sub, display: "block", marginBottom: 4 }}>Niveau minimum pour le buddy</label>
        <select value={form.niveau_min} onChange={(e) => set("niveau_min")(e.target.value)} style={{
          background: T.surface, border: `1px solid ${T.border}`, borderRadius: 8, color: T.text,
          padding: "8px 10px", fontSize: 13, width: "100%",
        }}>
          {NIVEAUX.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </div>
      <div style={{ marginBottom: 10 }}>
        <label style={{ fontSize: 11, color: T.sub, display: "block", marginBottom: 6 }}>Régions souhaitées</label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
          {REGIONS.map((r) => {
            const sel = (form.regions_souhaitees || []).includes(r);
            return (
              <button key={r} onClick={() => toggleRegion(r)} style={{
                background: sel ? T.accentBg : T.surface, color: sel ? T.accent : T.sub,
                border: `1px solid ${sel ? T.accent : T.border}`,
                borderRadius: 20, padding: "4px 10px", fontSize: 11, cursor: "pointer",
              }}>{r}</button>
            );
          })}
        </div>
      </div>
      <div style={{ marginBottom: 12 }}>
        <label style={{ fontSize: 11, color: T.sub, display: "block", marginBottom: 4 }}>Message de présentation</label>
        <textarea value={form.message_intro} onChange={(e) => set("message_intro")(e.target.value)}
          placeholder="Présente-toi, tes habitudes, ton spot préféré…" rows={3}
          style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 8, color: T.text,
            padding: "9px 12px", fontSize: 13, width: "100%", resize: "vertical", fontFamily: "inherit" }}/>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
          <input type="checkbox" checked={form.visible} onChange={(e) => set("visible")(e.target.checked)}/>
          <span style={{ fontSize: 12, color: T.sub }}>Annonce visible</span>
        </label>
        <div style={{ display: "flex", gap: 8 }}>
          {existing && (
            <button onClick={del} style={{ background: T.dangerBg, color: T.danger, border: "none",
              borderRadius: 8, padding: "7px 14px", fontSize: 12, cursor: "pointer" }}>Supprimer</button>
          )}
          <button onClick={save} disabled={saving} style={{
            background: T.accent, color: "#fff", border: "none", borderRadius: 8,
            padding: "7px 16px", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
            {saving ? "Enregistrement…" : "Publier"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Onglet Spots — carte des chasseurs disponibles sur un spot ────────
function SpotTab({ user }) {
  const [spots, setSpots]           = useState([]);
  const [mySpot, setMySpot]         = useState(null);
  const [loading, setLoading]       = useState(true);
  const [showForm, setShowForm]     = useState(false);
  const [pendingPos, setPendingPos] = useState(null);
  const [flyTarget, setFlyTarget]   = useState(null);
  const [message, setMessage]       = useState("");
  const [saving, setSaving]         = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError]     = useState(null);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("spot_chasseur")
      .select("*, profil_public(pseudo, avatar_url, niveau, user_id)")
      .eq("visible", true);
    setSpots(data || []);
    if (user) {
      const mine = (data || []).find((s) => s.user_id === user.id);
      setMySpot(mine || null);
      if (mine) { setPendingPos({ lat: mine.lat, lon: mine.lon }); setMessage(mine.message || ""); }
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const geolocate = () => {
    if (!navigator.geolocation) { setGpsError("GPS non disponible sur cet appareil"); return; }
    setGpsLoading(true); setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        setPendingPos({ lat, lon });
        setFlyTarget({ lat, lon });
        setGpsLoading(false);
      },
      () => { setGpsError("Position indisponible — clique sur la carte"); setGpsLoading(false); },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const save = async () => {
    if (!user || !pendingPos) return;
    setSaving(true);
    await supabase.from("spot_chasseur").upsert({
      user_id: user.id, lat: pendingPos.lat, lon: pendingPos.lon,
      message: message.trim(), visible: true,
    }, { onConflict: "user_id" });
    setSaving(false); setShowForm(false); setFlyTarget(null);
    load();
  };

  const deleteSpot = async () => {
    if (!user) return;
    if (!confirm("Retirer ton spot de la carte ?")) return;
    await supabase.from("spot_chasseur").delete().eq("user_id", user.id);
    setMySpot(null); setPendingPos(null); setMessage(""); load();
  };

  const handleContact = (spot) => {
    window.dispatchEvent(new CustomEvent("spearmeet:open-message", {
      detail: { targetUserId: spot.user_id, pseudo: spot.profil_public?.pseudo },
    }));
  };

  return (
    <div>
      {/* Info bandeau */}
      <div style={{ padding: "8px 14px", fontSize: 12, color: T.sub, background: T.surface,
        borderBottom: `1px solid ${T.border}`, display: "flex", alignItems: "center", gap: 6 }}>
        <i className="ti ti-info-circle" style={{ color: T.accent, flexShrink: 0 }}/>
        Chasseurs disponibles pour partager une sortie ou leurs conseils.
        {showForm && " Clique sur la carte pour placer ton pin."}
      </div>

      {/* Carte Leaflet */}
      <div style={{ height: 370, position: "relative" }}>
        <MapContainer
          center={[43.5, 5]}
          zoom={6}
          style={{ height: "100%", width: "100%", zIndex: 1 }}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution="&copy; OpenStreetMap contributors"
          />
          {/* Capture du clic uniquement en mode édition */}
          {showForm && (
            <MapClickCapture onClick={(lat, lon) => { setPendingPos({ lat, lon }); setFlyTarget(null); }}/>
          )}
          {/* Fly to GPS position */}
          {flyTarget && <FlyTo pos={flyTarget}/>}

          {/* Spots des autres chasseurs */}
          {spots.filter((s) => s.user_id !== user?.id).map((s) => (
            <Marker key={s.id} position={[s.lat, s.lon]} icon={makeIcon(T.accent, 28)}>
              <Popup>
                <div style={{ minWidth: 170, fontFamily: "system-ui" }}>
                  <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 2 }}>
                    {s.profil_public?.pseudo || "Chasseur"}
                  </div>
                  {s.profil_public?.niveau && (
                    <div style={{ fontSize: 11, color: "#777", marginBottom: 4 }}>{s.profil_public.niveau}</div>
                  )}
                  {s.message && (
                    <div style={{ fontSize: 12, color: "#333", lineHeight: 1.4, marginBottom: 8 }}>
                      "{s.message}"
                    </div>
                  )}
                  <button
                    onClick={() => handleContact(s)}
                    style={{
                      width: "100%", background: T.accent, color: "#fff", border: "none",
                      borderRadius: 6, padding: "6px 0", fontSize: 12, fontWeight: 700, cursor: "pointer",
                    }}>
                    <i className="ti ti-message-circle"/> Contacter
                  </button>
                </div>
              </Popup>
            </Marker>
          ))}

          {/* Mon spot actif (vert si pas en édition, jaune en édition) */}
          {mySpot && !showForm && (
            <Marker position={[mySpot.lat, mySpot.lon]} icon={makeIcon(T.success, 28)}>
              <Popup>
                <div style={{ fontSize: 12, fontFamily: "system-ui" }}>
                  <strong>Mon spot (actif)</strong>
                  {mySpot.message && <div style={{ marginTop: 4 }}>{mySpot.message}</div>}
                </div>
              </Popup>
            </Marker>
          )}

          {/* Pin en cours de placement */}
          {showForm && pendingPos && (
            <Marker position={[pendingPos.lat, pendingPos.lon]} icon={makeIcon(T.warn, 30)}>
              <Popup>
                <span style={{ fontSize: 11 }}>Mon spot (en cours)</span>
              </Popup>
            </Marker>
          )}
        </MapContainer>

        {/* Bouton flottant sur la carte */}
        {user && !showForm && (
          <button
            onClick={() => { setShowForm(true); }}
            style={{
              position: "absolute", bottom: 12, right: 12, zIndex: 500,
              background: T.accent, color: "#fff", border: "none",
              borderRadius: 20, padding: "8px 16px", fontSize: 13, fontWeight: 700,
              cursor: "pointer", boxShadow: "0 2px 14px rgba(0,0,0,0.4)",
              display: "flex", alignItems: "center", gap: 6,
            }}>
            <i className="ti ti-map-pin"/>
            {mySpot ? "Modifier mon spot" : "Je marque mon spot"}
          </button>
        )}
        {!user && (
          <div style={{
            position: "absolute", bottom: 12, left: "50%", transform: "translateX(-50%)",
            zIndex: 500, background: "rgba(0,0,0,0.75)", color: "#fff", borderRadius: 20,
            padding: "7px 14px", fontSize: 12,
          }}>
            Connecte-toi pour partager ton spot
          </div>
        )}
      </div>

      {/* Formulaire spot */}
      {showForm && (
        <div style={{ padding: "14px 14px", background: T.card, borderTop: `1px solid ${T.border}` }}>
          <div style={{ fontSize: 15, fontWeight: 800, color: T.text, marginBottom: 10 }}>
            {mySpot ? "Modifier mon spot" : "Partager mon spot"}
          </div>

          {/* Géolocalisation */}
          <button onClick={geolocate} disabled={gpsLoading} style={{
            width: "100%", padding: "10px 0", borderRadius: 8, marginBottom: 8,
            border: `1px solid ${T.border}`, background: T.surface, color: T.sub,
            fontSize: 13, cursor: gpsLoading ? "default" : "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
          }}>
            <i className={`ti ${gpsLoading ? "ti-loader-2" : "ti-current-location"}`}
              style={{ animation: gpsLoading ? "spin 1s linear infinite" : "none" }}/>
            {gpsLoading ? "Localisation en cours…" : "Me géolocaliser automatiquement"}
          </button>

          {gpsError && (
            <div style={{ fontSize: 11, color: T.danger, marginBottom: 8, textAlign: "center" }}>
              {gpsError}
            </div>
          )}

          {pendingPos ? (
            <div style={{ fontSize: 12, color: T.success, marginBottom: 10, textAlign: "center" }}>
              ✓ Position placée : {pendingPos.lat.toFixed(4)}, {pendingPos.lon.toFixed(4)}
            </div>
          ) : (
            <div style={{ fontSize: 12, color: T.muted, marginBottom: 10, textAlign: "center" }}>
              ☝️ Clique sur la carte pour placer ton pin
            </div>
          )}

          {/* Message */}
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Message pour les voyageurs : 'Dispo les weekends, je connais bien les roches de…'"
            rows={2}
            style={{
              width: "100%", background: T.surface, border: `1px solid ${T.border}`,
              borderRadius: 8, color: T.text, padding: "9px 12px", fontSize: 13,
              resize: "none", fontFamily: "inherit", boxSizing: "border-box", marginBottom: 10,
            }}
          />

          {/* Actions */}
          <div style={{ display: "flex", gap: 8 }}>
            {mySpot && (
              <button onClick={deleteSpot} style={{
                background: T.dangerBg, color: T.danger, border: "none",
                borderRadius: 8, padding: "9px 14px", fontSize: 13, cursor: "pointer", flexShrink: 0,
              }}>
                <i className="ti ti-trash"/> Retirer
              </button>
            )}
            <button onClick={() => { setShowForm(false); setFlyTarget(null); }} style={{
              flex: 1, background: T.surface, color: T.sub, border: `1px solid ${T.border}`,
              borderRadius: 8, padding: "9px 0", fontSize: 13, cursor: "pointer",
            }}>Annuler</button>
            <button onClick={save} disabled={saving || !pendingPos} style={{
              flex: 2, background: pendingPos ? T.accent : T.muted, color: "#fff", border: "none",
              borderRadius: 8, padding: "9px 0", fontSize: 13, fontWeight: 700,
              cursor: pendingPos ? "pointer" : "default",
            }}>
              {saving ? "Enregistrement…" : "Publier mon spot"}
            </button>
          </div>
        </div>
      )}

      {/* Compteur */}
      {!loading && !showForm && (
        <div style={{ padding: "8px 14px", fontSize: 12, color: T.muted, textAlign: "center" }}>
          {spots.filter((s) => s.user_id !== user?.id).length} chasseur{spots.filter((s) => s.user_id !== user?.id).length !== 1 ? "s" : ""} disponible{spots.filter((s) => s.user_id !== user?.id).length !== 1 ? "s" : ""} sur leur spot
        </div>
      )}
    </div>
  );
}

// ── Page principale ──────────────────────────────────────────────────
export default function BuddyChasse({ onBack }) {
  const { user } = useAuth();
  const [tab, setTab]               = useState("annonces");
  const [buddies, setBuddies]       = useState([]);
  const [myAnnonce, setMyAnnonce]   = useState(null);
  const [loading, setLoading]       = useState(true);
  const [showForm, setShowForm]     = useState(false);
  const [filterRegion, setFilterRegion] = useState("Toutes");
  const [filterNiveau, setFilterNiveau] = useState("Tous");

  const load = useCallback(async () => {
    const { data: list } = await supabase
      .from("buddy_annonce")
      .select("*, profil_public(pseudo, avatar_url, niveau, region, user_id)")
      .eq("visible", true)
      .order("created_at", { ascending: false });
    setBuddies(list || []);
    if (user) {
      const mine = (list || []).find((b) => b.user_id === user.id);
      setMyAnnonce(mine || null);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const handleContact = (buddy) => {
    window.dispatchEvent(new CustomEvent("spearmeet:open-message", {
      detail: { targetUserId: buddy.user_id, pseudo: buddy.profil_public?.pseudo },
    }));
  };

  const displayed = buddies.filter((b) => {
    if (b.user_id === user?.id) return false;
    const region = b.profil_public?.region || "";
    const niveau = b.profil_public?.niveau || "";
    if (filterRegion !== "Toutes" && !region.includes(filterRegion)) return false;
    if (filterNiveau !== "Tous" && niveau !== filterNiveau) return false;
    return true;
  });

  return (
    <div style={{ fontFamily: '"Outfit", system-ui, sans-serif', paddingBottom: 80 }}>
      {/* Header */}
      <div style={{ background: T.nav, padding: "14px 16px", borderBottom: `1px solid ${T.border}`,
        display: "flex", alignItems: "center", gap: 12 }}>
        <button onClick={onBack} style={{ background: "none", border: "none", color: T.sub,
          fontSize: 22, cursor: "pointer", padding: 0, lineHeight: 1 }}>
          <i className="ti ti-arrow-left"/>
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 17, fontWeight: 800, color: T.text }}>Buddy de chasse</div>
          <div style={{ fontSize: 11, color: T.sub }}>Trouve un équipier ou un chasseur local</div>
        </div>
        {user && tab === "annonces" && (
          <button onClick={() => setShowForm(!showForm)} style={{
            background: showForm ? T.surface : T.accent, color: showForm ? T.sub : "#fff",
            border: `1px solid ${showForm ? T.border : T.accent}`,
            borderRadius: 20, padding: "6px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer",
          }}>
            {myAnnonce ? "Mon annonce" : "+ Publier"}
          </button>
        )}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", background: T.card, borderBottom: `1px solid ${T.border}` }}>
        {[["annonces","👥 Annonces"],["spots","📍 Par spot"]].map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} style={{
            flex: 1, padding: "11px 0", background: "none", border: "none", cursor: "pointer",
            fontSize: 13, fontWeight: tab === id ? 700 : 500,
            color: tab === id ? T.accent : T.sub,
            borderBottom: tab === id ? `2px solid ${T.accent}` : "2px solid transparent",
          }}>{label}</button>
        ))}
      </div>

      {/* Onglet Annonces */}
      {tab === "annonces" && (
        <div style={{ padding: "10px 12px" }}>
          {showForm && user && (
            <MonAnnonceForm
              existing={myAnnonce}
              onSaved={() => { setShowForm(false); load(); }}
              onDelete={() => { setMyAnnonce(null); setShowForm(false); load(); }}
            />
          )}
          {/* Filtres */}
          <div style={{ display: "flex", gap: 6, marginBottom: 10, overflowX: "auto", paddingBottom: 2 }}>
            <select value={filterRegion} onChange={(e) => setFilterRegion(e.target.value)} style={{
              background: T.card, border: `1px solid ${T.border}`, borderRadius: 20, color: T.text,
              padding: "6px 10px", fontSize: 12, flexShrink: 0,
            }}>
              <option value="Toutes">Toutes les régions</option>
              {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
            <select value={filterNiveau} onChange={(e) => setFilterNiveau(e.target.value)} style={{
              background: T.card, border: `1px solid ${T.border}`, borderRadius: 20, color: T.text,
              padding: "6px 10px", fontSize: 12, flexShrink: 0,
            }}>
              <option value="Tous">Tous niveaux</option>
              {NIVEAUX.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          {loading ? (
            <div style={{ textAlign: "center", padding: 40, color: T.sub }}>Chargement…</div>
          ) : displayed.length === 0 ? (
            <div style={{ textAlign: "center", padding: 40, color: T.sub }}>
              Aucune annonce ne correspond à tes critères.<br/>
              <span style={{ fontSize: 12 }}>Sois le premier à publier une annonce !</span>
            </div>
          ) : (
            displayed.map((b) => (
              <BuddyCard key={b.user_id} buddy={b} onContact={handleContact}/>
            ))
          )}
        </div>
      )}

      {/* Onglet Spots */}
      {tab === "spots" && <SpotTab user={user}/>}
    </div>
  );
}
