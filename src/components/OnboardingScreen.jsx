import { useState, useRef } from "react";
import { T, FONT } from "@/theme";

const SLIDES = [
  {
    icon: "ti-map-2",
    emoji: "🌊",
    title: "Bienvenue sur SpearMeet",
    desc: "L'application des chasseurs sous-marins. Conditions météo, marée, spots — tout ce qu'il te faut avant de plonger.",
  },
  {
    icon: "ti-notebook",
    emoji: "🐟",
    title: "Ton carnet de chasse",
    desc: "Note chaque sortie, enregistre tes prises avec photos et coordonnées GPS. Partage tes meilleurs moments avec la communauté.",
  },
  {
    icon: "ti-users",
    emoji: "🤿",
    title: "La communauté chasse",
    desc: "Échange avec d'autres chasseurs, découvre leurs spots, lis leurs témoignages. La chasse se partage.",
  },
];

const STORAGE_KEY = "spearmeet_onboarding_done";

export default function OnboardingScreen({ onDone }) {
  const [slide, setSlide] = useState(0);
  const startX = useRef(null);

  const next = () => {
    if (slide < SLIDES.length - 1) setSlide(s => s + 1);
    else finish();
  };

  const finish = () => {
    try { localStorage.setItem(STORAGE_KEY, "1"); } catch {}
    onDone();
  };

  const onTouchStart = (e) => { startX.current = e.touches[0].clientX; };
  const onTouchEnd = (e) => {
    if (startX.current === null) return;
    const dx = e.changedTouches[0].clientX - startX.current;
    if (dx < -40 && slide < SLIDES.length - 1) setSlide(s => s + 1);
    if (dx > 40 && slide > 0) setSlide(s => s - 1);
    startX.current = null;
  };

  const s = SLIDES[slide];

  return (
    <div
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      style={{
        position: "fixed", inset: 0, zIndex: 300,
        background: T.bg,
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        padding: "40px 32px",
        maxWidth: 520, margin: "0 auto",
        userSelect: "none",
      }}
    >
      {/* Skip */}
      <button onClick={finish} style={{
        position: "absolute", top: 20, right: 20,
        background: "none", border: "none",
        color: T.muted, fontSize: 13, cursor: "pointer",
      }}>
        Passer
      </button>

      {/* Illustration */}
      <div style={{
        width: 120, height: 120, borderRadius: "50%",
        background: T.accentBg,
        display: "flex", alignItems: "center", justifyContent: "center",
        marginBottom: 32, fontSize: 52,
        transition: "all 0.3s ease",
      }}>
        {s.emoji}
      </div>

      {/* Texte */}
      <div style={{
        textAlign: "center",
        transition: "all 0.3s ease",
      }}>
        <div style={{
          fontSize: 24, fontWeight: 800, color: T.text,
          fontFamily: '"Bebas Neue", system-ui, sans-serif',
          letterSpacing: 1, marginBottom: 16,
        }}>
          {s.title}
        </div>
        <div style={{
          fontSize: 15, color: T.sub, lineHeight: 1.7, maxWidth: 300,
        }}>
          {s.desc}
        </div>
      </div>

      {/* Dots */}
      <div style={{ display: "flex", gap: 8, marginTop: 40, marginBottom: 32 }}>
        {SLIDES.map((_, i) => (
          <div key={i} onClick={() => setSlide(i)} style={{
            width: i === slide ? 20 : 8, height: 8,
            borderRadius: 4,
            background: i === slide ? T.accent : T.border,
            transition: "all 0.3s ease",
            cursor: "pointer",
          }}/>
        ))}
      </div>

      {/* Bouton */}
      <button onClick={next} style={{
        width: "100%", maxWidth: 280,
        padding: "14px 0",
        background: T.accent, color: "#000",
        border: "none", borderRadius: 12,
        fontSize: 15, fontWeight: 800,
        cursor: "pointer",
        fontFamily: '"Outfit", system-ui, sans-serif',
        letterSpacing: 0.5,
      }}>
        {slide < SLIDES.length - 1 ? "Suivant" : "C'est parti 🤿"}
      </button>
    </div>
  );
}

// Hook pour savoir si l'onboarding a été vu
export function useOnboarding() {
  try {
    return !localStorage.getItem(STORAGE_KEY);
  } catch {
    return false;
  }
}
