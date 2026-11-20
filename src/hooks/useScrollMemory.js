import { useEffect, useRef } from "react";

// Mémorise la position de scroll par clé de page
const positions = {};

export function useScrollMemory(pageKey, containerRef) {
  const restored = useRef(false);

  useEffect(() => {
    const el = containerRef?.current || window;
    // Restaurer la position sauvegardée
    if (positions[pageKey] !== undefined && !restored.current) {
      restored.current = true;
      setTimeout(() => {
        if (el === window) window.scrollTo(0, positions[pageKey]);
        else el.scrollTop = positions[pageKey];
      }, 50);
    }
    // Sauvegarder à chaque scroll
    const handler = () => {
      positions[pageKey] = el === window ? window.scrollY : el.scrollTop;
    };
    el.addEventListener("scroll", handler, { passive: true });
    return () => el.removeEventListener("scroll", handler);
  }, [pageKey, containerRef]);
}
