import { useEffect, useMemo, useRef, useState } from "react";
import PhotoBg from "../components/PhotoBg";
import TripTabs from "../components/TripTabs";
import MarkdownView from "../components/MarkdownView";
import ItineraryDay from "../components/ItineraryDay";
import MapView from "../components/MapView";
import TrainCards from "../components/TrainCards";
import { splitSections, splitDays } from "../lib/splitSections";

const TABS = [["overview", "Overview"], ["flights", "Flights"], ["trains", "Trains"], ["hotels", "Hotels"], ["itinerary", "Itinerary"], ["budget", "Budget"], ["map", "Map"]];
const QUICK = ["Make it more relaxed", "Lower my budget", "Add more food experiences", "Show local places"];
const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export default function Result({ trip, onBack, onToggleSave, onRefine, onError, busy }) {
  const { result, destination, details } = trip;
  const sections = useMemo(() => {
    const s = splitSections(result.answer);
    if (!s.flights) s.flights = result.flightResults || "";
    if (!s.trains) s.trains = result.trainResults || "";
    if (!s.hotels) s.hotels = result.hotelResults || "";
    if (!s.itinerary) s.itinerary = result.itinerary || "";
    return s;
  }, [result]);
  const tabs = TABS.filter(([id]) => (id === "map" ? !!destination : sections[id]?.trim()));
  const [active, setActive] = useState(tabs[0]?.[0] || "overview");
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const top = useRef(null);
  const pdfRef = useRef(null);

  useEffect(() => { top.current?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" }); }, [result]);

  const stats = [["Days", details?.days], ["Travelers", details?.travelers], ["Budget", details?.budget], ["From", details?.from]].filter(([, v]) => v && String(v).trim());
  const title = destination || "Your trip";

  const copy = async () => {
    try { await navigator.clipboard.writeText(result.answer); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { onError("Couldn't copy the plan. Select the text and copy it manually."); }
  };
  const pdf = async () => {
    setPdfBusy(true);
    try {
      const { default: html2pdf } = await import("html2pdf.js");
      await html2pdf().set({ margin: 10, filename: `tripmate-${title.toLowerCase().replace(/\W+/g, "-")}.pdf`, image: { type: "jpeg", quality: 0.95 },
        html2canvas: { scale: 2, useCORS: true }, jsPDF: { unit: "mm", format: "a4" } }).from(pdfRef.current).save();
    } catch { onError("Couldn't create the PDF. Please try again."); }
    finally { setPdfBusy(false); }
  };
  const submitRefine = (e) => { e.preventDefault(); const t = text.trim(); if (t && !busy) { onRefine(t); setText(""); } };

  const panel = () => {
    if (active === "map") return <MapView destination={destination} />;
    if (active === "trains" && result.trainData?.trains?.length) return <TrainCards data={result.trainData} />;
    if (active === "itinerary") {
      const { intro, days } = splitDays(sections.itinerary);
      if (!days.length) return <div className="glass rounded-[26px] p-5"><MarkdownView>{sections.itinerary}</MarkdownView></div>;
      return <div className="space-y-4">{intro && <MarkdownView>{intro}</MarkdownView>}{days.map((d, i) => <ItineraryDay key={i} index={i} markdown={d} />)}</div>;
    }
    return <div className="glass rounded-[26px] p-5"><MarkdownView>{sections[active]}</MarkdownView></div>;
  };

  return (
    <div ref={top} className="-mx-4 scroll-mt-0 md:mx-0">
      <PhotoBg query={destination} kenburns className="h-72 rounded-b-[36px] md:rounded-[36px]">
        <div className="flex h-full flex-col justify-between p-4">
          <div className="flex justify-between">
            <button onClick={onBack} aria-label="Back to home" className="group grid h-11 w-11 place-items-center rounded-full bg-white/90 text-forest shadow-card backdrop-blur transition duration-300 hover:bg-lime active:scale-90">
              <svg className="transition-transform duration-300 group-hover:-translate-x-0.5" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
            </button>
            <button onClick={onToggleSave} aria-label={trip.savedId ? "Remove from saved trips" : "Save trip"} aria-pressed={!!trip.savedId}
              className={`grid h-11 w-11 place-items-center rounded-full bg-white/90 text-coral shadow-card backdrop-blur transition duration-300 hover:scale-110 active:scale-90 ${trip.savedId ? "heart-on" : ""}`}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill={trip.savedId ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2"><path d="M12 21s-7-4.6-9.3-9A5.3 5.3 0 0112 6a5.3 5.3 0 019.3 6c-2.3 4.4-9.3 9-9.3 9z" /></svg>
            </button>
          </div>
          <h1 className="rise pb-3 font-display text-4xl font-semibold text-white" style={{ "--d": "150ms" }}>{title}</h1>
        </div>
      </PhotoBg>

      {!!stats.length && (
        <div className="rise glass relative z-10 mx-4 -mt-7 grid divide-x divide-sand rounded-[24px] py-3 md:mx-6" style={{ "--d": "300ms", gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}>
          {stats.map(([k, v]) => (
            <div key={k} className="min-w-0 px-3 text-center">
              <p className="text-[11px] font-semibold text-forest/55">{k}</p>
              <p className="truncate font-display text-lg font-semibold text-forest">{v}</p>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-5 px-4 pt-5 md:px-6">
        <TripTabs tabs={tabs} active={active} onChange={setActive} />
        <div key={active} id="tab-panel" role="tabpanel" aria-labelledby={`tab-${active}`} className="swap">{panel()}</div>

        <section className="glass rounded-[28px] p-5">
          <h2 className="font-display text-xl font-semibold text-forest">What would you like to change?</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {QUICK.map((q) => <button key={q} disabled={busy} onClick={() => onRefine(q)} className="rounded-full bg-white/80 px-4 py-2 text-sm font-medium text-forest ring-1 ring-sand transition-all duration-300 hover:-translate-y-0.5 hover:bg-lime hover:ring-lime active:scale-95 disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:bg-white/80">{q}</button>)}
          </div>
          <form onSubmit={submitRefine} className="mt-3 flex gap-2">
            <label htmlFor="refine" className="sr-only">Describe a change</label>
            <input id="refine" value={text} onChange={(e) => setText(e.target.value)} placeholder="Or describe your own change…" className="field min-w-0 flex-1 !rounded-full !px-4" />
            <button type="submit" disabled={busy || !text.trim()} className="btn-primary px-5 py-2.5 text-sm">Update</button>
          </form>
        </section>

        <div className="flex flex-wrap gap-3 pb-4">
          <button onClick={copy} className={`flex-1 px-5 py-3 text-sm ${copied ? "btn-lime" : "btn-primary"}`}>{copied ? "✓ Copied" : "Copy plan"}</button>
          <button onClick={pdf} disabled={pdfBusy} className="btn-ghost flex-1 px-5 py-3 text-sm">{pdfBusy ? "Creating PDF…" : "Download PDF"}</button>
        </div>
      </div>

      {/* Off-screen, full-plan container captured by html2pdf */}
      <div aria-hidden="true" className="pointer-events-none fixed left-[-10000px] top-0 w-[720px]">
        <div ref={pdfRef} className="bg-white p-6"><h1 className="mb-2 font-display text-3xl text-forest">{title}</h1><MarkdownView>{result.answer}</MarkdownView></div>
      </div>
    </div>
  );
}
