"""MySQL helpers: connection parsing + the `trips` table used by Saved Trips."""
import json
import os
import time
import urllib.parse
import uuid

import pymysql
from dotenv import load_dotenv
from pymysql.cursors import DictCursor

load_dotenv()


def get_database_url() -> str:
    url = os.getenv("DATABASE_URL")
    if not url:
        raise ValueError(
            "DATABASE_URL is missing. Add it to .env, e.g. "
            "mysql://root:password@localhost:3306/travel_db"
        )
    return url


def conn_params(url: str | None = None) -> dict:
    p = urllib.parse.urlparse(url or get_database_url())
    return {
        "host": p.hostname or "localhost",
        "port": p.port or 3306,
        "user": urllib.parse.unquote(p.username or ""),
        "password": urllib.parse.unquote(p.password or ""),
        "database": (p.path or "/")[1:] or None,
        "charset": "utf8mb4",
    }


def get_connection(cursorclass=DictCursor):
    return pymysql.connect(**conn_params(), autocommit=True, cursorclass=cursorclass)


def init_trips_table():
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS trips (
                    id         VARCHAR(64) NOT NULL,
                    client_id  VARCHAR(64) NOT NULL,
                    saved_at   BIGINT      NOT NULL,
                    data       LONGTEXT    NOT NULL,
                    PRIMARY KEY (client_id, id),
                    KEY idx_client_saved (client_id, saved_at)
                ) CHARACTER SET utf8mb4
                """
            )
    finally:
        conn.close()


def list_trips(client_id: str) -> list[dict]:
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT data FROM trips WHERE client_id=%s ORDER BY saved_at DESC LIMIT 200",
                (client_id,),
            )
            return [json.loads(row["data"]) for row in cur.fetchall()]
    finally:
        conn.close()


def upsert_trip(client_id: str, trip: dict) -> dict:
    trip = dict(trip)
    trip["id"] = str(trip.get("id") or f"t-{uuid.uuid4().hex[:12]}")[:64]
    trip["savedAt"] = int(trip.get("savedAt") or time.time() * 1000)
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO trips (id, client_id, saved_at, data) VALUES (%s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE saved_at=VALUES(saved_at), data=VALUES(data)
                """,
                (trip["id"], client_id, trip["savedAt"], json.dumps(trip, ensure_ascii=False)),
            )
    finally:
        conn.close()
    return trip


def delete_trip(client_id: str, trip_id: str) -> bool:
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            return cur.execute("DELETE FROM trips WHERE client_id=%s AND id=%s", (client_id, trip_id)) > 0
    finally:
        conn.close()
