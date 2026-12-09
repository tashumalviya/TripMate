export const VIBES = ["Culture", "Adventure", "Relaxation", "Food", "Nature", "Shopping"];

const ICONS = {
  Culture: "M3 21h18M5 21V10m14 11V10M9 21V10m6 11V10M2 10l10-6 10 6",
  Adventure: "M2 20l7-12 4 6 3-4 6 10z",
  Relaxation: "M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
  Food: "M7 3v8M4 3v5a3 3 0 006 0V3M7 11v10M17 21V3c-2 1-3 4-3 8h3",
  Nature: "M5 19c0-8 5-14 15-14 0 10-6 15-14 15M5 19c3-5 6-8 10-10",
  Shopping: "M5 8h14l-1 12H6zM9 8V6a3 3 0 016 0v2",
};

export default function VibeChips({ selected, onToggle }) {
  return (
    <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-3 pt-2 [scrollbar-width:none]" role="group" aria-label="Trip vibes">
      {VIBES.map((v, i) => {
        const on = selected.includes(v);
        return (
          <button key={v} type="button" aria-pressed={on} onClick={() => onToggle(v)} style={{ "--d": `${300 + i * 70}ms` }}
            className="rise group flex shrink-0 snap-start flex-col items-center gap-2 transition-transform duration-300 hover:-translate-y-1.5 active:scale-95">
            <span className={`relative grid h-16 w-16 place-items-center rounded-full ring-2 transition-all duration-500 ${on ? "scale-105 bg-lime text-forest shadow-lift ring-olive" : "bg-white/85 text-olive shadow-card ring-white group-hover:bg-white group-hover:ring-lime"}`}>
              <svg className="transition-transform duration-500 group-hover:-rotate-12 group-hover:scale-110" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={ICONS[v]} /></svg>
              {on && <span key="chk" className="pop-in absolute -right-0.5 -top-0.5 grid h-5 w-5 place-items-center rounded-full bg-forest text-[11px] text-lime">✓</span>}
            </span>
            <span className={`text-xs font-semibold transition-colors ${on ? "text-forest" : "text-forest/70"}`}>{v}</span>
          </button>
        );
      })}
    </div>
  );
}
