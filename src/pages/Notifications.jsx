import { useNotifications } from "@/hooks/useNotifications";
import { T } from "@/theme";

function timeAgo(iso) {
  if (!iso) return "";
  const diff = (Date.now() - new Date(iso)) / 1000;
  if (diff < 3600)  return `Il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `Il y a ${Math.floor(diff / 3600)}h`;
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

const TYPE_LABELS = {
  nouvelle_sortie_spot: { icon: "ti-map-pin", color: T.accent, label: "Nouvelle sortie près d'un spot favori" },
};

export default function Notifications({ onBack }) {
  const { notifs, loading, unread, markRead, markAllRead, deleteNotif } = useNotifications();

  return (
    <div style={{ fontFamily: '"Outfit", system-ui, sans-serif', paddingBottom: 80, position: "fixed", inset: 0, zIndex: 200, background: T.bg, overflowY: "auto" }}>
      {/* Header */}
      <div style={{
        background: T.nav, padding: "14px 16px", borderBottom: `1px solid ${T.border}`,
        position: "sticky", top: 0, zIndex: 50,
        display: "flex", alignItems: "center", gap: 12,
      }}>
        <button onClick={onBack} style={{ background: "none", border: "none", color: T.text, cursor: "pointer", fontSize: 20, padding: 0 }}>
          <i className="ti ti-chevron-left"/>
        </button>
        <div style={{ flex: 1, fontSize: 17, fontWeight: 800, color: T.text }}>Notifications</div>
        {unread > 0 && (
          <button onClick={markAllRead} style={{
            background: "none", border: "none", color: T.accent,
            fontSize: 12, fontWeight: 600, cursor: "pointer",
          }}>
            Tout lire
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ padding: 40, textAlign: "center", color: T.sub }}>
          <i className="ti ti-loader" style={{ fontSize: 28 }}/>
        </div>
      ) : notifs.length === 0 ? (
        <div style={{ padding: "60px 24px", textAlign: "center", color: T.sub }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🔔</div>
          <div style={{ fontSize: 15, fontWeight: 600, color: T.text }}>Aucune notification</div>
          <div style={{ fontSize: 13, marginTop: 6 }}>
            Ajoute des spots favoris pour être alerté des nouvelles sorties à proximité.
          </div>
        </div>
      ) : (
        <div style={{ padding: "12px 0" }}>
          {notifs.map(n => {
            const meta = TYPE_LABELS[n.type] || { icon: "ti-bell", color: T.sub, label: n.type };
            const payload = n.payload || {};
            return (
              <div
                key={n.id}
                onClick={() => !n.read && markRead(n.id)}
                style={{
                  display: "flex", alignItems: "flex-start", gap: 12,
                  padding: "12px 16px",
                  background: n.read ? "transparent" : T.accentBg,
                  borderBottom: `1px solid ${T.border}`,
                  cursor: n.read ? "default" : "pointer",
                  transition: "background 0.2s",
                }}
              >
                {/* Icône */}
                <div style={{
                  width: 40, height: 40, borderRadius: "50%", flexShrink: 0,
                  background: T.surface, border: `1.5px solid ${meta.color}`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <i className={`ti ${meta.icon}`} style={{ fontSize: 18, color: meta.color }}/>
                </div>

                {/* Contenu */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: n.read ? 500 : 700, color: T.text, lineHeight: 1.4 }}>
                    {meta.label}
                  </div>
                  {payload.spot_nom && (
                    <div style={{ fontSize: 12, color: meta.color, marginTop: 2, fontWeight: 600 }}>
                      <i className="ti ti-map-pin" style={{ fontSize: 11 }}/> {payload.favori_nom || payload.spot_nom}
                    </div>
                  )}
                  <div style={{ fontSize: 11, color: T.muted, marginTop: 3 }}>
                    {timeAgo(n.created_at)}
                  </div>
                </div>

                {/* Point non lu + suppression */}
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, flexShrink: 0 }}>
                  {!n.read && (
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: T.accent }}/>
                  )}
                  <button onClick={(e) => { e.stopPropagation(); deleteNotif(n.id); }} style={{
                    background: "none", border: "none", color: T.muted,
                    cursor: "pointer", fontSize: 14, padding: 2,
                  }}>
                    <i className="ti ti-x"/>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
