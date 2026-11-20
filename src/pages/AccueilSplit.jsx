/**
 * AccueilSplit — écran d'accueil
 * Split hauteur (pas de clip-path). Carte lazy-loadée isolée dans MapOnly.jsx.
 * Si la carte plante → ErrorBoundary local → le reste de l'app survit.
 */
import { Component, lazy, Suspense, useState, useRef, useCallback, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { T } from "@/theme";

/* ── Chargement lazy de la carte Leaflet ────────────────────────────────────── */
const MapOnly = lazy(() => import("./MapOnly"));

/* ── ErrorBoundary local (si MapOnly plante, seule la carte disparaît) ─────── */
class MapErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(e) { return { error: e }; }
  render() {
    if (this.state.error) {
      return (
        <div style={{
          width: "100%", height: "100%",
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
          background: T.surface, color: T.muted, gap: 8,
        }}>
          <div style={{ fontSize: 32 }}>🗺️</div>
          <div style={{ fontSize: 12 }}>Carte indisponible</div>
          <div style={{ fontSize: 10, color: T.muted, maxWidth: 200, textAlign: "center" }}>
            {this.state.error?.message}
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

/* ── Panneau carte ──────────────────────────────────────────────────────────── */
function MapPanel() {
  return (
    <div style={{ width: "100%", height: "100%" }}>
      <MapErrorBoundary>
        <Suspense fallback={
          <div style={{
            width: "100%", height: "100%",
            display: "flex", alignItems: "center", justifyContent: "center",
            background: T.surface, color: T.muted, fontSize: 13,
          }}>
            <i className="ti ti-map-2" style={{ fontSize: 28, opacity: 0.4 }}/>
          </div>
        }>
          <MapOnly/>
        </Suspense>
      </MapErrorBoundary>
    </div>
  );
}

/* ── Composant principal ────────────────────────────────────────────────────── */
export default function AccueilSplit() {
  const [ratio, setRatio]       = useState(0.45);
  const [dragging, setDragging] = useState(false);
  const containerRef            = useRef(null);
  const startY                  = useRef(null);
  const startRatio              = useRef(null);
  const lastRatio               = useRef(0.45);
  const velocity                = useRef(0);
  const lastY                   = useRef(null);
  const animRef                 = useRef(null);

  /* ── Snap ─────────────────────────────────────────────────────────────────── */
  const snapTo = useCallback((target) => {
    const from  = lastRatio.current;
    const start = performance.now();
    const dur   = 280;
    const ease  = t => 1 - Math.pow(1 - t, 3);
    const step  = now => {
      const p = Math.min((now - start) / dur, 1);
      const v = from + (target - from) * ease(p);
      setRatio(v);
      lastRatio.current = v;
      if (p < 1) animRef.current = requestAnimationFrame(step);
    };
    cancelAnimationFrame(animRef.current);
    animRef.current = requestAnimationFrame(step);
  }, []);

  useEffect(() => () => cancelAnimationFrame(animRef.current), []);

  /* ── Touch ────────────────────────────────────────────────────────────────── */
  const onTouchStart = useCallback(e => {
    e.stopPropagation();
    cancelAnimationFrame(animRef.current);
    const y = e.touches[0].clientY;
    startY.current     = y;
    lastY.current      = y;
    startRatio.current = lastRatio.current;
    velocity.current   = 0;
    setDragging(true);
  }, []);

  const onTouchMove = useCallback(e => {
    if (startY.current === null) return;
    const h = containerRef.current?.clientHeight || window.innerHeight - 58;
    const dy = e.touches[0].clientY - startY.current;
    velocity.current = e.touches[0].clientY - lastY.current;
    lastY.current    = e.touches[0].clientY;
    const r = Math.max(0.05, Math.min(0.95, startRatio.current + dy / h));
    setRatio(r); lastRatio.current = r;
  }, []);

  const onTouchEnd = useCallback(() => {
    setDragging(false);
    startY.current = null;
    const v = velocity.current, r = lastRatio.current;
    let t = r > 0.68 ? 1 : r < 0.32 ? 0 : 0.45;
    if (v > 6) t = 1; else if (v < -6) t = 0;
    snapTo(t);
  }, [snapTo]);

  /* ── Layout ───────────────────────────────────────────────────────────────── */
  const isMapFull  = ratio > 0.92;
  const isFeedFull = ratio < 0.08;
  const isSplit    = !isMapFull && !isFeedFull;
  const mapPct     = ratio * 100;
  const feedPct    = (1 - ratio) * 100;
  const tr         = dragging ? "none" : "height 0.28s cubic-bezier(0.22,1,0.36,1)";

  return (
    <div
      ref={containerRef}
      style={{
        position: "relative",
        width: "100%",
        height: "calc(100vh - 58px)",
        overflow: "hidden",
        background: T.bg,
      }}
    >
      {/* ── CARTE (haut) ────────────────────────────────────────────────────── */}
      <div style={{
        position: "absolute", top: 0, left: 0, right: 0,
        height: `${mapPct}%`,
        transition: tr,
        overflow: "hidden",
        pointerEvents: isFeedFull ? "none" : "auto",
      }}>
        <MapPanel/>
      </div>

      {/* ── SÉPARATEUR (draggable) ──────────────────────────────────────────── */}
      {isSplit && (
        <div
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          style={{
            position: "absolute", left: 0, right: 0,
            top: `${mapPct}%`,
            height: 36,
            marginTop: -18,
            zIndex: 25,
            display: "flex", alignItems: "center", justifyContent: "center",
            touchAction: "none", cursor: "row-resize",
          }}
        >
          <div style={{
            position: "absolute", left: -20, right: -20, height: 2,
            background: `linear-gradient(90deg,transparent,${T.accent}99,transparent)`,
            transform: "skewY(-2deg)",
          }}/>
          <div style={{
            position: "relative", zIndex: 2,
            background: "rgba(10,10,15,0.75)", backdropFilter: "blur(10px)",
            border: "1px solid rgba(255,255,255,0.15)",
            borderRadius: 20, padding: "5px 14px",
            display: "flex", alignItems: "center", gap: 8,
          }}>
            <span style={{ fontSize: 11, color: "rgba(255,255,255,0.6)", fontFamily: '"Outfit",system-ui,sans-serif' }}>🗺️ Carte</span>
            <div style={{ width: 1, height: 12, background: "rgba(255,255,255,0.2)" }}/>
            <span style={{ fontSize: 11, color: "rgba(255,255,255,0.6)", fontFamily: '"Outfit",system-ui,sans-serif' }}>🤿 Fil</span>
          </div>
        </div>
      )}

      {/* ── FIL (bas) ───────────────────────────────────────────────────────── */}
      <div style={{
        position: "absolute", bottom: 0, left: 0, right: 0,
        height: `${feedPct}%`,
        transition: tr,
        background: T.bg,
        pointerEvents: isMapFull ? "none" : "auto",
        display: "flex", flexDirection: "column",
      }}>
        {isSplit && (
          <div style={{
            flexShrink: 0,
            padding: "5px 14px",
            background: T.nav, borderTop: `1px solid ${T.border}`,
            fontSize: 10, fontWeight: 700, color: T.muted, letterSpacing: 0.6,
          }}>
            FIL D'ACTUALITÉ
          </div>
        )}
        <div style={{ flex: 1, overflowY: "auto" }}>
          <FeedInline/>
        </div>
      </div>

      {/* ── Bouton retour split ─────────────────────────────────────────────── */}
      {(isMapFull || isFeedFull) && (
        <button
          onTouchStart={e => { e.stopPropagation(); snapTo(0.45); }}
          onClick={() => snapTo(0.45)}
          style={{
            position: "absolute", bottom: 20, right: 16, zIndex: 30,
            background: "rgba(10,10,15,0.75)", backdropFilter: "blur(10px)",
            border: "1px solid rgba(255,255,255,0.2)",
            borderRadius: 20, padding: "9px 16px",
            color: "#fff", fontSize: 13, fontWeight: 600,
            cursor: "pointer",
            fontFamily: '"Outfit",system-ui,sans-serif',
            display: "flex", alignItems: "center", gap: 7,
          }}
        >
          <i className={`ti ${isMapFull ? "ti-layout-list" : "ti-map-2"}`}/>
          {isMapFull ? "Voir le fil" : "Voir la carte"}
        </button>
      )}
    </div>
  );
}

/* ── Mini fil inline ────────────────────────────────────────────────────────── */
function FeedInline() {
  const { user } = useAuth();
  const [posts, setPosts]     = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("temoignage")
      .select("*, profil_public(pseudo, avatar_url)")
      .or('visibility.eq.public,"public".eq.true')
      .order("created_at", { ascending: false })
      .limit(30)
      .then(({ data }) => { setPosts(data || []); setLoading(false); });
  }, []);

  if (loading) return (
    <div style={{ padding: 24, textAlign: "center", color: T.muted, fontSize: 13 }}>
      Chargement…
    </div>
  );

  if (posts.length === 0) return (
    <div style={{ padding: "32px 24px", textAlign: "center" }}>
      <div style={{ fontSize: 36 }}>🤿</div>
      <div style={{ fontSize: 14, color: T.sub, marginTop: 10 }}>Aucune sortie publiée</div>
      <div style={{ fontSize: 11, color: T.muted, marginTop: 4 }}>
        Partage ta première chasse depuis le Carnet
      </div>
    </div>
  );

  return (
    <div style={{ padding: "8px 12px 24px" }}>
      {posts.map(post => <MiniPostCard key={post.id} post={post}/>)}
    </div>
  );
}

function MiniPostCard({ post }) {
  const especes = Array.isArray(post.prises) ? post.prises : [];
  const profil  = post.profil_public || {};

  return (
    <div style={{
      background: T.card, borderRadius: 12,
      border: `1px solid ${T.border}`,
      marginBottom: 10, overflow: "hidden",
    }}>
      {post.photo_url && (
        <img src={post.photo_url} alt=""
          style={{ width: "100%", height: 130, objectFit: "cover", display: "block" }}/>
      )}
      <div style={{ padding: "9px 12px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
          {profil.avatar_url
            ? <img src={profil.avatar_url} alt="" style={{ width: 26, height: 26, borderRadius: "50%", objectFit: "cover" }}/>
            : <div style={{ width: 26, height: 26, borderRadius: "50%", background: T.accentBg, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <i className="ti ti-user" style={{ color: T.accent, fontSize: 12 }}/>
              </div>
          }
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: T.text }}>{profil.pseudo || "Chasseur"}</div>
            <div style={{ fontSize: 10, color: T.muted }}>{timeAgo(post.created_at)}</div>
          </div>
        </div>
        {especes.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: post.comment ? 5 : 0 }}>
            {especes.slice(0, 3).map((e, i) => (
              <span key={i} style={{
                fontSize: 10, background: T.accentBg, color: T.accent,
                borderRadius: 20, padding: "2px 7px", fontWeight: 600,
              }}>
                {e.nom || e.espece || e.species || "Prise"}{e.poids ? ` ${e.poids}kg` : ""}
              </span>
            ))}
            {especes.length > 3 && <span style={{ fontSize: 10, color: T.muted }}> +{especes.length - 3}</span>}
          </div>
        )}
        {post.comment && <div style={{ fontSize: 12, color: T.sub, lineHeight: 1.5 }}>{post.comment}</div>}
      </div>
    </div>
  );
}

function timeAgo(d) {
  if (!d) return "";
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 60)    return "À l'instant";
  if (s < 3600)  return `${Math.floor(s/60)} min`;
  if (s < 86400) return `${Math.floor(s/3600)} h`;
  if (s < 604800) return `${Math.floor(s/86400)} j`;
  return new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}
