"""Destination photos.

1. Wikipedia / Wikimedia Commons (no key needed): the lead image of the place's article,
   so "Jaipur" really shows Jaipur.
2. Fallback only when Wikipedia has no usable image: Pexels (PEXELS_API_KEY) then
   Pixabay (PIXABAY_API_KEY). These are keyword searches, so the photo can be generic.

Every photo is downloaded once into static/photos/ and served from there (permanent cache).
"""
import hashlib
import os
import re
import time
import urllib.parse
from pathlib import Path

import requests
from dotenv import load_dotenv

load_dotenv()

PEXELS_API_KEY = os.getenv("PEXELS_API_KEY")
PIXABAY_API_KEY = os.getenv("PIXABAY_API_KEY")
# Wikimedia asks every client to send a descriptive User-Agent.
USER_AGENT = os.getenv("NOMINATIM_USER_AGENT", "TripMate/1.0 (learning project)")

WIKI_SUMMARY = "https://en.wikipedia.org/api/rest_v1/page/summary/"
PEXELS_URL = "https://api.pexels.com/v1/search"
PIXABAY_URL = "https://pixabay.com/api/"
PHOTO_DIR = Path(__file__).resolve().parent.parent / "static" / "photos"

HIT_TTL = 7 * 24 * 60 * 60
MISS_TTL = 10 * 60
_cache: dict = {}

# Words that mean "this is a map / flag / logo, not a photo"
_BAD_IMAGE = re.compile(r"(flag|map|locator|location|seal|emblem|coat_of_arms|logo|symbol)", re.I)


def _name(prefix: str, q: str) -> str:
    return f"{prefix}{hashlib.md5(q.encode('utf-8')).hexdigest()[:16]}.jpg"


def _save(name: str, url: str, headers=None):
    # Image servers (Pixabay, Wikimedia) often reject requests without a User-Agent.
    hdrs = {"User-Agent": USER_AGENT}
    if headers:
        hdrs.update(headers)

    img = requests.get(url, headers=hdrs, timeout=20)
    if img.status_code != 200 or not img.content:
        print("PHOTO SAVE FAILED:", img.status_code, url)
        return None
    PHOTO_DIR.mkdir(parents=True, exist_ok=True)
    (PHOTO_DIR / name).write_bytes(img.content)
    return f"/static/photos/{name}"


def _wikipedia(q: str):
    name = _name("w-", q)
    if (PHOTO_DIR / name).exists():
        return {"url": f"/static/photos/{name}", "photographer": None}

    title = urllib.parse.quote(q.strip().title().replace(" ", "_"))
    headers = {"User-Agent": USER_AGENT}
    r = requests.get(WIKI_SUMMARY + title, params={"redirect": "true"}, headers=headers, timeout=10)
    if r.status_code != 200:
        print("Wikipedia summary error:", r.status_code, q)
        return None
    data = r.json()
    if data.get("type") == "disambiguation":
        print("Wikipedia: disambiguation page for", q)
        return None

    src = (data.get("thumbnail") or {}).get("source") or (data.get("originalimage") or {}).get("source")
    if not src or src.lower().endswith(".svg") or _BAD_IMAGE.search(src.rsplit("/", 1)[-1]):
        print("Wikipedia: no usable image for", q, "->", src)
        return None
    # The summary thumbnail is small (~320px); ask Wikimedia for a bigger version of the same image.
    # NOTE: Wikimedia only allows standard thumbnail sizes (960 is allowed, 1000 is not).
    src = re.sub(r"/(\d+)px-", "/960px-", src)

    url = _save(name, src, headers)
    return {"url": url, "photographer": None} if url else None


def _pexels(q: str):
    r = requests.get(
        PEXELS_URL,
        params={"query": f"{q} travel", "per_page": 1, "orientation": "landscape"},
        headers={"Authorization": PEXELS_API_KEY},
        timeout=10,
    )
    if r.status_code != 200:
        print("Pexels error:", r.status_code, r.text[:150])
        return None
    photos = r.json().get("photos") or []
    if not photos:
        return None
    return {"url": photos[0]["src"]["large"], "photographer": photos[0].get("photographer")}


def _pixabay(q: str):
    name = _name("", q)               # same file names as the earlier version
    if (PHOTO_DIR / name).exists():
        return {"url": f"/static/photos/{name}", "photographer": None}

    r = requests.get(
        PIXABAY_URL,
        params={
            "key": PIXABAY_API_KEY, "q": q[:100], "image_type": "photo",
            "orientation": "horizontal", "safesearch": "true", "per_page": 3,
        },
        timeout=10,
    )
    if r.status_code != 200:
        print("Pixabay error:", r.status_code, r.text[:150])
        return None
    hits = r.json().get("hits") or []
    if not hits:
        print("Pixabay: no hits for", q)
        return None

    # Try each hit until one downloads (some URLs can fail).
    for hit in hits:
        for key in ("largeImageURL", "webformatURL"):
            img_url = hit.get(key)
            if not img_url:
                continue
            url = _save(name, img_url)
            if url:
                return {"url": url, "photographer": hit.get("user")}
    return None


# Words that end the place name in a sentence like "kedarnath 7 day trip under 7000"
_STOP_WORDS = {
    "trip", "tour", "tours", "travel", "visit", "plan", "itinerary", "package",
    "day", "days", "night", "nights", "din", "raat",
    "under", "below", "within", "budget", "around", "for", "with", "in", "on",
    "from", "by", "via", "at", "of", "and", "cheap", "best", "family", "solo",
    "couple", "friends", "weekend", "rs", "inr", "rupees", "people", "persons",
}
_LEADING_FILLER = re.compile(
    r"^(i\s+want\s+to\s+(go|visit)|plan\s+(a|an|my)?|show\s+me|give\s+me|"
    r"suggest|a|an|the|my|me)\s+", re.I)


def _place_candidates(text: str):
    """Turn a trip sentence into a list of place-name guesses, best guess first.

    "kedarnath 7 day trip under 7000"      -> ["kedarnath"]
    "delhi to manali 5 days"               -> ["manali"]
    "plan a trip to goa under 10000"       -> ["goa"]
    """
    t = re.sub(r"[^\w\s]", " ", (text or "").lower())
    t = re.sub(r"\s+", " ", t).strip()
    if not t:
        return []

    # "from X to Y" / "X to Y" / "trip to Y" -> keep what comes after the last " to "
    if " to " in f" {t} ":
        t = f" {t} ".rsplit(" to ", 1)[1].strip()
    else:
        t = re.sub(r"\bfrom\s+\w+(\s+\w+)?", " ", t).strip()

    for _ in range(3):
        t = _LEADING_FILLER.sub("", t).strip()

    words = []
    for w in t.split():
        if w in _STOP_WORDS or w.isdigit() or re.fullmatch(r"\d+\w*", w):
            if words:
                break
            continue
        words.append(w)

    candidates = []
    if words:
        candidates.append(" ".join(words))           # "rishikesh haridwar"
        if len(words) > 2:
            candidates.append(" ".join(words[:2]))   # first two words
        if len(words) > 1:
            candidates.append(words[0])              # first word only
    original = re.sub(r"\s+", " ", (text or "").strip().lower())
    if original not in candidates:
        candidates.append(original)                  # last resort: the raw text
    return candidates


def get_photo(query: str):
    """Return {'url': str | None, 'photographer': str | None}."""
    q = (query or "").strip().lower()
    empty = {"url": None, "photographer": None}
    if not q:
        return empty

    hit = _cache.get(q)
    if hit and time.time() < hit[0]:
        return hit[1]

    result, ttl = empty, MISS_TTL
    providers = [_wikipedia]
    if PEXELS_API_KEY:
        providers.append(_pexels)
    if PIXABAY_API_KEY:
        providers.append(_pixabay)

    candidates = _place_candidates(q)
    print("PHOTO DEBUG providers:", [p.__name__ for p in providers], "candidates:", candidates)

    done = False
    for cand in candidates:
        for provider in providers:
            try:
                found = provider(cand)
                print("PHOTO DEBUG", provider.__name__, cand, "->", found)
            except (requests.RequestException, ValueError, KeyError) as e:
                print(f"Photo provider {provider.__name__} failed:", e)
                continue
            if found and found.get("url"):
                result, ttl = found, HIT_TTL
                done = True
                break
        if done:
            break

    _cache[q] = (time.time() + ttl, result)
    return result