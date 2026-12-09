"""Indian Railways train search using the RailRadar API (https://railradar.in/docs).

Free plan = 100 requests / month, so results are cached for 24h and the tool only
calls the API when BOTH origin and destination are known Indian cities.

lookup_trains(query) -> (text, data)
  text : plain-text summary for the LLM agents (and a fallback for the UI)
  data : structured dict used by the frontend to draw train cards (None if no data)
"""
import os
import re
import time

import requests
from dotenv import load_dotenv

load_dotenv()

RAILRADAR_API_KEY = os.getenv("RAILRADAR_API_KEY")
# Used when the request only names a destination (e.g. "trip to Goa").
DEFAULT_ORIGIN_STATION = os.getenv("DEFAULT_ORIGIN_STATION", "BPL")  # BPL = Bhopal Jn

BASE_URL = "https://api.railradar.in/v1/trains/between"
CACHE_TTL = 24 * 60 * 60
MAX_TRAINS = 8
_cache: dict = {}

# City -> main station code. Add more cities here as you need them.
CITY_TO_STATION = {
    "delhi": "NDLS", "new delhi": "NDLS", "mumbai": "CSMT", "bombay": "CSMT",
    "kolkata": "HWH", "calcutta": "HWH", "chennai": "MAS", "bengaluru": "SBC",
    "bangalore": "SBC", "hyderabad": "SC", "secunderabad": "SC", "pune": "PUNE",
    "ahmedabad": "ADI", "jaipur": "JP", "lucknow": "LKO", "bhopal": "BPL",
    "indore": "INDB", "ujjain": "UJN", "nagpur": "NGP", "patna": "PNBE",
    "varanasi": "BSB", "banaras": "BSB", "agra": "AGC", "amritsar": "ASR",
    "chandigarh": "CDG", "goa": "MAO", "madgaon": "MAO", "kochi": "ERS",
    "cochin": "ERS", "thiruvananthapuram": "TVC", "trivandrum": "TVC",
    "mysuru": "MYS", "mysore": "MYS", "jodhpur": "JU", "udaipur": "UDZ",
    "jaisalmer": "JSM", "haridwar": "HW", "dehradun": "DDN", "guwahati": "GHY",
    "bhubaneswar": "BBS", "puri": "PURI", "ranchi": "RNC", "raipur": "R",
    "gwalior": "GWL", "jabalpur": "JBP", "surat": "ST", "vadodara": "BRC",
    "kanpur": "CNB", "prayagraj": "PRYJ", "allahabad": "PRYJ", "gorakhpur": "GKP",
    "visakhapatnam": "VSKP", "coimbatore": "CBE", "madurai": "MDU",
    "mangalore": "MAQ", "jammu": "JAT", "darjeeling": "NJP", "siliguri": "NJP",
    "ayodhya": "AY", "mathura": "MTJ", "kota": "KOTA", "ajmer": "AII",
    "pushkar": "AII", "gaya": "GAYA", "tirupati": "TPTY", "nashik": "NK",
    "aurangabad": "AWB",
}
_CITY_RE = re.compile(
    r"\b(" + "|".join(sorted(map(re.escape, CITY_TO_STATION), key=len, reverse=True)) + r")\b"
)


def parse_route(query: str):
    """Return (origin_code, destination_code) or (None, None) if not an Indian rail trip."""
    q = query.lower()
    origin = dest = None
    mentions = []
    for m in _CITY_RE.finditer(q):
        city = m.group(1)
        before = q[max(0, m.start() - 14):m.start()]
        mentions.append(city)
        if origin is None and re.search(r"\bfrom\s+$", before):
            origin = CITY_TO_STATION[city]
        elif dest is None and re.search(r"\b(to|visit|in|for)\s+$", before):
            dest = CITY_TO_STATION[city]
    if dest is None:
        for city in reversed(mentions):
            if CITY_TO_STATION[city] != origin:
                dest = CITY_TO_STATION[city]
                break
    if dest is None:
        return None, None
    origin = origin or DEFAULT_ORIGIN_STATION
    return (None, None) if origin == dest else (origin, dest)


def _duration(minutes):
    try:
        minutes = int(minutes)
    except (TypeError, ValueError):
        return "n/a"
    return f"{minutes // 60}h {minutes % 60:02d}m"


def _days_text(days):
    if not days:
        return "n/a"
    names = {"mon": "Mon", "tue": "Tue", "wed": "Wed", "thu": "Thu", "fri": "Fri", "sat": "Sat", "sun": "Sun"}
    return "Daily" if len(set(days)) == 7 else ", ".join(names.get(d, d.title()) for d in days)


def _structure(payload: dict, origin: str, dest: str) -> dict:
    """Turn the RailRadar response into a small, stable structure for the UI."""
    f, t = payload.get("from") or {}, payload.get("to") or {}
    trains = []
    for item in (payload.get("trains") or [])[:MAX_TRAINS]:
        tr, a, b = item.get("train") or {}, item.get("from") or {}, item.get("to") or {}
        days = [str(d).lower()[:3] for d in (tr.get("runDays") or [])]
        try:
            next_day = max(int(b.get("day", 1) or 1) - int(a.get("day", 1) or 1), 0)
        except (TypeError, ValueError):
            next_day = 0
        trains.append({
            "number": str(tr.get("number") or ""),
            "name": tr.get("name") or "Train",
            "type": tr.get("type") or "",
            "departure": a.get("departure") or "?",
            "arrival": b.get("arrival") or "?",
            "duration": _duration(item.get("duration")),
            "next_day": next_day,
            "run_days": days,
            "from_code": a.get("code") or f.get("code") or origin,
            "from_name": a.get("name") or f.get("name") or origin,
            "to_code": b.get("code") or t.get("code") or dest,
            "to_name": b.get("name") or t.get("name") or dest,
        })
    return {
        "from": {"code": f.get("code") or origin, "name": f.get("name") or origin},
        "to": {"code": t.get("code") or dest, "name": t.get("name") or dest},
        "count": payload.get("count", len(trains)),
        "trains": trains,
    }


def _to_text(data: dict) -> str:
    f, t, trains = data["from"], data["to"], data["trains"]
    if not trains:
        return f"No direct trains found between {f['name']} and {t['name']}."
    lines = [f"Trains from {f['name']} ({f['code']}) to {t['name']} ({t['code']}): "
             f"{data['count']} found, showing {len(trains)}."]
    for x in trains:
        lines.append(
            f"- {x['number']} {x['name']} ({x['type'] or 'Train'}): departs {x['departure']} from {x['from_name']}, "
            f"arrives {x['arrival']} at {x['to_name']} (+{x['next_day']} day), "
            f"duration {x['duration']}, runs {_days_text(x['run_days'])}"
        )
    return "\n".join(lines)


def lookup_trains(query: str):
    """Return (text, data). ('', None) when this is not an Indian rail route or no API key."""
    if not RAILRADAR_API_KEY:
        return "", None
    origin, dest = parse_route(query)
    if not origin:
        return "", None

    key = (origin, dest)
    hit = _cache.get(key)
    if hit and time.time() - hit[0] < CACHE_TTL:
        return _to_text(hit[1]), hit[1]

    try:
        r = requests.get(
            f"{BASE_URL}/{origin}/{dest}",
            params={"byCity": "true"},
            headers={"Authorization": f"Bearer {RAILRADAR_API_KEY}"},
            timeout=15,
        )
    except requests.RequestException as e:
        print("RailRadar request failed:", e)
        return "Train data is unavailable right now.", None

    if r.status_code != 200:
        print("RailRadar error:", r.status_code, r.text[:200])
        return f"Train data is unavailable right now (RailRadar returned {r.status_code}).", None

    data = _structure((r.json() or {}).get("data") or {}, origin, dest)
    _cache[key] = (time.time(), data)
    return _to_text(data), data


def search_trains(query: str) -> str:
    """Text only (kept for backwards compatibility)."""
    return lookup_trains(query)[0]
