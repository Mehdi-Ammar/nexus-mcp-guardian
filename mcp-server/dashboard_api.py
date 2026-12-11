
import sqlite3
from contextlib import closing

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware

from ueba.event_logger import DB_PATH, init_db
from ueba.risk_engine import analyze_behavior


app = FastAPI(
    title="Nexus Guardian Monitoring API",
    version="1.0.0"
)

init_db()


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ],
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["*"]
)


@app.get("/api/health")
def health():

    return {
        "status": "online",
        "service": "Nexus Guardian API"
    }


@app.get("/api/events")
def get_events(
    limit: int = Query(default=100, ge=1, le=500)
):

    with closing(sqlite3.connect(DB_PATH)) as conn:

        conn.row_factory = sqlite3.Row

        rows = conn.execute("""
            SELECT *
            FROM mcp_events
            ORDER BY timestamp DESC
            LIMIT ?
        """, (limit,)).fetchall()

        return [dict(row) for row in rows]


@app.get("/api/risk")
def get_risk():

    return analyze_behavior(window_seconds=60)


@app.get("/api/stats")
def get_stats():

    with closing(sqlite3.connect(DB_PATH)) as conn:

        total = conn.execute("""
            SELECT COUNT(*) FROM mcp_events
        """).fetchone()[0]

        success = conn.execute("""
            SELECT COUNT(*) FROM mcp_events
            WHERE status = 'success'
        """).fetchone()[0]

        failed = conn.execute("""
            SELECT COUNT(*) FROM mcp_events
            WHERE status = 'failed'
        """).fetchone()[0]

        blocked = conn.execute("""
            SELECT COUNT(*) FROM mcp_events
            WHERE status = 'blocked'
        """).fetchone()[0]

        alerts = conn.execute("""
            SELECT COUNT(*) FROM mcp_events
            WHERE risk_score >= 30
               OR status = 'blocked'
        """).fetchone()[0]

    return {
        "total_requests": total,
        "successful_requests": success,
        "failed_requests": failed,
        "blocked_requests": blocked,
        "alert_events": alerts
    }


@app.get("/api/alerts")
def get_alerts(
    limit: int = Query(default=100, ge=1, le=500)
):

    with closing(sqlite3.connect(DB_PATH)) as conn:

        conn.row_factory = sqlite3.Row

        rows = conn.execute("""
            SELECT *
            FROM mcp_events
            WHERE risk_score >= 30
               OR status = 'blocked'
            ORDER BY timestamp DESC
            LIMIT ?
        """, (limit,)).fetchall()

        return [dict(row) for row in rows]
