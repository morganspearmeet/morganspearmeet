import { useState, useEffect } from "react";
import { T } from "@/theme";

export function useOnlineStatus() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on  = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online",  on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);
  return online;
}

// Cache sessionStorage avec TTL (ms)
export function cacheSet(key, data, ttl = 30 * 60 * 1000) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ data, expires: Date.now() + ttl }));
  } catch {}
}
export function cacheGet(key) {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const { data, expires } = JSON.parse(raw);
    if (Date.now() > expires) { sessionStorage.removeItem(key); return null; }
    return data;
  } catch { return null; }
}

export function OfflineBanner() {
  const online = useOnlineStatus();
  if (online) return null;
  return (
    <div style={{
      position: "fixed", top: 0, left: 0, right: 0, zIndex: 9999,
      background: T.warn, color: "#fff", textAlign: "center",
      padding: "8px 16px", fontSize: 13, fontWeight: 600,
    }}>
      ⚡ Mode hors-ligne — données non mises à jour
    </div>
  );
}
