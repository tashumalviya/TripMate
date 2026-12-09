"""Place name -> lat/lng using OpenStreetMap Nominatim (max 1 request/second, needs a User-Agent)."""
import os
import threading
import time

import requests

USER_AGENT = os.getenv("NOMINATIM_USER_AGENT", "TripMate/1.0 (learning project)")
URL = "https://nominatim.openstreetmap.org/search"
_cache: dict = {}
_lock = threading.Lock()
_last_call = 0.0


def geocode(place: str):
    """Return {'lat': float, 'lng': float} or None."""
    global _last_call
    q = (place or "").strip().lower()
    if not q:
        return None
    if q in _cache:
        return _cache[q]

    with _lock:
        wait = 1.1 - (time.time() - _last_call)
        if wait > 0:
            time.sleep(wait)
        try:
            r = requests.get(
                URL,
                params={"q": q, "format": "json", "limit": 1},
                headers={"User-Agent": USER_AGENT},
                timeout=10,
            )
            _last_call = time.time()
            data = r.json() if r.status_code == 200 else []
        except (requests.RequestException, ValueError) as e:
            print("Nominatim failed:", e)
            return None

    result = {"lat": float(data[0]["lat"]), "lng": float(data[0]["lon"])} if data else None
    _cache[q] = result
    return result
