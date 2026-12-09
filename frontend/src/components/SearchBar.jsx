import { useEffect, useState } from "react";

const PHRASES = ["4 days in Jaipur, culture and food", "Beach week in Goa under 60k", "Varanasi for two, ghats and temples", "Kochi backwaters by train"];

function useTypedPlaceholder(active) {
  const [text, setText] = useState("");
  useEffect(() => {
    if (!active || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setText(""); return; }
    let i = 0, j = 0, dir = 1, timer;
    const tick = () => {
      const p = PHRASES[i];
      j += dir; setText(p.slice(0, j));
      let wait = dir === 1 ? 55 : 22;
      if (dir === 1 && j === p.length) { dir = -1; wait = 1600; }
      else if (dir === -1 && j === 0) { dir = 1; i = (i + 1) % PHRASES.length; wait = 350; }
      timer = setTimeout(tick, wait);
    };
    timer = setTimeout(tick, 700);
    return () => clearTimeout(timer);
  }, [active]);
  return text || "Describe your dream trip…";
}

export default function SearchBar({ value, onChange, onSubmit, disabled, error }) {
  const placeholder = useTypedPlaceholder(!value);
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }} noValidate>
      <div className={`group flex items-center gap-2 rounded-full bg-white/90 p-2 pl-5 shadow-card ring-1 backdrop-blur transition duration-500 focus-within:-translate-y-0.5 focus-within:shadow-lift focus-within:ring-2 hover:shadow-lift ${error ? "ring-coral" : "ring-white focus-within:ring-olive"}`}>
        <svg className="shrink-0 text-forest/45 transition duration-300 group-focus-within:scale-110 group-focus-within:text-olive" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        <label htmlFor="trip-search" className="sr-only">Describe your dream trip</label>
        <input id="trip-search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete="off"
          aria-invalid={!!error} className="min-w-0 flex-1 bg-transparent py-2 text-base outline-none placeholder:text-forest/40" />
        <button type="submit" disabled={disabled} aria-label="Plan my trip" className="btn-lime group/btn h-11 w-11 shrink-0 !p-0">
          <svg className="transition-transform duration-300 group-hover/btn:translate-x-0.5" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </button>
      </div>
      {error && <p role="alert" className="slide-in mt-2 px-4 text-sm text-coral">{error}</p>}
    </form>
  );
}
