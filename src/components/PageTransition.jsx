import { useRef, useEffect, useState } from "react";

// Transition entre onglets (fade)
export function TabTransition({ tabKey, children }) {
  const [displayed, setDisplayed] = useState(children);
  const [opacity, setOpacity] = useState(1);

  useEffect(() => {
    setOpacity(0);
    const t = setTimeout(() => { setDisplayed(children); setOpacity(1); }, 120);
    return () => clearTimeout(t);
  }, [tabKey]);

  return (
    <div style={{ flex: 1, transition: "opacity 0.12s ease", opacity }}>
      {displayed}
    </div>
  );
}

// Transition de page (slide depuis droite)
export function PageTransition({ pageKey, children }) {
  const [transform, setTransform] = useState("translateX(100%)");
  const [opacity, setOpacity] = useState(0);

  useEffect(() => {
    const t = requestAnimationFrame(() => {
      setTransform("translateX(0)");
      setOpacity(1);
    });
    return () => cancelAnimationFrame(t);
  }, [pageKey]);

  return (
    <div style={{
      flex: 1,
      transition: "transform 0.28s cubic-bezier(0.25,0.46,0.45,0.94), opacity 0.28s ease",
      transform,
      opacity,
    }}>
      {children}
    </div>
  );
}
