import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { T } from "@/theme";

const ADMIN_ID = import.meta.env.VITE_ADMIN_ID;

const REASON_LABELS = {
  illegal:    "Contenu illégal",
  harassment: "Harcèlement / intimidation",
  spam:       "Spam ou publicité",
  fake:       "Contenu trompeur ou faux",
  privacy:    "Atteinte à la vie privée",
  other:      "Autre",
};

/* ── Groupe de signalements pour un post ──────────────────────────── */
function PostSignalGroup({ postId, signals, postData, onDeletePost, onRejectAll, onUnmask }) {
  const [expanded, setExpanded] = useState(false);
  const post = postData;
  const masked = post?.masked;

  return (
    <div style={{
      background: T.card, borderRadius: 14, border: `1.5px solid ${masked ? "#e74c3c50" : T.border}`,
      marginBottom: 12, overflow: "hidden",
    }}>
      {/* Header post */}
      <div style={{ padding: "12px 14px", borderBottom: `1px solid ${T.border}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
          <div style={{
            background: signals.length >= 5 ? "#e74c3c" : signals.length >= 3 ? "#F59E0B" : T.accentBg,
            color: signals.length >= 5 ? "white" : signals.length >= 3 ? "white" : T.accent,
            borderRadius: 20, padding: "2px 10px", fontSize: 12, fontWeight: 800,
          }}>
            {signals.length} signalement{signals.length > 1 ? "s" : ""}
          </div>
          {masked && (
            <div style={{ background: "#e74c3c20", color: "#e74c3c", borderRadius: 20, padding: "2px 10px", fontSize: 12, fontWeight: 700 }}>
              🔴 Masqué
            </div>
          )}
          <div style={{ flex: 1, fontSize: 12, color: T.muted }}>
            par <strong style={{ color: T.text }}>{post?.profil_public?.pseudo || "Inconnu"}</strong>
            {post?.spot_nom ? ` · ${post.spot_nom}` : ""}
          </div>
        </div>

        {post?.comment && (
          <div style={{ fontSize: 13, color: T.sub, fontStyle: "italic", marginBottom: 8 }}>
            « {post.comment.slice(0, 120)}{post.comment.length > 120 ? "…" : ""} »
          </div>
        )}

        {post?.photo_url && (
          <img src={post.photo_url} alt="" style={{ width: "100%", maxHeight: 160, objectFit: "cover", borderRadius: 8, marginBottom: 8 }}/>
        )}
        {post?.video_url && (
          <video src={post.video_url} controls style={{ width: "100%", maxHeight: 160, borderRadius: 8, marginBottom: 8, background: "#000" }}/>
        )}

        {/* Résumé des motifs */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
          {[...new Set(signals.map(s => s.reason))].map(r => (
            <span key={r} style={{ fontSize: 11, background: T.surface, color: T.sub, borderRadius: 20, padding: "2px 8px" }}>
              {REASON_LABELS[r] || r}
            </span>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: "flex", gap: 8, padding: "10px 14px", background: T.surface }}>
        <button onClick={() => onDeletePost(postId)} style={{
          flex: 1, padding: "9px 0", borderRadius: 9, border: "none",
          background: "#e74c3c", color: "white", fontSize: 13, fontWeight: 700, cursor: "pointer",
        }}>
          🗑 Supprimer le post
        </button>
        {masked ? (
          <button onClick={() => onUnmask(postId)} style={{
            flex: 1, padding: "9px 0", borderRadius: 9, border: `1px solid ${T.border}`,
            background: T.card, color: T.text, fontSize: 13, cursor: "pointer",
          }}>
            👁 Rétablir
          </button>
        ) : (
          <button onClick={() => onRejectAll(postId)} style={{
            flex: 1, padding: "9px 0", borderRadius: 9, border: `1px solid ${T.border}`,
            background: T.card, color: T.sub, fontSize: 13, cursor: "pointer",
          }}>
            ✓ Rejeter les signalements
          </button>
        )}
        <button onClick={() => setExpanded(v => !v)} style={{
          padding: "9px 12px", borderRadius: 9, border: `1px solid ${T.border}`,
          background: T.card, color: T.muted, fontSize: 13, cursor: "pointer",
        }}>
          {expanded ? "▲" : "▼"}
        </button>
      </div>

      {/* Détail signalements */}
      {expanded && (
        <div style={{ padding: "10px 14px", borderTop: `1px solid ${T.border}` }}>
          {signals.map((s, i) => (
            <div key={s.id} style={{
              paddingBottom: i < signals.length - 1 ? 10 : 0,
              marginBottom: i < signals.length - 1 ? 10 : 0,
              borderBottom: i < signals.length - 1 ? `1px solid ${T.border}` : "none",
            }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: T.text }}>{REASON_LABELS[s.reason] || s.reason}</span>
                <span style={{ fontSize: 11, color: T.muted }}>
                  {new Date(s.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
              {s.details && <div style={{ fontSize: 12, color: T.sub, marginTop: 3 }}>{s.details}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Page principale AdminPanel ───────────────────────────────────── */
export default function AdminPanel() {
  const { user } = useAuth();
  const [signals, setSignals]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [tab, setTab]           = useState("pending"); // pending | masked | done
  const [stats, setStats]       = useState({ pending: 0, masked: 0, resolved: 0 });

  const isAdmin = ADMIN_ID && user?.id === ADMIN_ID;

  const load = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);

    const statusFilter = tab === "pending" ? "pending" : tab === "done" ? "rejected" : null;

    let query = supabase
      .from("signalement")
      .select(`
        id, reason, details, created_at, status, post_id,
        temoignage:post_id(id, comment, photo_url, video_url, prises, user_id, masked, spot_nom,
          profil_public(pseudo))
      `)
      .order("created_at", { ascending: false });

    if (tab === "masked") {
      // Affiche les posts masqués (tous signalements)
      query = query.eq("temoignage.masked", true);
    } else {
      query = query.eq("status", statusFilter);
    }

    const { data } = await query;

    // Stats
    const [pendRes, maskRes, rejRes] = await Promise.all([
      supabase.from("signalement").select("id", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("temoignage").select("id", { count: "exact", head: true }).eq("masked", true),
      supabase.from("signalement").select("id", { count: "exact", head: true }).eq("status", "rejected"),
    ]);
    setStats({
      pending:  pendRes.count || 0,
      masked:   maskRes.count || 0,
      resolved: rejRes.count  || 0,
    });

    setSignals(data || []);
    setLoading(false);
  }, [tab]);

  useEffect(() => { load(); }, [load]);

  // Accès refusé
  if (!isAdmin) {
    return (
      <div style={{ padding: 40, textAlign: "center", color: T.sub, fontFamily: '"Outfit",system-ui,sans-serif' }}>
        <div style={{ fontSize: 36 }}>🔒</div>
        <div style={{ fontSize: 15, fontWeight: 700, color: T.text, marginTop: 12 }}>Accès refusé</div>
      </div>
    );
  }

  // Grouper par post_id
  const grouped = {};
  for (const s of signals) {
    if (!s.temoignage) continue;
    if (!grouped[s.post_id]) grouped[s.post_id] = { signals: [], post: s.temoignage };
    grouped[s.post_id].signals.push(s);
  }

  const handleDeletePost = async (postId) => {
    if (!window.confirm("Supprimer définitivement ce post et tous ses signalements ?")) return;
    await supabase.from("temoignage").delete().eq("id", postId);
    load();
  };

  const handleRejectAll = async (postId) => {
    await supabase.from("signalement").update({ status: "rejected" }).eq("post_id", postId);
    // Si masqué, démasquer aussi
    await supabase.from("temoignage").update({ masked: false }).eq("id", postId);
    load();
  };

  const handleUnmask = async (postId) => {
    await supabase.from("temoignage").update({ masked: false }).eq("id", postId);
    load();
  };

  const groups = Object.entries(grouped);

  return (
    <div style={{ fontFamily: '"Outfit", system-ui, sans-serif', paddingBottom: 80 }}>
      {/* Header */}
      <div style={{
        background: T.nav, padding: "14px 16px", borderBottom: `1px solid ${T.border}`,
        position: "sticky", top: 0, zIndex: 50,
      }}>
        <div style={{ fontSize: 17, fontWeight: 800, color: T.text }}>
          🛡 Modération
        </div>
        <div style={{ fontSize: 11, color: T.sub }}>Panel administrateur</div>
      </div>

      {/* Stats */}
      <div style={{ display: "flex", gap: 8, padding: "12px 12px 0" }}>
        {[
          { label: "En attente", val: stats.pending, color: "#e74c3c" },
          { label: "Masqués",    val: stats.masked,  color: "#F59E0B" },
          { label: "Traités",    val: stats.resolved, color: "#22C55E" },
        ].map(s => (
          <div key={s.label} style={{
            flex: 1, background: T.card, borderRadius: 10, padding: "10px 0",
            textAlign: "center", border: `1px solid ${T.border}`,
          }}>
            <div style={{ fontSize: 20, fontWeight: 800, color: s.color }}>{s.val}</div>
            <div style={{ fontSize: 10, color: T.muted }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", background: T.card, borderBottom: `1px solid ${T.border}`, margin: "12px 0 0" }}>
        {[["pending","En attente"],["masked","Masqués"],["done","Traités"]].map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} style={{
            flex: 1, padding: "11px 0", background: "none", border: "none", cursor: "pointer",
            fontSize: 12, fontWeight: tab === id ? 700 : 500,
            color: tab === id ? T.accent : T.sub,
            borderBottom: tab === id ? `2px solid ${T.accent}` : "2px solid transparent",
          }}>{label}</button>
        ))}
      </div>

      {/* Liste */}
      <div style={{ padding: "12px 12px" }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: T.sub }}>
            <i className="ti ti-loader" style={{ fontSize: 28 }}/><br/>Chargement…
          </div>
        ) : groups.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center", color: T.sub }}>
            <div style={{ fontSize: 36, marginBottom: 10 }}>✅</div>
            <div style={{ fontSize: 14 }}>Aucun signalement dans cette catégorie.</div>
          </div>
        ) : (
          groups.map(([postId, { signals: sigs, post }]) => (
            <PostSignalGroup
              key={postId}
              postId={postId}
              signals={sigs}
              postData={post}
              onDeletePost={handleDeletePost}
              onRejectAll={handleRejectAll}
              onUnmask={handleUnmask}
            />
          ))
        )}
      </div>
    </div>
  );
}
