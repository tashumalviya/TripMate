import { useState } from "react";
import PhotoBg from "../components/PhotoBg";
import Reveal from "../components/Reveal";

export default function Saved({ trips, onOpen, onDelete, onToggleUpcoming, onPlan }) {
  const [tab, setTab] = useState("upcoming");
  const list = tab === "upcoming" ? trips.filter((t) => t.upcoming) : trips;
  return (
    <div className="space-y-5 pt-8">
      <h1 className="rise font-display text-4xl font-semibold text-forest">Your trips</h1>
      <div role="tablist" className="glass rise flex w-fit gap-1 rounded-full p-1.5" style={{ "--d": "100ms" }}>
        {[["upcoming", "Upcoming"], ["saved", "Saved"]].map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition-all duration-500 ${tab === id ? "bg-forest text-lime shadow-card" : "text-forest/75 hover:text-forest"}`}>{label}</button>
        ))}
      </div>

      {!list.length ? (
        <div key={tab} className="swap glass rounded-[28px] p-8 text-center">
          <span className="floaty mx-auto mb-3 grid h-16 w-16 place-items-center rounded-full bg-lime text-forest">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></svg>
          </span>
          <p className="font-display text-xl font-semibold text-forest">{tab === "upcoming" ? "No upcoming trips yet" : "No saved trips yet"}</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-forest/65">{tab === "upcoming" ? "Mark a saved trip as upcoming, or plan a new one." : "Tap the heart on any plan to keep it here."}</p>
          <button onClick={onPlan} className="btn-primary mt-5 px-6 py-3 text-sm">Plan a trip</button>
        </div>
      ) : (
        <ul key={tab} className="grid gap-4 md:grid-cols-2">
          {list.map((t, i) => (
            <li key={t.id}>
              <Reveal delay={Math.min(i, 4) * 80}>
                <div className="glass lift group overflow-hidden rounded-[28px]">
                  <button onClick={() => onOpen(t)} className="block w-full text-left" aria-label={`Open ${t.title}`}>
                    <PhotoBg query={t.destination} zoom className="h-40">
                      <div className="flex h-full items-end p-4"><h2 className="font-display text-2xl font-semibold text-white">{t.title}</h2></div>
                    </PhotoBg>
                  </button>
                  <div className="flex items-center justify-between gap-2 p-3">
                    <p className="text-xs text-forest/60">Saved {new Date(t.savedAt).toLocaleDateString()}</p>
                    <div className="flex gap-2">
                      <button onClick={() => onToggleUpcoming(t)} aria-pressed={!!t.upcoming} className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-300 hover:-translate-y-0.5 ${t.upcoming ? "bg-lime text-forest" : "text-forest ring-1 ring-sand hover:bg-white"}`}>Upcoming</button>
                      <button onClick={() => onDelete(t.id)} aria-label={`Delete ${t.title}`} className="rounded-full px-3 py-1.5 text-xs font-semibold text-coral ring-1 ring-coral/40 transition-all duration-300 hover:-translate-y-0.5 hover:bg-coral hover:text-white">Delete</button>
                    </div>
                  </div>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
