import { useEffect, useState } from "react";
import { usePhoto } from "../lib/usePhoto";

// Photo with soft overlay. Fades in once loaded; animated gradient shows while loading or when no photo exists.
// Put `group` on a parent and pass zoom to scale the photo on hover.
export default function PhotoBg({ query, className = "", children, zoom = false, kenburns = false }) {
  const url = usePhoto(query);
  const [bad, setBad] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { setBad(false); setLoaded(false); }, [url]);
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br from-forest via-olive to-sage aurora ${className}`}>
      {url && !bad && (
        <img src={url} alt="" loading="lazy" onLoad={() => setLoaded(true)} onError={() => setBad(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-[900ms] ease-out ${loaded ? "opacity-100" : "opacity-0"} ${zoom ? "group-hover:scale-110" : ""} ${kenburns ? "kenburns" : ""}`} />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-forest/85 via-forest/10 to-black/10" />
      <div className="relative h-full">{children}</div>
    </div>
  );
}
