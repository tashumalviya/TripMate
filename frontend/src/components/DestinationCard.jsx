import { useRef } from "react";
import PhotoBg from "./PhotoBg";

export default function DestinationCard({ name, tagline, featured, onClick, disabled }) {
  const ref = useRef(null);
  const move = (e) => {
    if (!featured || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 6}deg`);
    ref.current.style.setProperty("--rx", `${-((e.clientY - r.top) / r.height - 0.5) * 6}deg`);
  };
  const leave = () => { ref.current?.style.setProperty("--rx", "0deg"); ref.current?.style.setProperty("--ry", "0deg"); };

  return (
    <button ref={ref} type="button" onClick={onClick} disabled={disabled} onPointerMove={move} onPointerLeave={leave} aria-label={`Plan a trip to ${name}`}
      className={`group block w-full rounded-[28px] text-left shadow-card transition-shadow duration-500 hover:shadow-lift active:scale-[.985] disabled:opacity-60 ${featured ? "tilt" : "transition-transform hover:-translate-y-1.5"}`}>
      <PhotoBg query={name} zoom className={`rounded-[28px] ${featured ? "aspect-[16/10] md:aspect-[21/9]" : "aspect-[4/5]"}`}>
        <div className="flex h-full flex-col justify-between p-4 md:p-5">
          <div>{featured && <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-3 py-1 text-xs font-bold text-forest"><span className="h-1.5 w-1.5 animate-ping rounded-full bg-olive" />AI recommends</span>}</div>
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <h3 className={`font-display font-semibold text-white ${featured ? "text-4xl" : "text-xl"}`}>{name}</h3>
              {tagline && <p className="mt-1 text-sm text-white/85 transition-transform duration-500 md:group-hover:-translate-y-0.5">{tagline}</p>}
            </div>
            <span className="grid h-10 w-10 shrink-0 -translate-x-2 place-items-center rounded-full bg-lime text-forest opacity-0 transition duration-500 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17L17 7M8 7h9v9" /></svg>
            </span>
          </div>
        </div>
      </PhotoBg>
    </button>
  );
}
