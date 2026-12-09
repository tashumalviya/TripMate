import { useEffect, useRef, useState } from "react";
import { planTrip, listTrips, saveTrip, deleteTrip, IS_MOCK } from "./api";
import { extractDestination } from "./lib/extractDestination";
import Home from "./screens/Home";
import Loading from "./screens/Loading";
import Result from "./screens/Result";
import Saved from "./screens/Saved";
import BottomNav from "./components/BottomNav";
import ErrorBanner from "./components/ErrorBanner";
import Backdrop from "./components/Backdrop";

export default function App() {
  const [screen, setScreen] = useState("home");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [trip, setTrip] = useState(null); // { rid, base, destination, details, result, savedId }
  const [trips, setTrips] = useState([]);
  const last = useRef(null);

  const refresh = async () => setTrips(await listTrips());
  useEffect(() => { refresh(); }, []);

  const run = async (message, meta = {}) => {
    if (loading) return;
    const from = screen === "loading" ? "home" : screen;
    last.current = { message, meta };
    setError(""); setLoading(true); setScreen("loading");
    try {
      // New trip -> new thread. "Change requested" refinements reuse the trip's own thread.
      const result = await planTrip({ message, threadId: meta.threadId || null });
      setTrip({ rid: Date.now(), base: meta.base || message, destination: meta.destination || extractDestination(message), details: meta.details || {}, result, savedId: null });
      setScreen("result");
    } catch (e) {
      setError(e.message || "Something went wrong. Please try again.");
      setScreen(from === "result" && !trip ? "home" : from);
    } finally { setLoading(false); }
  };

  const toggleSave = async () => {
    if (trip.savedId) { await deleteTrip(trip.savedId); setTrip({ ...trip, savedId: null }); }
    else {
      const s = await saveTrip({ title: trip.destination || "My trip", destination: trip.destination, base: trip.base, details: trip.details, result: trip.result });
      setTrip({ ...trip, savedId: s.id });
    }
    refresh();
  };
  const nav = (id) => {
    if (id === "new") { setScreen("home"); setTimeout(() => document.getElementById("trip-search")?.focus(), 50); }
    else setScreen(id);
    window.scrollTo({ top: 0 });
  };

  return (
    <>
      <Backdrop />
      <div className="relative z-10 mx-auto min-h-screen max-w-[960px] px-4 pb-32">
        {screen !== "loading" && <div className="pt-4"><ErrorBanner message={error} onDismiss={() => setError("")} onRetry={() => last.current && run(last.current.message, last.current.meta)} /></div>}

        <div key={screen === "result" ? `result-${trip?.rid}` : screen} className="screen-in">
          {screen === "home" && <Home onPlan={run} busy={loading} />}
          {screen === "loading" && <Loading />}
          {screen === "result" && trip && (
            <Result key={trip.rid} trip={trip} busy={loading} onBack={() => setScreen("home")} onToggleSave={toggleSave} onError={setError}
              onRefine={(t) => run(`${trip.base} Change requested: ${t}`, { base: trip.base, destination: trip.destination, details: trip.details, threadId: trip.result?.threadId })} />
          )}
          {screen === "saved" && (
            <Saved trips={trips} onPlan={() => nav("new")}
              onOpen={(t) => { setTrip({ rid: Date.now(), base: t.base, destination: t.destination, details: t.details || {}, result: t.result, savedId: t.id }); setScreen("result"); }}
              onDelete={async (id) => { await deleteTrip(id); if (trip?.savedId === id) setTrip({ ...trip, savedId: null }); refresh(); }}
              onToggleUpcoming={async (t) => { await saveTrip({ ...t, upcoming: !t.upcoming }); refresh(); }} />
          )}
        </div>

        {!IS_MOCK && screen !== "loading" && (
          <p className="pb-2 pt-6 text-center text-xs text-forest/50">Photos via <a href="https://commons.wikimedia.org" target="_blank" rel="noreferrer" className="underline">Wikimedia Commons</a></p>
        )}

        {screen !== "loading" && <BottomNav screen={screen === "result" ? "home" : screen} onNav={nav} />}
      </div>
    </>
  );
}
