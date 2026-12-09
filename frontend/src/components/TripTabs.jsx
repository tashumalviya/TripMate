import { useEffect, useLayoutEffect, useRef, useState } from "react";

export default function TripTabs({ tabs, active, onChange }) {
  const refs = useRef({});
  const first = useRef(true);
  const [bar, setBar] = useState({ left: 0, width: 0, ready: false });

  useLayoutEffect(() => {
    const el = refs.current[active];
    if (el) setBar({ left: el.offsetLeft, width: el.offsetWidth, ready: true });
  }, [active, tabs.length]);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    refs.current[active]?.scrollIntoView?.({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [active]);

  return (
    <div role="tablist" aria-label="Trip sections" className="-mx-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
      <div className="glass relative flex w-max gap-1 rounded-full p-1.5">
        <span aria-hidden="true" className={`absolute inset-y-1.5 rounded-full bg-forest shadow-card ${bar.ready ? "transition-[left,width] duration-500 ease-[cubic-bezier(.3,1.3,.5,1)]" : ""}`} style={{ left: bar.left, width: bar.width }} />
        {tabs.map(([id, label]) => (
          <button key={id} ref={(el) => { refs.current[id] = el; }} role="tab" id={`tab-${id}`} aria-selected={active === id} aria-controls="tab-panel" onClick={() => onChange(id)}
            className={`relative z-10 shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-300 ${active === id ? "text-lime" : "text-forest/75 hover:text-forest"}`}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
