import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker } from "react-leaflet";
import L from "leaflet";
import { geocode } from "../api";

const pin = L.divIcon({ className: "", html: '<div class="tm-pin"></div>', iconSize: [28, 28], iconAnchor: [14, 28] });

export default function MapView({ destination }) {
  const [pos, setPos] = useState(undefined); // undefined = loading, null = not found
  useEffect(() => {
    let on = true;
    setPos(undefined);
    geocode(destination).then((p) => on && setPos(p || null)).catch(() => on && setPos(null));
    return () => { on = false; };
  }, [destination]);

  const href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destination)}`;
  return (
    <div className="space-y-3">
      <div className="relative isolate h-[360px] overflow-hidden rounded-[28px] bg-sand shadow-card ring-4 ring-white/70">
        {pos === undefined && <p className="grid h-full animate-pulse place-items-center text-sm text-forest/70">Loading map…</p>}
        {pos === null && <p className="grid h-full place-items-center px-6 text-center text-sm text-forest/70">We couldn't locate “{destination}” on the map. Try Open in Maps below.</p>}
        {pos && (
          <MapContainer center={[pos.lat, pos.lng]} zoom={10} scrollWheelZoom={false} className="h-full w-full">
            <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <Marker position={[pos.lat, pos.lng]} icon={pin} />
          </MapContainer>
        )}
      </div>
      <div className="glass flex items-center justify-between gap-3 rounded-[24px] p-4">
        <div><p className="font-display text-lg font-semibold text-forest">{destination}</p><p className="text-sm text-forest/60">See routes and nearby places</p></div>
        <a href={href} target="_blank" rel="noreferrer" className="btn-primary shrink-0 px-5 py-2.5 text-sm">Open in Maps</a>
      </div>
    </div>
  );
}
