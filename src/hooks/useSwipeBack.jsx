import { useEffect, useRef } from "react";

// Swipe depuis le bord gauche (≤30px) sur au moins 80px → goBack
export function useSwipeBack(goBack, enabled = true) {
  const startX = useRef(null);
  const startY = useRef(null);

  useEffect(() => {
    if (!enabled) return;

    const onStart = (e) => {
      const x = e.touches?.[0]?.clientX ?? e.clientX;
      const y = e.touches?.[0]?.clientY ?? e.clientY;
      if (x <= 30) { startX.current = x; startY.current = y; }
      else { startX.current = null; }
    };

    const onEnd = (e) => {
      if (startX.current === null) return;
      const x = e.changedTouches?.[0]?.clientX ?? e.clientX;
      const y = e.changedTouches?.[0]?.clientY ?? e.clientY;
      const dx = x - startX.current;
      const dy = Math.abs(y - startY.current);
      if (dx > 80 && dy < 60) goBack();
      startX.current = null;
    };

    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchend", onEnd);
    };
  }, [enabled, goBack]);
}
