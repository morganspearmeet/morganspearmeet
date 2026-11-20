import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications } from "@/hooks/useNotifications";
import { T, FONT } from "@/theme";
import Reglages from "@/pages/Reglages";
import Notifications from "@/pages/Notifications";

const NIVEAUX = ["Débutant","Intermédiaire","Confirmé","Expert","Spécialiste"];
const REGIONS_FR = [
  "Atlantique Nord","Vendée / Loire-Atlantique","Charentes","Gironde / Landes",
  "Pays Basque","Méditerranée / Languedoc","Provence / Côte d'Azur","Corse",
  "Bretagne Nord","Manche","Autre / International",
];

function Avatar({ url, pseudo, size = 80 }) {
  if (url) return (
    <img src={url} alt={pseudo} style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", border: `2px solid ${T.border}` }}/>
  );
  const initials = (pseudo || "?").slice(0,2).toUpperCase();
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      background: T.accentBg, border: `2px solid ${T.accent}`,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size * 0.35, fontWeight: 800, color: T.accent,
    }}>{initials}</div>
  );
}

function StatBox({ label, value }) {
  return (
    <div style={{ flex: 1, background: T.card, borderRadius: 10, padding: "12px 8px", textAlign: "center", border: `1px solid ${T.border}` }}>
      <div style={{ fontSize: 26, fontWeight: 700, color: T.text, fontFamily: '"Bebas Neue", system-ui, sans-serif' }}>{value ?? 0}</div>
      <div style={{ fontSize: 11, color: T.sub, marginTop: 3 }}>{label}</div>
    </div>
  );
}

// ── Édition profil ───────────────────────────────────────────
function EditModal({ profil, onSave, onClose }) {
  const { user } = useAuth();
  const [pseudo, setPseudo]   = useState(profil.pseudo || "");
  const [bio, setBio]         = useState(profil.bio || "");
  const [niveau, setNiveau]   = useState(profil.niveau || "");
  const [region, setRegion]   = useState(profil.region || "");
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(profil.avatar_url || null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef();

  const handleAvatar = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setAvatarFile(f);
    setAvatarPreview(URL.createObjectURL(f));
  };

  const save = async () => {
    setLoading(true);
    let avatar_url = profil.avatar_url;
    if (avatarFile) {
      const ext = avatarFile.name.split(".").pop();
      const path = `avatars/${user.id}.${ext}`;
      const { error } = await supabase.storage.from("photos").upload(path, avatarFile, { upsert: true });
      if (!error) {
        const { data: { publicUrl } } = supabase.storage.from("photos").getPublicUrl(path);
        avatar_url = publicUrl;
      }
    }
    const { error } = await supabase.from("profil_public").upsert({
      user_id: user.id, pseudo, bio, niveau, region, avatar_url,
    });
    if (!error) onSave({ pseudo, bio, niveau, region, avatar_url });
    setLoading(false);
  };

  const inputStyle = {
    display: "block", width: "100%", padding: "11px 14px", borderRadius: 10,
    border: `1px solid ${T.border}`, background: T.surface,
    color: T.text, fontSize: 14, outline: "none", boxSizing: "border-box", marginBottom: 12,
  };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 500, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "flex-end" }}>
      <div style={{
        background: T.card, borderRadius: "16px 16px 0 0", width: "100%", maxWidth: 520, margin: "0 auto",
        padding: "20px 20px 40px", maxHeight: "90vh", overflowY: "auto",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div style={{ fontSize: 16, fontWeight: 800, color: T.text }}>Modifier mon profil</div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: T.muted, cursor: "pointer", fontSize: 22 }}>
            <i className="ti ti-x"/>
          </button>
        </div>

        {/* Avatar */}
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20 }}>
          <Avatar url={avatarPreview} pseudo={pseudo} size={70}/>
          <div>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleAvatar} style={{ display: "none" }}/>
            <button onClick={() => fileRef.current.click()} style={{
              background: T.accentBg, border: `1px solid ${T.accent}`, color: T.accent,
              borderRadius: 8, padding: "7px 14px", cursor: "pointer", fontSize: 13,
            }}>Changer la photo</button>
          </div>
        </div>

        <label style={{ fontSize: 12, color: T.sub, fontWeight: 600, display: "block", marginBottom: 5 }}>PSEUDO</label>
        <input value={pseudo} onChange={e => setPseudo(e.target.value)} style={inputStyle}/>

        <label style={{ fontSize: 12, color: T.sub, fontWeight: 600, display: "block", marginBottom: 5 }}>BIO</label>
        <textarea value={bio} onChange={e => setBio(e.target.value)} rows={3}
          placeholder="Présente-toi en quelques mots…"
          style={{ ...inputStyle, resize: "none" }}/>

        <label style={{ fontSize: 12, color: T.sub, fontWeight: 600, display: "block", marginBottom: 5 }}>NIVEAU</label>
        <select value={niveau} onChange={e => setNiveau(e.target.value)} style={inputStyle}>
          <option value="">Sélectionner…</option>
          {NIVEAUX.map(n => <option key={n} value={n}>{n}</option>)}
        </select>

        <label style={{ fontSize: 12, color: T.sub, fontWeight: 600, display: "block", marginBottom: 5 }}>RÉGION</label>
        <select value={region} onChange={e => setRegion(e.target.value)} style={inputStyle}>
          <option value="">Sélectionner…</option>
          {REGIONS_FR.map(r => <option key={r} value={r}>{r}</option>)}
        </select>

        <button onClick={save} disabled={loading} style={{
          display: "block", width: "100%", padding: "13px 0",
          background: loading ? T.muted : T.accent, color: "white", border: "none",
          borderRadius: 10, fontSize: 15, fontWeight: 700, cursor: loading ? "default" : "pointer",
        }}>
          {loading ? "Enregistrement…" : "Sauvegarder"}
        </button>
      </div>
    </div>
  );
}

export default function ProfilChasseur({ targetUserId }) {
  const { user, signOut } = useAuth();
  const uid = targetUserId || user?.id;
  const isOwn = !targetUserId || targetUserId === user?.id;

  const { unread } = useNotifications();
  const [profil, setProfil]     = useState(null);
  const [prises, setPrises]     = useState([]);
  const [loading, setLoading]   = useState(true);
  const [editing, setEditing]   = useState(false);
  const [showReglages, setShowReglages] = useState(false);
  const [showNotifs, setShowNotifs]     = useState(false);

  const load = async () => {
    setLoading(true);
    const { data: p } = await supabase
      .from("profil_public").select("*").eq("user_id", uid).single();
    setProfil(p || {});
    const q = supabase.from("temoignage")
      .select("id, photo_url, prises, created_at, public, depth_m")
      .eq("user_id", uid)
      .order("created_at", { ascending: false });
    if (!isOwn) q.eq("public", true);
    const { data: t } = await q;
    setPrises(t || []);
    setLoading(false);
  };

  useEffect(() => { if (uid) load(); }, [uid]);

  const handleSave = (updates) => {
    setProfil(p => ({ ...p, ...updates }));
    setEditing(false);
  };

  // ── Early returns APRÈS tous les hooks ──────────────────────
  if (loading) return (
    <div style={{ display: "flex", justifyContent: "center", padding: 40 }}>
      <div style={{ width: 26, height: 26, borderRadius: "50%", border: `2px solid ${T.accentBg}`, borderTop: `2px solid ${T.accent}`, animation: "spin 1s linear infinite" }}/>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  if (showNotifs)   return <Notifications onBack={() => setShowNotifs(false)}/>;
  if (showReglages) return <Reglages      onBack={() => setShowReglages(false)}/>;

  const stats = {
    sorties: prises.length,
    poissons: prises.reduce((a, p) => a + (p.prises?.length || 0), 0),
    profMax: prises.reduce((a, p) => Math.max(a, p.depth_m || 0), 0) || "—",
  };

  return (
    <div style={{ fontFamily: '"Outfit", system-ui, sans-serif', paddingBottom: 120 }}>
      {/* Header fixe */}
      <div style={{
        position: "sticky", top: 0, zIndex: 50,
        background: T.nav, borderBottom: `1px solid ${T.border}`,
        padding: "12px 16px",
        display: "flex", alignItems: "center",
      }}>
        <span style={{ fontSize: 16, fontWeight: 800, color: T.text, flex: 1 }}>
          <span style={{ color: T.accent }}>Spear</span>Meet — Profil
        </span>
        {isOwn && (
          <>
            {/* Cloche notifications */}
            <button onClick={() => setShowNotifs(true)} style={{
              background: "none", border: "none", cursor: "pointer", padding: 6, color: T.muted,
              position: "relative",
            }}>
              <i className="ti ti-bell" style={{ fontSize: 22 }}/>
              {unread > 0 && (
                <span style={{
                  position: "absolute", top: 2, right: 2,
                  background: T.accent, color: "white",
                  borderRadius: "50%", width: 16, height: 16,
                  fontSize: 9, fontWeight: 800,
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </button>
            {/* Réglages */}
            <button onClick={() => setShowReglages(true)} style={{
              background: "none", border: "none", cursor: "pointer", padding: 6, color: T.muted,
            }}>
              <i className="ti ti-settings" style={{ fontSize: 22 }}/>
            </button>
          </>
        )}
      </div>
      {/* Bannière */}
      <div style={{ height: 100, background: `linear-gradient(135deg, ${T.nav}, ${T.surface})`, position: "relative" }}>
        {isOwn && (
          <button onClick={() => setEditing(true)} style={{
            position: "absolute", top: 12, right: 12,
            background: "rgba(0,0,0,0.4)", border: `1px solid ${T.border}`,
            color: T.text, borderRadius: 8, padding: "6px 12px", cursor: "pointer", fontSize: 13,
          }}>
            <i className="ti ti-pencil"/> Modifier
          </button>
        )}
      </div>

      {/* Infos profil */}
      <div style={{ padding: "0 16px 16px", marginTop: -20 }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 14, marginBottom: 14 }}>
          <Avatar url={profil?.avatar_url} pseudo={profil?.pseudo} size={72}/>
          <div style={{ paddingBottom: 4 }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: T.text, fontFamily: '"Bebas Neue", system-ui, sans-serif' }}>{profil?.pseudo || "Chasseur"}</div>
            {profil?.niveau && (
              <div style={{ fontSize: 12, color: T.accent, fontWeight: 600, marginTop: 2 }}>{profil.niveau}</div>
            )}
            {profil?.region && (
              <div style={{ fontSize: 12, color: T.sub, marginTop: 2 }}>
                <i className="ti ti-map-pin" style={{ fontSize: 11 }}/> {profil.region}
              </div>
            )}
          </div>
        </div>

        {profil?.bio && (
          <p style={{ fontSize: 14, color: T.sub, lineHeight: 1.6, marginBottom: 16 }}>{profil.bio}</p>
        )}

        {/* Stats */}
        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          <StatBox label="Sorties" value={stats.sorties}/>
          <StatBox label="Poissons" value={stats.poissons}/>
          <StatBox label="Prof. max" value={stats.profMax !== "—" ? `${stats.profMax}m` : "—"}/>
        </div>

        {/* Dernières prises */}
        <div style={{ fontSize: 13, fontWeight: 700, color: T.sub, letterSpacing: 0.5, textTransform: "uppercase", marginBottom: 12 }}>
          {isOwn ? "Mes dernières prises" : "Prises publiques"}
        </div>

        {prises.length === 0 ? (
          <div style={{ textAlign: "center", padding: "32px 16px", color: T.sub, fontSize: 14 }}>
            {isOwn ? "Aucune prise enregistrée — commence à remplir ton carnet !" : "Ce chasseur n'a pas encore de prises publiques"}
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {prises.slice(0, 12).map(p => (
              <div key={p.id} style={{ background: T.card, borderRadius: 10, overflow: "hidden", border: `1px solid ${T.border}` }}>
                {p.photo_url
                  ? <img src={p.photo_url} style={{ width: "100%", height: 100, objectFit: "cover", display: "block" }}/>
                  : <div style={{ height: 100, background: T.surface, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28 }}>🐟</div>
                }
                <div style={{ padding: "6px 8px" }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: T.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {(p.prises || []).map(e => e.nom).join(", ") || "Prise"}
                  </div>
                  <div style={{ fontSize: 10, color: T.muted, marginTop: 2 }}>
                    {new Date(p.created_at).toLocaleDateString("fr-FR", { day:"numeric", month:"short" })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Déconnexion */}
        {isOwn && (
          <div style={{ marginTop: 32 }}>
            <button onClick={signOut} style={{
              display: "block", width: "100%", padding: "12px 0",
              background: "none", border: `1px solid ${T.border}`,
              color: T.danger, borderRadius: 10, fontSize: 14, cursor: "pointer", fontWeight: 600,
            }}>
              <i className="ti ti-logout"/> Se déconnecter
            </button>
          </div>
        )}
      </div>

      {editing && (
        <EditModal
          profil={profil}
          onSave={handleSave}
          onClose={() => setEditing(false)}
        />
      )}
    </div>
  );
}
