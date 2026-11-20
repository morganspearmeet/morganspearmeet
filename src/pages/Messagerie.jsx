import { useState, useEffect, useRef, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { T, FONT } from "@/theme";

/* ─── helpers ─────────────────────────────────────────────────────── */
function timeAgo(iso) {
  if (!iso) return "";
  const s = Math.floor((Date.now() - new Date(iso)) / 1000);
  if (s < 60)   return "maintenant";
  if (s < 3600) return `${Math.floor(s/60)} min`;
  if (s < 86400) return `${Math.floor(s/3600)} h`;
  return `${Math.floor(s/86400)} j`;
}

function Avatar({ profil, size = 40 }) {
  if (profil?.avatar_url) return (
    <img src={profil.avatar_url} alt=""
      style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }}/>
  );
  const initials = (profil?.pseudo || "?").slice(0, 2).toUpperCase();
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%", background: T.accentBg,
      display: "flex", alignItems: "center", justifyContent: "center",
      color: T.accent, fontSize: size * 0.36, fontWeight: 800, flexShrink: 0,
    }}>{initials}</div>
  );
}

/* ─── Conversation (thread) ─────────────────────────────────────────── */
function Conversation({ convId, otherUser, onBack }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);
  const channelRef = useRef(null);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("message_prive")
      .select("*")
      .eq("conversation_id", convId)
      .order("created_at", { ascending: true })
      .limit(100);
    setMessages(data || []);
  }, [convId]);

  useEffect(() => {
    load();
    // marquer lu — récupère la conv pour savoir si on est user_a ou user_b
    supabase.from("conversation").select("user_a").eq("id", convId).single()
      .then(({ data: c }) => {
        if (!c) return;
        const field = c.user_a === user?.id ? "unread_a" : "unread_b";
        supabase.from("conversation").update({ [field]: 0 }).eq("id", convId).then(() => {});
      });

    channelRef.current = supabase
      .channel(`conv_${convId}`)
      .on("postgres_changes",
        { event: "INSERT", schema: "public", table: "message_prive", filter: `conversation_id=eq.${convId}` },
        (payload) => setMessages((prev) => [...prev, payload.new]))
      .subscribe();
    return () => { channelRef.current?.unsubscribe(); };
  }, [convId, load, user?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async () => {
    if (!text.trim() || !user || sending) return;
    setSending(true);
    const msg = {
      conversation_id: convId,
      sender_id: user.id,
      contenu: text.trim(),
    };
    const { data: inserted } = await supabase.from("message_prive").insert(msg).select().single();
    if (inserted) setMessages((prev) => [...prev, inserted]);
    // update conversation preview
    await supabase.from("conversation")
      .update({ last_message: text.trim(), last_at: new Date().toISOString() })
      .eq("id", convId);
    setText("");
    setSending(false);
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100dvh", fontFamily: "system-ui" }}>
      {/* header */}
      <div style={{ background: T.nav, padding: "12px 14px", borderBottom: `1px solid ${T.border}`,
        display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
        <button onClick={onBack} style={{ background: "none", border: "none", color: T.sub,
          fontSize: 22, cursor: "pointer", padding: 0, lineHeight: 1 }}>
          <i className="ti ti-arrow-left"/>
        </button>
        <Avatar profil={otherUser} size={36}/>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 15, fontWeight: 800, color: T.text }}>{otherUser?.pseudo || "Chasseur"}</div>
          {otherUser?.niveau && <div style={{ fontSize: 11, color: T.sub }}>{otherUser.niveau}</div>}
        </div>
      </div>

      {/* messages */}
      <div style={{ flex: 1, overflowY: "auto", padding: "10px 12px", background: T.bg }}>
        {messages.length === 0 && (
          <div style={{ textAlign: "center", padding: 40, color: T.sub, fontSize: 13 }}>
            Début de la conversation avec {otherUser?.pseudo || "cet utilisateur"}.
          </div>
        )}
        {messages.map((m) => {
          const isMe = m.sender_id === user?.id;
          return (
            <div key={m.id} style={{
              display: "flex", justifyContent: isMe ? "flex-end" : "flex-start",
              marginBottom: 8,
            }}>
              <div style={{ maxWidth: "78%" }}>
                <div style={{
                  padding: "9px 13px",
                  borderRadius: isMe ? "14px 4px 14px 14px" : "4px 14px 14px 14px",
                  background: isMe ? T.accent : T.card,
                  color: isMe ? "#fff" : T.text,
                  fontSize: 14, lineHeight: 1.45,
                  border: isMe ? "none" : `1px solid ${T.border}`,
                }}>
                  {m.contenu}
                </div>
                <div style={{ fontSize: 10, color: T.muted, marginTop: 2,
                  textAlign: isMe ? "right" : "left" }}>
                  {timeAgo(m.created_at)}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef}/>
      </div>

      {/* input */}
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
          background: text.trim() ? T.accent : T.surface, border: "none",
          cursor: text.trim() ? "pointer" : "default",
          display: "flex", alignItems: "center", justifyContent: "center",
          flexShrink: 0, alignSelf: "flex-end",
        }}>
          <i className="ti ti-send" style={{ color: text.trim() ? "#fff" : T.muted, fontSize: 16 }}/>
        </button>
      </div>
    </div>
  );
}

/* ─── Liste des conversations ─────────────────────────────────────── */
function ConvList({ conversations, currentUserId, onSelect, onNew }) {
  return (
    <>
      {conversations.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 20px", color: T.sub }}>
          <i className="ti ti-message-off" style={{ fontSize: 36, display: "block", marginBottom: 12 }}/>
          Aucune conversation pour l'instant.<br/>
          <span style={{ fontSize: 12 }}>Contacte un chasseur depuis l'annuaire Buddy !</span>
        </div>
      ) : (
        conversations.map((c) => {
          const other = c.user_a === currentUserId ? c.profil_b : c.profil_a;
          const unread = c.user_a === currentUserId ? c.unread_a : c.unread_b;
          return (
            <button key={c.id} onClick={() => onSelect(c, other)} style={{
              display: "flex", alignItems: "center", gap: 12,
              background: "none", border: "none", width: "100%", textAlign: "left",
              padding: "12px 14px", cursor: "pointer", borderBottom: `1px solid ${T.border}`,
            }}>
              <Avatar profil={other} size={44}/>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: T.text,
                    whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "60%" }}>
                    {other?.pseudo || "Chasseur"}
                  </span>
                  <span style={{ fontSize: 11, color: T.muted, flexShrink: 0 }}>{timeAgo(c.last_at)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 2 }}>
                  <span style={{ fontSize: 12, color: T.sub, whiteSpace: "nowrap", overflow: "hidden",
                    textOverflow: "ellipsis", maxWidth: "80%" }}>
                    {c.last_message || "Commencer la conversation…"}
                  </span>
                  {unread > 0 && (
                    <span style={{ background: T.accent, color: "#fff", borderRadius: "50%",
                      minWidth: 18, height: 18, display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 10, fontWeight: 800, flexShrink: 0 }}>{unread}</span>
                  )}
                </div>
              </div>
            </button>
          );
        })
      )}
    </>
  );
}

/* ─── Page principale ─────────────────────────────────────────────── */
export default function Messagerie({ onBack }) {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeConv, setActiveConv] = useState(null);
  const [activeOther, setActiveOther] = useState(null);
  const channelRef = useRef(null);

  const load = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    const { data } = await supabase
      .from("conversation")
      .select("*, profil_a:profil_public!user_a(pseudo,avatar_url,niveau), profil_b:profil_public!user_b(pseudo,avatar_url,niveau)")
      .or(`user_a.eq.${user.id},user_b.eq.${user.id}`)
      .order("last_at", { ascending: false });
    setConversations(data || []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    load();
    if (!user) return;
    channelRef.current = supabase
      .channel("messagerie_list")
      .on("postgres_changes",
        { event: "*", schema: "public", table: "conversation" },
        () => load())
      .subscribe();
    return () => { channelRef.current?.unsubscribe(); };
  }, [load, user]);

  // Écoute l'event "open-message" envoyé par BuddyChasse
  useEffect(() => {
    const handler = async (e) => {
      if (!user) return;
      const { targetUserId, pseudo } = e.detail || {};
      if (!targetUserId) return;

      // chercher ou créer la conversation
      const idA = user.id < targetUserId ? user.id : targetUserId;
      const idB = user.id < targetUserId ? targetUserId : user.id;
      const convId = `${idA}_${idB}`;

      let { data: existing } = await supabase.from("conversation").select("*").eq("id", convId).single();
      if (!existing) {
        const { data: created } = await supabase.from("conversation").insert({
          id: convId, user_a: idA, user_b: idB, last_at: new Date().toISOString(),
        }).select().single();
        existing = created;
      }
      setActiveConv(convId);
      setActiveOther({ pseudo, user_id: targetUserId });
      await load();
    };
    window.addEventListener("spearmeet:open-message", handler);
    return () => window.removeEventListener("spearmeet:open-message", handler);
  }, [user, load]);

  const openConv = (conv, other) => {
    setActiveConv(conv.id);
    setActiveOther(other);
  };

  if (activeConv) return (
    <Conversation convId={activeConv} otherUser={activeOther} onBack={() => { setActiveConv(null); load(); }}/>
  );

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
          <div style={{ fontSize: 17, fontWeight: 800, color: T.text }}>Messagerie</div>
          <div style={{ fontSize: 11, color: T.sub }}>Conversations privées</div>
        </div>
      </div>

      {!user ? (
        <div style={{ textAlign: "center", padding: "60px 20px", color: T.sub }}>
          Connecte-toi pour accéder à ta messagerie.
        </div>
      ) : loading ? (
        <div style={{ textAlign: "center", padding: 40, color: T.sub }}>Chargement…</div>
      ) : (
        <ConvList conversations={conversations} currentUserId={user.id} onSelect={openConv}/>
      )}
    </div>
  );
}
