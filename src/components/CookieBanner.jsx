import { useState, useEffect } from "react";
import { T } from "@/theme";

const STORAGE_KEY = "spearmeet_cookies_accepted";

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(STORAGE_KEY)) setVisible(true);
    } catch { setVisible(true); }
  }, []);

  const accept = () => {
    try { localStorage.setItem(STORAGE_KEY, "1"); } catch {}
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div style={{
      position: "fixed", bottom: 64, left: 0, right: 0, zIndex: 200,
      maxWidth: 520, margin: "0 auto",
      padding: "0 12px",
      pointerEvents: "none",
    }}>
      <div style={{
        background: T.nav,
        border: `1px solid ${T.border}`,
        borderRadius: 14,
        padding: "14px 16px",
        display: "flex", alignItems: "center", gap: 12,
        boxShadow: "0 4px 24px rgba(0,0,0,0.4)",
        pointerEvents: "all",
      }}>
        <i className="ti ti-cookie" style={{ fontSize: 22, color: T.accent, flexShrink: 0 }}/>
        <div style={{ flex: 1, fontSize: 12, color: T.sub, lineHeight: 1.5 }}>
          SpearMeet utilise uniquement des cookies de session nécessaires au fonctionnement.
          {" "}<span style={{ color: T.muted }}>Aucun cookie publicitaire.</span>
        </div>
        <button onClick={accept} style={{
          flexShrink: 0,
          background: T.accent, color: "#000",
          border: "none", borderRadius: 8,
          padding: "7px 14px", fontSize: 12, fontWeight: 700,
          cursor: "pointer", whiteSpace: "nowrap",
          fontFamily: '"Outfit", system-ui, sans-serif',
        }}>
          OK
        </button>
      </div>
    </div>
  );
}
