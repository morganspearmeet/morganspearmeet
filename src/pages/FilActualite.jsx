import { useState, useEffect, useRef, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { useNavigation } from "@/hooks/useNavigation";
import { useFavoris } from "@/hooks/useFavoris";
import { T, FONT } from "@/theme";

/* ─── helpers ─────────────────────────────────────────────────────── */
function timeAgo(iso) {
  const s = Math.floor((Date.now() - new Date(iso)) / 1000);
  if (s < 60)  return "à l'instant";
  if (s < 3600) return `${Math.floor(s/60)} min`;
  if (s < 86400) return `${Math.floor(s/3600)} h`;
  return `${Math.floor(s/86400)} j`;
}

function Avatar({ profil, size = 36 }) {
  if (profil?.avatar_url) return (
    <img src={profil.avatar_url} alt=""
      style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }}/>
  );
  const initials = (profil?.pseudo || "?").slice(0,2).toUpperCase();
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%", background: T.accentBg,
      display: "flex", alignItems: "center", justifyContent: "center",
      color: T.accent, fontSize: size * 0.38, fontWeight: 800, flexShrink: 0,
    }}>{initials}</div>
  );
}

/* ─── Motifs de signalement ───────────────────────────────────────── */
const SIGNAL_REASONS = [
  { id: "illegal",    label: "Contenu illégal",              icon: "ti-shield-off"      },
  { id: "harassment", label: "Harcèlement / intimidation",   icon: "ti-mood-angry"      },
  { id: "spam",       label: "Spam ou publicité",            icon: "ti-mail-off"        },
  { id: "fake",       label: "Contenu trompeur ou faux",     icon: "ti-eye-off"         },
  { id: "privacy",    label: "Atteinte à la vie privée",     icon: "ti-user-off"        },
  { id: "other",      label: "Autre",                        icon: "ti-dots"            },
];

/* ─── Modal signalement ───────────────────────────────────────────── */
function SignalModal({ post, currentUserId, onClose }) {
  const [reason, setReason]   = useState("");
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone]       = useState(false);
  const [err, setErr]         = useState(null);

  const submit = async () => {
    if (!reason) return;
    setSending(true); setErr(null);
    const { error } = await supabase.from("signalement").insert({
      reporter_id: currentUserId,
      post_id: post.id,
      reason,
      details: details.trim() || null,
    });
    if (error) {
      setErr(error.code === "23505" ? "Tu as déjà signalé ce contenu." : "Erreur — réessaie.");
    } else {
      setDone(true);
    }
    setSending(false);
  };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 900, background: "rgba(0,0,0,0.65)",
      display: "flex", alignItems: "flex-end" }} onClick={onClose}>
      <div style={{ background: T.card, borderRadius: "16px 16px 0 0", width: "100%",
        maxWidth: 520, margin: "0 auto", padding: "20px 20px 36px", maxHeight: "80vh", overflowY: "auto" }}
        onClick={e => e.stopPropagation()}>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <div style={{ fontSize: 15, fontWeight: 800, color: T.text }}>
            <i className="ti ti-flag" style={{ marginRight: 8, color: "#e74c3c" }}/>
            Signaler ce contenu
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: T.muted, cursor: "pointer", fontSize: 20 }}>
            <i className="ti ti-x"/>
          </button>
        </div>

        {done ? (
          <div style={{ textAlign: "center", padding: "24px 0" }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>✅</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: T.text, marginBottom: 6 }}>Signalement envoyé</div>
            <div style={{ fontSize: 13, color: T.sub, lineHeight: 1.6 }}>
              Merci. Notre équipe va examiner ce contenu dans les plus brefs délais conformément à nos CGU.
            </div>
            <button onClick={onClose} style={{
              marginTop: 20, padding: "10px 28px", borderRadius: 10,
              background: T.accent, color: "white", border: "none", fontSize: 14, fontWeight: 700, cursor: "pointer",
            }}>Fermer</button>
          </div>
        ) : (
          <>
            <div style={{ fontSize: 13, color: T.sub, marginBottom: 14 }}>Quel est le problème avec ce contenu ?</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
              {SIGNAL_REASONS.map(r => (
                <button key={r.id} onClick={() => setReason(r.id)} style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "11px 14px", borderRadius: 10,
                  border: `1.5px solid ${reason === r.id ? "#e74c3c" : T.border}`,
                  background: reason === r.id ? "#e74c3c12" : T.surface,
                  color: reason === r.id ? "#e74c3c" : T.text,
                  fontSize: 13, fontWeight: reason === r.id ? 700 : 400,
                  cursor: "pointer", textAlign: "left",
                }}>
                  <i className={`ti ${r.icon}`} style={{ fontSize: 16, flexShrink: 0 }}/>
                  {r.label}
                </button>
              ))}
            </div>
            {reason && (
              <textarea
                value={details}
                onChange={e => setDetails(e.target.value)}
                placeholder="Précisions (optionnel)…"
                rows={3}
                style={{
                  display: "block", width: "100%", padding: "10px 12px", borderRadius: 10,
                  border: `1px solid ${T.border}`, background: T.surface,
                  color: T.text, fontSize: 13, outline: "none",
                  resize: "none", boxSizing: "border-box", marginBottom: 12,
                }}
              />
            )}
            {err && <div style={{ fontSize: 12, color: "#e74c3c", marginBottom: 10 }}>{err}</div>}
            <button onClick={submit} disabled={!reason || sending} style={{
              display: "block", width: "100%", padding: "12px 0",
              background: reason ? "#e74c3c" : T.muted,
              color: "white", border: "none", borderRadius: 10,
              fontSize: 14, fontWeight: 700, cursor: reason ? "pointer" : "default",
            }}>
              {sending ? "Envoi…" : "Envoyer le signalement"}
            </button>
            <div style={{ fontSize: 11, color: T.muted, textAlign: "center", marginTop: 10, lineHeight: 1.5 }}>
              Conformément à nos CGU et au Règlement (UE) 2022/2065 (DSA),<br/>
              tout signalement abusif peut entraîner une suspension de compte.
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ─── PostCard ────────────────────────────────────────────────────── */
function PostCard({ post, onLike, currentUserId, onOpenProfile, isFavori, onToggleFavori }) {
  const liked = post.likes?.includes(currentUserId);
  const [showMenu, setShowMenu]     = useState(false);
  const [showSignal, setShowSignal] = useState(false);
  const isOwn = post.user_id === currentUserId || post.profil?.user_id === currentUserId;

  return (
    <div style={{ background: T.card, borderRadius: 14, marginBottom: 10, overflow: "hidden",
      border: `1px solid ${T.border}` }}>
      {/* header */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px 8px" }}>
        <button onClick={() => onOpenProfile(post.profil?.user_id)} style={{ background: "none", border: "none", padding: 0, cursor: "pointer" }}>
          <Avatar profil={post.profil} size={38}/>
        </button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: T.text }}>{post.profil?.pseudo || "Chasseur"}</div>
          <div style={{ fontSize: 11, color: T.sub }}>{timeAgo(post.created_at)}</div>
        </div>
        {post.is_pinned && (
          <span style={{ fontSize: 10, background: T.accentBg, color: T.accent, borderRadius: 6, padding: "2px 7px", fontWeight: 700 }}>ÉPINGLÉ</span>
        )}
        {/* Menu ⋯ */}
        <div style={{ position: "relative" }}>
          <button onClick={() => setShowMenu(v => !v)} style={{
            background: "none", border: "none", color: T.muted, cursor: "pointer",
            fontSize: 18, padding: "2px 4px", lineHeight: 1,
          }}>
            <i className="ti ti-dots-vertical"/>
          </button>
          {showMenu && (
            <div style={{
              position: "absolute", top: "100%", right: 0, zIndex: 200,
              background: T.card, border: `1px solid ${T.border}`, borderRadius: 10,
              boxShadow: "0 4px 20px rgba(0,0,0,0.3)", minWidth: 170, overflow: "hidden",
            }} onClick={() => setShowMenu(false)}>
              {!isOwn && (
                <button onClick={() => setShowSignal(true)} style={{
                  display: "flex", alignItems: "center", gap: 10,
                  width: "100%", padding: "11px 14px", background: "none", border: "none",
                  color: "#e74c3c", fontSize: 13, cursor: "pointer", textAlign: "left",
                }}>
                  <i className="ti ti-flag" style={{ fontSize: 15 }}/>
                  Signaler ce contenu
                </button>
              )}
              <button onClick={() => navigator.clipboard?.writeText(window.location.href)} style={{
                display: "flex", alignItems: "center", gap: 10,
                width: "100%", padding: "11px 14px", background: "none", border: "none",
                color: T.text, fontSize: 13, cursor: "pointer", textAlign: "left",
              }}>
                <i className="ti ti-share" style={{ fontSize: 15 }}/>
                Partager
              </button>
            </div>
          )}
        </div>
      </div>

      {/* média */}
      {post.video_url && (
        <video src={post.video_url} controls style={{ width: "100%", maxHeight: 340, display: "block", background: "#000" }}/>
      )}
      {!post.video_url && post.photo_url && (
        <img src={post.photo_url} alt="" style={{ width: "100%", maxHeight: 300, objectFit: "cover" }}/>
      )}

      {/* text */}
      <div style={{ padding: "8px 14px" }}>
        {post.comment && <div style={{ fontSize: 14, color: T.text, lineHeight: 1.5, marginBottom: 6 }}>{post.comment}</div>}
        {post.prises?.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 6 }}>
            {post.prises.map((p, i) => (
              <span key={i} style={{ fontSize: 11, background: T.surface, color: T.sub,
                borderRadius: 20, padding: "2px 9px" }}>
                {p.nom || p.species || "Prise"}{(p.poids || p.weight_kg) ? ` · ${p.poids || p.weight_kg} kg` : ""}{(p.taille || p.length_cm) ? ` · ${p.taille || p.length_cm} cm` : ""}
              </span>
            ))}
          </div>
        )}
        {post.depth_m && (
          <div style={{ fontSize: 11, color: T.sub }}>
            <i className="ti ti-arrow-down"/> {post.depth_m} m
            {post.duration_min ? ` · ${post.duration_min} min` : ""}
          </div>
        )}
      </div>

      {/* actions */}
      <div style={{ display: "flex", borderTop: `1px solid ${T.border}`, padding: "6px 8px" }}>
        <button onClick={() => onLike(post.id)} style={{
          display: "flex", alignItems: "center", gap: 5,
          background: "none", border: "none", cursor: "pointer",
          color: liked ? "#e74c3c" : T.sub, fontSize: 13, padding: "4px 10px", borderRadius: 8,
        }}>
          <i className={`ti ${liked ? "ti-heart-filled" : "ti-heart"}`}/>
          {post.likes?.length > 0 && <span>{post.likes.length}</span>}
        </button>
        {(post.spot_nom || (post.lat && post.lon)) && (
          <button
            onClick={() => onToggleFavori?.({ spot_nom: post.spot_nom, lat: post.lat, lng: post.lon })}
            title={isFavori?.({ spot_nom: post.spot_nom, lat: post.lat, lng: post.lon }) ? "Retirer des spots favoris" : "Ajouter aux spots favoris"}
            style={{
              display: "flex", alignItems: "center", gap: 5,
              background: "none", border: "none", cursor: "pointer",
              color: isFavori?.({ spot_nom: post.spot_nom, lat: post.lat, lng: post.lon }) ? T.accent : T.sub,
              fontSize: 13, padding: "4px 10px", borderRadius: 8,
            }}
          >
            <i className={`ti ${isFavori?.({ spot_nom: post.spot_nom, lat: post.lat, lng: post.lon }) ? "ti-bookmark-filled" : "ti-bookmark"}`}/>
            {post.spot_nom && <span style={{ fontSize: 12, maxWidth: 100, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{post.spot_nom}</span>}
          </button>
        )}
      </div>

      {/* Modal signalement */}
      {showSignal && (
        <SignalModal post={post} currentUserId={currentUserId} onClose={() => setShowSignal(false)}/>
      )}
    </div>
  );
}

/* ─── Classement ──────────────────────────────────────────────────── */
function Classement() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("temoignage")
        .select("user_id, prises, profil_public(pseudo, avatar_url, region, niveau)")
        .or('visibility.eq.public,"public".eq.true')
        .order("created_at", { ascending: false })
        .limit(200);

      if (!data) { setLoading(false); return; }

      // score = nb poissons × 10 + max poids × 5 + nb sorties × 2
      const byUser = {};
      for (const t of data) {
        const uid = t.user_id;
        if (!byUser[uid]) byUser[uid] = { profil: t.profil_public, sorties: 0, poissons: 0, maxPoids: 0 };
        byUser[uid].sorties += 1;
        const prises = Array.isArray(t.prises) ? t.prises : [];
        byUser[uid].poissons += prises.length;
        for (const p of prises) {
          if ((p.poids || p.weight_kg || 0) > byUser[uid].maxPoids) byUser[uid].maxPoids = p.poids || p.weight_kg || 0;
        }
      }
      const sorted = Object.entries(byUser)
        .map(([uid, d]) => ({
          uid, ...d,
          score: d.poissons * 10 + d.maxPoids * 5 + d.sorties * 2,
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);

      setRows(sorted);
      setLoading(false);
    })();
  }, []);

  const medals = ["🥇","🥈","🥉"];

  return (
    <div style={{ background: T.card, borderRadius: 14, border: `1px solid ${T.border}`, overflow: "hidden" }}>
      <div style={{ padding: "12px 14px 8px", borderBottom: `1px solid ${T.border}`,
        display: "flex", alignItems: "center", gap: 8 }}>
        <i className="ti ti-trophy" style={{ color: "#F0A500", fontSize: 18 }}/>
        <span style={{ fontWeight: 800, fontSize: 15, color: T.text }}>Classement du mois</span>
      </div>
      {loading ? (
        <div style={{ padding: 16, color: T.sub, fontSize: 13 }}>Calcul en cours…</div>
      ) : rows.length === 0 ? (
        <div style={{ padding: 16, color: T.sub, fontSize: 13 }}>Pas encore de données ce mois-ci.</div>
      ) : (
        rows.map((r, i) => (
          <div key={r.uid} style={{
            display: "flex", alignItems: "center", gap: 10, padding: "9px 14px",
            borderBottom: i < rows.length - 1 ? `1px solid ${T.border}` : "none",
          }}>
            <div style={{ width: 22, textAlign: "center", fontSize: i < 3 ? 16 : 12,
              color: i < 3 ? T.text : T.muted, fontWeight: 700 }}>
              {i < 3 ? medals[i] : `${i+1}`}
            </div>
            <Avatar profil={r.profil} size={32}/>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: T.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {r.profil?.pseudo || "Chasseur"}
              </div>
              <div style={{ fontSize: 11, color: T.sub }}>{r.sorties} sorties · {r.poissons} prises</div>
            </div>
            <div style={{ fontSize: 13, fontWeight: 800, color: T.accent }}>{Math.round(r.score)} pts</div>
          </div>
        ))
      )}
    </div>
  );
}

/* ─── Page principale ─────────────────────────────────────────────── */
export default function FilActualite({ onBack }) {
  const { user } = useAuth();
  const { navigate } = useNavigation();
  const { isFavori, toggleFavori } = useFavoris();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("fil"); // fil | classement
  const channelRef = useRef(null);

  const loadPosts = useCallback(async () => {
    const { data } = await supabase
      .from("temoignage")
      .select("*, profil_public(pseudo, avatar_url, region, niveau, user_id)")
      .or('visibility.eq.public,"public".eq.true')
      .neq("masked", true)
      .order("created_at", { ascending: false })
      .limit(50);
    setPosts(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadPosts();
    // realtime subscribe
    channelRef.current = supabase
      .channel("fil_actualite")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "temoignage" },
        (payload) => {
          const r = payload.new;
          if (r?.visibility === "public" || r?.public) loadPosts();
        })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "temoignage" },
        (payload) => {
          const r = payload.new;
          if (r?.visibility === "public" || r?.public) {
            // Mettre à jour la prise dans la liste si elle existe, sinon recharger
            setPosts(prev => {
              const exists = prev.find(p => p.id === r.id);
              if (exists) return prev.map(p => p.id === r.id ? { ...p, ...r } : p);
              return prev;
            });
            loadPosts(); // recharge pour avoir le profil à jour
          } else {
            // Prise passée en privé/amis → retirer du fil
            setPosts(prev => prev.filter(p => p.id !== r.id));
          }
        })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "temoignage" },
        (payload) => {
          if (payload.old?.id) setPosts(prev => prev.filter(p => p.id !== payload.old.id));
        })
      .subscribe();
    return () => { channelRef.current?.unsubscribe(); };
  }, [loadPosts]);

  const handleLike = async (postId) => {
    if (!user) return;
    const post = posts.find((p) => p.id === postId);
    if (!post) return;
    const likes = Array.isArray(post.likes) ? post.likes : [];
    const already = likes.includes(user.id);
    const newLikes = already ? likes.filter((l) => l !== user.id) : [...likes, user.id];
    await supabase.from("temoignage").update({ likes: newLikes }).eq("id", postId);
    setPosts((prev) => prev.map((p) => p.id === postId ? { ...p, likes: newLikes } : p));
  };

  return (
    <div style={{ fontFamily: '"Outfit", system-ui, sans-serif', paddingBottom: 80 }}>
      {/* header */}
      <div style={{ background: T.nav, padding: "14px 16px", borderBottom: `1px solid ${T.border}`,
        display: "flex", alignItems: "center", gap: 12 }}>
        <button onClick={onBack} style={{ background: "none", border: "none", color: T.sub,
          fontSize: 22, cursor: "pointer", padding: 0, lineHeight: 1 }}>
          <i className="ti ti-arrow-left"/>
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 17, fontWeight: 800, color: T.text }}>Fil d'actualité</div>
          <div style={{ fontSize: 11, color: T.sub }}>Sorties récentes de la communauté</div>
        </div>
      </div>

      {/* tabs */}
      <div style={{ display: "flex", background: T.card, borderBottom: `1px solid ${T.border}` }}>
        {[["fil","Fil"],["classement","Classement"]].map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} style={{
            flex: 1, padding: "11px 0", background: "none", border: "none", cursor: "pointer",
            fontSize: 13, fontWeight: tab === id ? 700 : 500,
            color: tab === id ? T.accent : T.sub,
            borderBottom: tab === id ? `2px solid ${T.accent}` : "2px solid transparent",
          }}>{label}</button>
        ))}
      </div>

      <div style={{ padding: "10px 12px" }}>
        {tab === "fil" && (
          loading ? (
            <div style={{ padding: 40, textAlign: "center", color: T.sub }}>
              <i className="ti ti-loader" style={{ fontSize: 28 }}/><br/>Chargement…
            </div>
          ) : posts.length === 0 ? (
            <div style={{
              display: "flex", flexDirection: "column", alignItems: "center",
              padding: "60px 32px", gap: 14, textAlign: "center",
            }}>
              <div style={{ fontSize: 52 }}>🤿</div>
              <div style={{ fontSize: 17, fontWeight: 800, color: T.text,
                fontFamily: '"Bebas Neue", system-ui, sans-serif', letterSpacing: 1 }}>
                Fil vide pour l'instant
              </div>
              <div style={{ fontSize: 13, color: T.sub, lineHeight: 1.6, maxWidth: 260 }}>
                Aucune sortie publiée par la communauté. Sois le premier à partager ta chasse !
              </div>
            </div>
          ) : (
            posts.map((p) => (
              <PostCard key={p.id} post={p} currentUserId={user?.id}
                onLike={handleLike}
                isFavori={isFavori}
                onToggleFavori={toggleFavori}
                onOpenProfile={(userId) => {
                  if (!userId) return;
                  navigate("profil_autre", { userId, pseudo: p.profil?.pseudo });
                }}/>
            ))
          )
        )}
        {tab === "classement" && <Classement/>}
      </div>
    </div>
  );
}
