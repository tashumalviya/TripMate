from contextlib import asynccontextmanager
from pathlib import Path
import traceback
import uvicorn

from fastapi import Body, FastAPI, Header, Request
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel

from backend import run_travel_agent
from db import init_trips_table, list_trips, upsert_trip, delete_trip
from tools.photo_tool import get_photo
from tools.geocode_tool import geocode

BASE_DIR = Path(__file__).resolve().parent


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_trips_table()   # creates the `trips` table in MySQL if missing
    yield


app = FastAPI(
    title="TripMate AI",
    description="LangGraph Multi-Agent Travel Planner with FastAPI + React frontend",
    version="2.0.0",
    lifespan=lifespan,
)

app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")

templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))


class TravelRequest(BaseModel):
    message: str
    thread_id: str | None = None


def _error(status: int, message: str):
    return JSONResponse(status_code=status, content={"success": False, "error": message})


@app.get("/", response_class=HTMLResponse)
async def home(request: Request):
    return templates.TemplateResponse(request=request, name="index.html", context={})


# NOTE: these are plain `def` (not `async def`) so FastAPI runs them in a thread pool
# and a slow travel request never blocks photo / map / trips requests.

@app.post("/api/travel")
def travel_planner(request_data: TravelRequest):
    try:
        user_message = request_data.message.strip()

        if not user_message:
            return _error(400, "Message cannot be empty.")

        result = run_travel_agent(
            user_input=user_message,
            thread_id=request_data.thread_id,
        )

        return JSONResponse(
            content={
                "success": True,
                "thread_id": result["thread_id"],
                "answer": result["answer"],
                "flight_results": result["flight_results"],
                "train_results": result["train_results"],
                "train_data": result["train_data"],
                "hotel_results": result["hotel_results"],
                "itinerary": result["itinerary"],
                "llm_calls": result["llm_calls"],
            }
        )

    except Exception as e:
        print("ERROR:", e)
        traceback.print_exc()
        return _error(500, str(e))


@app.get("/api/photo")
def photo(q: str = ""):
    return get_photo(q)


@app.get("/api/geocode")
def geocode_place(q: str = ""):
    return JSONResponse(content=geocode(q))   # {"lat":..,"lng":..} or null


# ---- Saved trips (per browser, identified by the X-Client-Id header) ----

@app.get("/api/trips")
def trips_list(x_client_id: str = Header(default="")):
    if not x_client_id:
        return _error(400, "Missing X-Client-Id header.")
    return list_trips(x_client_id[:64])


@app.post("/api/trips")
def trips_save(trip: dict = Body(...), x_client_id: str = Header(default="")):
    if not x_client_id:
        return _error(400, "Missing X-Client-Id header.")
    return upsert_trip(x_client_id[:64], trip)


@app.delete("/api/trips/{trip_id}")
def trips_delete(trip_id: str, x_client_id: str = Header(default="")):
    if not x_client_id:
        return _error(400, "Missing X-Client-Id header.")
    return {"deleted": delete_trip(x_client_id[:64], trip_id)}


@app.get("/health")
async def health_check():
    return {"status": "ok", "message": "AI Travel Planner API is running"}


@app.get("/favicon.ico")
async def favicon():
    return JSONResponse(content={})


if __name__ == "__main__":
    uvicorn.run("app:app", host="127.0.0.1", port=8000, reload=True)
