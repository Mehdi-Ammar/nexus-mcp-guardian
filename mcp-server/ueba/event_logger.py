
import sqlite3
import uuid
from pathlib import Path
from datetime import datetime, timezone

DB_PATH = Path(__file__).resolve().parent / "guardian.db"


def init_db():

    conn = sqlite3.connect(DB_PATH)

    try:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS mcp_events (
                event_id TEXT PRIMARY KEY,
                timestamp TEXT NOT NULL,
                tool_name TEXT NOT NULL,
                action_type TEXT NOT NULL,
                status TEXT NOT NULL,
                risk_score INTEGER NOT NULL,
                execution_time_ms REAL
            )
        """)

        conn.commit()

    finally:
        conn.close()


def log_event(
    tool_name: str,
    action_type: str,
    status: str,
    risk_score: int = 0,
    execution_time_ms: float = 0
):

    event = {
        "event_id": str(uuid.uuid4()),
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "tool_name": tool_name,
        "action_type": action_type,
        "status": status,
        "risk_score": risk_score,
        "execution_time_ms": execution_time_ms
    }

    conn = sqlite3.connect(DB_PATH)

    try:
        conn.execute("""
            INSERT INTO mcp_events (
                event_id,
                timestamp,
                tool_name,
                action_type,
                status,
                risk_score,
                execution_time_ms
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, tuple(event.values()))

        conn.commit()

    finally:
        conn.close()

    return event


if __name__ == "__main__":

    init_db()

    event = log_event(
        tool_name="health_check",
        action_type="read",
        status="success"
    )

    print(event)
