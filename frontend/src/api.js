// ALL network calls live here. Components never call fetch directly.
import { extractDestination } from "./lib/extractDestination";

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function http(url, options) {
  let res;
  try { res = await fetch(url, options); }
  catch { throw new Error("Can't reach the server. Check your connection and try again."); }
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON body */ }
  if (!res.ok || (data && data.success === false)) {
    throw new Error((data && (data.error || data.detail)) || `Request failed (${res.status}).`);
  }
  return data;
}

/* ---------------- planTrip ---------------- */
function mockAnswer(message) {
  const dest = extractDestination(message) || "Your destination";
  const days = Math.min(Number((message.match(/(\d+)[-\s]*day/i) || [])[1]) || 4, 10);
  const change = (message.match(/Change requested:\s*(.*)$/i) || [])[1];
  const themes = ["Arrival and old town stroll", "Culture and landmarks", "Local food trail", "Hidden corners and markets", "Nature escape", "Slow morning and shopping", "Day trip nearby", "Sunset viewpoints", "Free day", "Farewell brunch"];
  const dayCards = Array.from({ length: days }, (_, i) =>
    `### Day ${i + 1}: ${themes[i]}\n- **Morning:** Breakfast at a neighbourhood café, then a guided walk.\n- **Afternoon:** Lunch at a family-run spot, followed by a top-rated attraction in ${dest}.\n- **Evening:** Dinner with local specialties and a relaxed night walk.\n`).join("\n");
  return `## Trip Summary
A ${days}-day escape to **${dest}**, balancing landmarks, local food and unhurried time.${change ? `\n\n_Updated for: ${change}_` : ""}

## Flight Information
| Route | Airline | Duration | Est. price |
|---|---|---|---|
| Home → ${dest} | Mock Air | 6h 30m | ₹32,000 |
| ${dest} → Home | Mock Air | 6h 45m | ₹30,000 |

## Hotel Suggestions
| Hotel | Area | Style | Per night |
|---|---|---|---|
| Garden House | Old town | Boutique | ₹6,500 |
| Riverside Inn | Centre | Mid-range | ₹4,200 |
| Hostel Nomad | Station | Budget | ₹1,500 |

## Day-by-Day Itinerary
${dayCards}
## Estimated Budget
| Item | Estimate |
|---|---|
| Flights | ₹62,000 |
| Stay (${days} nights) | ₹${(days * 4200).toLocaleString("en-IN")} |
| Food | ₹${(days * 1800).toLocaleString("en-IN")} |
| Local transport | ₹${(days * 600).toLocaleString("en-IN")} |

## Final Recommendations
- Book flights 6–8 weeks ahead.
- Carry a local SIM or eSIM.
- Keep one afternoon free for wandering.
`;
}

export async function planTrip({ message, threadId = null }) {
  if (USE_MOCK) {
    await sleep(3000);
    if (/simulate error/i.test(message)) throw new Error("Mock error: the planner is unavailable.");
    return {
      threadId: threadId || `mock-${Date.now().toString(36)}`,
      answer: mockAnswer(message),
      flightResults: "", hotelResults: "", trainResults: "", trainData: null, itinerary: "",
    };
  }
  const d = await http("/api/travel", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, thread_id: threadId }),
  });
  return {
    threadId: d.thread_id,
    answer: d.answer,
    flightResults: d.flight_results,
    hotelResults: d.hotel_results,
    trainResults: d.train_results || "",
    trainData: d.train_data || null,
    itinerary: d.itinerary,
  };
}

/* ---------------- getPhoto ---------------- */
const photoCache = new Map();
const MOCK_PHOTOS = { jaipur: "jaipur-tm", goa: "goa-tm", udaipur: "udaipur-tm", varanasi: "varanasi-tm", agra: "agra-tm", kochi: "kochi-tm", amritsar: "amritsar-tm" };

export async function getPhoto(query) {
  const key = (query || "").trim().toLowerCase();
  if (!key) return null;
  if (!photoCache.has(key)) {
    photoCache.set(key, (async () => {
      if (USE_MOCK) {
        await sleep(150);
        const seed = MOCK_PHOTOS[key];
        return seed ? `https://picsum.photos/seed/${seed}/900/700` : null; // null -> gradient fallback
      }
      try { return (await http(`/api/photo?q=${encodeURIComponent(key)}`)).url || null; }
      catch { return null; }
    })());
  }
  return photoCache.get(key);
}

/* ---------------- geocode ---------------- */
const geoCache = new Map();
const MOCK_GEO = {
  jaipur: { lat: 26.9124, lng: 75.7873 }, goa: { lat: 15.2993, lng: 74.124 }, udaipur: { lat: 24.5854, lng: 73.7125 },
  varanasi: { lat: 25.3176, lng: 82.9739 }, agra: { lat: 27.1767, lng: 78.0081 }, kochi: { lat: 9.9312, lng: 76.2673 },
  amritsar: { lat: 31.634, lng: 74.8723 },
};

export async function geocode(place) {
  const key = (place || "").trim().toLowerCase();
  if (!key) return null;
  if (!geoCache.has(key)) {
    geoCache.set(key, (async () => {
      if (USE_MOCK) { await sleep(150); return MOCK_GEO[key] || null; }
      try { return (await http(`/api/geocode?q=${encodeURIComponent(key)}`)) || null; }
      catch { return null; }
    })());
  }
  return geoCache.get(key);
}

/* ---------------- trips ----------------
   Mock mode: localStorage. Real mode: MySQL through /api/trips (scoped by X-Client-Id). */
const CLIENT_KEY = "tripmate_client_id";
function clientId() {
  try {
    let id = localStorage.getItem(CLIENT_KEY);
    if (!id) { id = `c-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`; localStorage.setItem(CLIENT_KEY, id); }
    return id;
  } catch { return "c-anonymous"; }
}
const tripHeaders = () => ({ "Content-Type": "application/json", "X-Client-Id": clientId() });

const TRIPS_KEY = "tripmate_trips";
const read = () => { try { return JSON.parse(localStorage.getItem(TRIPS_KEY)) || []; } catch { return []; } };
const write = (t) => { try { localStorage.setItem(TRIPS_KEY, JSON.stringify(t)); } catch { /* storage full/blocked */ } };

export async function listTrips() {
  if (!USE_MOCK) {
    try { return (await http("/api/trips", { headers: tripHeaders() })) || []; }
    catch { return []; }
  }
  return read().sort((a, b) => b.savedAt - a.savedAt);
}

export async function saveTrip(trip) {
  if (!USE_MOCK) {
    return http("/api/trips", { method: "POST", headers: tripHeaders(), body: JSON.stringify(trip) });
  }
  const trips = read();
  const saved = { ...trip, id: trip.id || `t-${Date.now().toString(36)}`, savedAt: trip.savedAt || Date.now() };
  const i = trips.findIndex((t) => t.id === saved.id);
  if (i >= 0) trips[i] = saved; else trips.push(saved);
  write(trips);
  return saved;
}

export async function deleteTrip(id) {
  if (!USE_MOCK) {
    await http(`/api/trips/${encodeURIComponent(id)}`, { method: "DELETE", headers: tripHeaders() });
    return true;
  }
  write(read().filter((t) => t.id !== id));
  return true;
}

export const IS_MOCK = USE_MOCK;
