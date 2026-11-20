import { useState, useEffect } from "react";
import FilsRegionaux from "./FilsRegionaux";
import BuddyChasse from "./BuddyChasse";
import Messagerie from "./Messagerie";
import { T, FONT } from "@/theme";

const SECTIONS = [
  { id:"regions",   icon:"ti-message-dots", label:"Discussions régionales",   desc:"Forums par zone côtière"                   },
  { id:"buddy",     icon:"ti-users",        label:"Buddy de chasse",          desc:"Trouver un équipier ou un spot à partager" },
  { id:"messages",  icon:"ti-send",         label:"Messagerie privée",        desc:"Conversations directes"                    },
];

export default function Communaute() {
  const [active, setActive] = useState(null);

  useEffect(() => {
    const handler = () => setActive(null);
    window.addEventListener("spearmeet:reset-communaute", handler);
    return () => window.removeEventListener("spearmeet:reset-communaute", handler);
  }, []);

  useEffect(() => {
    const handler = () => setActive("messages");
    window.addEventListener("spearmeet:open-message", handler);
    return () => window.removeEventListener("spearmeet:open-message", handler);
  }, []);

  if (active === "regions")   return <FilsRegionaux onBack={() => setActive(null)}/>;
  if (active === "buddy")     return <BuddyChasse  onBack={() => setActive(null)}/>;
  if (active === "messages")  return <Messagerie   onBack={() => setActive(null)}/>;

  return (
    <div style={{ fontFamily: '"Outfit", system-ui, sans-serif', paddingBottom: 80 }}>
      <div style={{ background: T.nav, padding: "14px 16px", borderBottom: `1px solid ${T.border}` }}>
        <div style={{ fontSize: 22, fontWeight: 700, color: T.text, fontFamily: '"Bebas Neue", system-ui, sans-serif' }}>
          <span style={{ color: T.accent }}>Spear</span>Meet — Communauté
        </div>
        <div style={{ fontSize: 12, color: T.sub, marginTop: 3 }}>Discussions, sorties, rencontres</div>
      </div>

      <div style={{ padding: "12px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
        {SECTIONS.map((s, idx) => (
          <button key={s.id} onClick={() => setActive(s.id)} style={{
            display: "flex", alignItems: "center", gap: 14,
            background: T.card,
            border: idx === 0 ? `1px solid ${T.accent}` : `1px solid ${T.border}`,
            borderRadius: 14, padding: "14px 16px", cursor: "pointer", textAlign: "left",
          }}>
            <div style={{
              width: 46, height: 46, borderRadius: 12,
              background: idx === 0 ? T.accentBg : T.surface,
              display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
            }}>
              <i className={`ti ${s.icon}`} style={{ fontSize: 22, color: idx === 0 ? T.accent : T.sub }}/>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: idx === 0 ? T.accent : T.text }}>{s.label}</div>
              <div style={{ fontSize: 12, color: T.sub, marginTop: 2 }}>{s.desc}</div>
            </div>
            <i className="ti ti-chevron-right" style={{ color: T.muted, fontSize: 18, flexShrink: 0 }}/>
          </button>
        ))}
      </div>
    </div>
  );
}
