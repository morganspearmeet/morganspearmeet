import { useState, useEffect, useRef, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { T, FONT } from "@/theme";

const REGIONS = [
  { id: "manche",      label: "Manche",              emoji: "🌊" },
  { id: "bretagne_n",  label: "Bretagne Nord",        emoji: "⚓" },
  { id: "bretagne_s",  label: "Bretagne Sud",         emoji: "🦞" },
  { id: "vendee",      label: "Vendée / Charente",    emoji: "🐚" },
  { id: "gironde",     label: "Gironde / Landes",     emoji: "🌲" },
  { id: "paysbasque",  label: "Pays Basque",          emoji: "🏄" },
  { id: "catalogne",   label: "Catalogne",            emoji: "🌞" },
  { id: "med_lg",      label: "Languedoc",            emoji: "🐟" },
  { id: "paca",        label: "PACA",                 emoji: "🏖️" },
  { id: "corse",       label: "Corse",                emoji: "🦅" },
];

function timeAgo(iso) {
  const s = Math.floor((Date.now() - new Date(iso)) / 1000);
  if (s < 60)  return "à l'instant";
  if (s < 3600) return `${Math.floor(s/60)} min`;
  if (s < 86400) return `${Math.floor(s/3600)} h`;
  return `${Math.floor(s/86400)} j`;
}

function Avatar({ profil, size = 32 }) {
  if (profil?.avatar_url) return (
    <img src={profil.avatar_url} alt=""
      style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }}/>
  );
  const initials = (profil?.pseudo || "?").slice(0, 2).toUpperCase();
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%", background: T.accentBg,
      display: "flex", alignItems: "center", justifyContent: "center",
      color: T.accent, fontSize: size * 0.38, fontWeight: 800, flexShrink: 0,
    }}>{initials}</div>
  );
}

/* ─── Fil d'une région ─────────────────────────────────────────────── */
function RegionThread({ region, onBack }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);
  const channelRef = useRef(null);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("discussion_regionale")
      .select("*, profil_public(pseudo, avatar_url, niveau)")
      .eq("region_id", region.id)
      .order("created_at", { ascending: true })
      .limit(100);
    setMessages(data || []);
    setLoading(false);
  }, [region.id]);

  useEffect(() => {
    load();
    channelRef.current = supabase
      .channel(`region_${region.id}`)
      .on("postgres_changes",
        { event: "INSERT", schema: "public", table: "discussion_regionale", filter: `region_id=eq.${region.id}` },
        () => load())
      .subscribe();
    return () => { channelRef.current?.unsubscribe(); };
  }, [load, region.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async () => {
    if (!text.trim() || !user || sending) return;
    setSending(true);
    await supabase.from("discussion_regionale").insert({
      region_id: region.id,
      user_id: user.id,
      contenu: text.trim(),
    });
    setText("");
    setSending(false);
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100dvh", fontFamily: "system-ui" }}>
      {/* header */}
      <div style={{ background: T.nav, padding: "12px 16px", borderBottom: `1px solid ${T.border}`,
        display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
        <button onClick={onBack} style={{ background: "none", border: "none", color: T.sub,
          fontSize: 22, cursor: "pointer", padding: 0, lineHeight: 1 }}>
          <i className="ti ti-arrow-left"/>
        </button>
        <div style={{ fontSize: 16 }}>{region.emoji}</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 15, fontWeight: 800, color: T.text }}>{region.label}</div>
          <div style={{ fontSize: 11, color: T.sub }}>Forum régional</div>
        </div>
      </div>

      {/* messages */}
      <div style={{ flex: 1, overflowY: "auto", padding: "10px 12px" }}>
        {loading ? (
          <div style={{ textAlign: "center", padding: 40, color: T.sub }}>Chargement…</div>
        ) : messages.length === 0 ? (
          <div style={{ textAlign: "center", padding: 40, color: T.sub }}>
            Sois le premier à ouvrir la discussion en {region.label} !
          </div>
        ) : (
          messages.map((m) => {
            const isMe = m.user_id === user?.id;
            return (
              <div key={m.id} style={{
                display: "flex", flexDirection: "column",
                alignItems: isMe ? "flex-end" : "flex-start",
                marginBottom: 10,
              }}>
                {!isMe && (
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
                    <Avatar profil={m.profil_public} size={24}/>
                    <span style={{ fontSize: 11, color: T.sub, fontWeight: 700 }}>
                      {m.profil_public?.pseudo || "Chasseur"}
                    </span>
                    <span style={{ fontSize: 10, color: T.muted }}>{timeAgo(m.created_at)}</span>
                  </div>
                )}
                <div style={{
                  maxWidth: "78%", padding: "9px 12px", borderRadius: isMe ? "14px 4px 14px 14px" : "4px 14px 14px 14px",
                  background: isMe ? T.accent : T.card,
                  color: isMe ? "#fff" : T.text,
                  fontSize: 14, lineHeight: 1.45,
                  border: isMe ? "none" : `1px solid ${T.border}`,
                }}>
                  {m.contenu}
                </div>
                {isMe && (
                  <span style={{ fontSize: 10, color: T.muted, marginTop: 2 }}>{timeAgo(m.created_at)}</span>
                )}
              </div>
            );
          })
        )}
        <div ref={bottomRef}/>
      </div>

      {/* input */}
      {user ? (
        <div style={{ background: T.nav, borderTop: `1px solid ${T.border}`,
          padding: "10px 12px", display: "flex", gap: 8, flexShrink: 0,
          paddingBottom: "max(10px, env(safe-area-inset-bottom))" }}>
          <textarea
            value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKeyDown}
            placeholder="Écris un message…" rows={1}
            style={{
              flex: 1, background: T.surface, border: `1px solid ${T.border}`,
              borderRadius: 20, padding: "9px 14px", color: T.text, fontSize: 14,
              resize: "none", outline: "none", fontFamily: "inherit", lineHeight: 1.4,
            }}
          />
          <button onClick={send} disabled={!text.trim() || sending} style={{
            width: 40, height: 40, borderRadius: "50%",
            background: text.trim() ? T.accent : T.surface,
            border: "none", cursor: text.trim() ? "pointer" : "default",
            display: "flex", alignItems: "center", justifyContent: "center",
            flexShrink: 0, alignSelf: "flex-end",
          }}>
            <i className="ti ti-send" style={{ color: text.trim() ? "#fff" : T.muted, fontSize: 16 }}/>
          </button>
        </div>
      ) : (
        <div style={{ background: T.nav, borderTop: `1px solid ${T.border}`,
          padding: 12, textAlign: "center", color: T.sub, fontSize: 13 }}>
          Connecte-toi pour participer à la discussion.
        </div>
      )}
    </div>
  );
}

/* ─── Liste des régions ───────────────────────────────────────────── */
export default function FilsRegionaux({ onBack }) {
  const [active, setActive] = useState(null);
  const [counts, setCounts] = useState({});

  useEffect(() => {
    // nombre de messages par région
    (async () => {
      const { data } = await supabase
        .from("discussion_regionale")
        .select("region_id");
      if (!data) return;
      const c = {};
      for (const row of data) c[row.region_id] = (c[row.region_id] || 0) + 1;
      setCounts(c);
    })();
  }, []);

  if (active) return <RegionThread region={active} onBack={() => setActive(null)}/>;

  return (
    <div style={{ fontFamily: '"Outfit", system-ui, sans-serif', paddingBottom: 80 }}>
      <div style={{ background: T.nav, padding: "14px 16px", borderBottom: `1px solid ${T.border}`,
        display: "flex", alignItems: "center", gap: 12 }}>
        <button onClick={onBack} style={{ background: "none", border: "none", color: T.sub,
          fontSize: 22, cursor: "pointer", padding: 0, lineHeight: 1 }}>
          <i className="ti ti-arrow-left"/>
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 17, fontWeight: 800, color: T.text }}>Discussions régionales</div>
          <div style={{ fontSize: 11, color: T.sub }}>Forums par zone côtière française</div>
        </div>
      </div>

      <div style={{ padding: "10px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
        {REGIONS.map((r) => (
          <button key={r.id} onClick={() => setActive(r)} style={{
            display: "flex", alignItems: "center", gap: 14,
            background: T.card, border: `1px solid ${T.border}`,
            borderRadius: 12, padding: "13px 14px", cursor: "pointer", textAlign: "left",
          }}>
            <div style={{ fontSize: 24, width: 34, textAlign: "center", flexShrink: 0 }}>{r.emoji}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: T.text }}>{r.label}</div>
              <div style={{ fontSize: 11, color: T.sub, marginTop: 1 }}>
                {counts[r.id] ? `${counts[r.id]} message${counts[r.id] > 1 ? "s" : ""}` : "Aucun message encore"}
              </div>
            </div>
            <i className="ti ti-chevron-right" style={{ color: T.muted, fontSize: 16 }}/>
          </button>
        ))}
      </div>
    </div>
  );
}
