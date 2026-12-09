import { useState } from "react";
import SearchBar from "../components/SearchBar";
import VibeChips from "../components/VibeChips";
import DestinationCard from "../components/DestinationCard";
import { buildMessage } from "../lib/buildMessage";

const FEATURED = { name: "Jaipur", tagline: "Forts, palaces and the Pink City bazaars" };
const POPULAR = [
  ["Goa", "Beaches, shacks and slow days"], ["Udaipur", "Lakes, palaces and sunset views"], ["Varanasi", "Ghats, temples and the Ganga"],
  ["Agra", "The Taj Mahal and Mughal food"], ["Kochi", "Backwaters, spice and sea breeze"], ["Amritsar", "Golden Temple and street food"],
];
const greeting = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; };
const d = (ms) => ({ "--d": `${ms}ms` });

export default function Home({ onPlan, busy }) {
  const [query, setQuery] = useState("");
  const [vibes, setVibes] = useState([]);
  const [det, setDet] = useState({ from: "", days: "", travelers: "", budget: "" });
  const [err, setErr] = useState("");
  const set = (k) => (e) => setDet({ ...det, [k]: e.target.value });

  const submit = () => {
    if (busy) return;
    if (!query.trim()) return setErr("Describe your trip first, for example: 4 days in Jaipur, culture and food.");
    setErr("");
    onPlan(buildMessage(query, det, vibes), { details: det });
  };
  const pick = (name) => {
    if (busy) return;
    const details = { ...det, days: det.days || "4" };
    onPlan(buildMessage(`Plan a ${details.days}-day trip to ${name}.`, { ...det, days: "" }, vibes), { details, destination: name });
  };

  return (
    <div className="space-y-8 pt-6">
      <div className="rise flex items-center justify-between" style={d(0)}>
        <div className="flex items-center gap-2.5">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-forest text-lime shadow-card">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 19l7-12 4 7 2.5-3.5L22 19z" /></svg>
          </span>
          <span className="font-display text-xl font-semibold">TripMate</span>
        </div>
        <span className="glass rounded-full px-4 py-2 text-sm font-semibold text-forest/80">{greeting()}</span>
      </div>

      <header className="rise" style={d(120)}>
        <h1 className="font-display text-[2.7rem] font-semibold leading-[1.05] text-forest md:text-6xl">
          Where do you want <br className="hidden md:block" />to <span className="marker">escape</span> to?
        </h1>
        <p className="mt-3 max-w-md text-forest/70">Describe your dream trip and let AI do the rest.</p>
      </header>

      <div className="rise" style={d(240)}>
        <SearchBar value={query} onChange={(v) => { setQuery(v); setErr(""); }} onSubmit={submit} disabled={busy} error={err} />
        <p className="mt-2 px-4 text-sm text-forest/55">Try: 4 days, culture, local food, under 80k</p>
      </div>

      <section className="rise" style={d(320)}>
        <h2 className="font-display text-xl font-semibold text-forest">Browse by vibe</h2>
        <VibeChips selected={vibes} onToggle={(v) => setVibes((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v]))} />
      </section>

      <section aria-label="Trip details (optional)" className="rise glass rounded-[28px] p-5" style={d(420)}>
        <h2 className="mb-3 font-display text-xl font-semibold text-forest">Trip details <span className="font-sans text-sm font-normal text-forest/50">(optional)</span></h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <label className="text-xs font-semibold text-forest/70">From<input className="field mt-1" value={det.from} onChange={set("from")} placeholder="City" /></label>
          <label className="text-xs font-semibold text-forest/70">Days<input className="field mt-1" type="number" min="1" max="30" value={det.days} onChange={set("days")} placeholder="4" /></label>
          <label className="text-xs font-semibold text-forest/70">Travelers<input className="field mt-1" type="number" min="1" max="20" value={det.travelers} onChange={set("travelers")} placeholder="2" /></label>
          <label className="text-xs font-semibold text-forest/70">Budget<input className="field mt-1" inputMode="numeric" value={det.budget} onChange={set("budget")} placeholder="80000" /></label>
        </div>
      </section>

      <div className="rise" style={d(520)}><DestinationCard featured {...FEATURED} onClick={() => pick(FEATURED.name)} disabled={busy} /></div>

      <section className="rise" style={d(600)}>
        <h2 className="mb-3 font-display text-xl font-semibold text-forest">Popular destinations</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
          {POPULAR.map(([name, tagline]) => <DestinationCard key={name} name={name} tagline={tagline} onClick={() => pick(name)} disabled={busy} />)}
        </div>
      </section>
    </div>
  );
}
