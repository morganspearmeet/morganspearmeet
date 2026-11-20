/**
 * MapOnly — composant carte Leaflet isolé (chargé en lazy pour éviter tout crash global)
 */
import { useState, useEffect, useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import { supabase } from "@/lib/supabase";
import { T } from "@/theme";

function makePin(color) {
  return L.divIcon({
    className: "",
    html: `<div style="width:16px;height:16px;border-radius:50% 50% 50% 0;background:${color};border:2px solid #fff;transform:rotate(-45deg);box-shadow:0 2px 5px rgba(0,0,0,0.4)"></div>`,
    iconSize: [16, 16], iconAnchor: [8, 16], popupAnchor: [0, -18],
  });
}

export default function MapOnly() {
  const [spots, setSpots] = useState([]);
  const pin = useMemo(() => makePin(T.accent), []);

  useEffect(() => {
    supabase
      .from("temoignage")
      .select("id, lat, lon, prises, profil_public(pseudo)")
      .not("lat", "is", null)
      .not("lon", "is", null)
      .or('visibility.eq.public,"public".eq.true')
      .order("created_at", { ascending: false })
      .limit(80)
      .then(({ data }) => setSpots((data || []).filter(s => s.lat && s.lon)));
  }, []);

  return (
    <MapContainer
      center={[46.5, 2.5]}
      zoom={5}
      style={{ width: "100%", height: "100%" }}
      zoomControl={false}
      attributionControl={false}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="© OpenStreetMap"
      />
      {spots.map(s => (
        <Marker key={s.id} position={[s.lat, s.lon]} icon={pin}>
          <Popup>
            <div style={{ fontFamily: "system-ui", fontSize: 13 }}>
              <strong>{s.profil_public?.pseudo || "Chasseur"}</strong><br/>
              {Array.isArray(s.prises) && s.prises.length > 0
                ? s.prises.map(p => p.nom || p.espece || "Prise").slice(0,3).join(", ")
                : "Sortie"}
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
