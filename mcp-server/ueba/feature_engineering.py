
import sqlite3
from datetime import datetime, timezone, timedelta

from ueba.event_logger import DB_PATH


def extract_features(window_seconds: int = 60) -> dict:

    since = (
        datetime.now(timezone.utc)
        - timedelta(seconds=window_seconds)
    ).isoformat()

    conn = sqlite3.connect(DB_PATH)

    try:
        conn.row_factory = sqlite3.Row

        events = conn.execute("""
            SELECT *
            FROM mcp_events
            WHERE timestamp >= ?
        """, (since,)).fetchall()

    finally:
        conn.close()

    total_requests = len(events)

    successful_requests = sum(
        1 for event in events
        if event["status"] == "success"
    )

    failed_requests = sum(
        1 for event in events
        if event["status"] == "failed"
    )

    blocked_requests = sum(
        1 for event in events
        if event["status"] == "blocked"
    )

    write_requests = sum(
        1 for event in events
        if event["action_type"] == "write"
    )

    unique_tools = len({
        event["tool_name"]
        for event in events
    })

    failure_rate = (
        failed_requests / total_requests
        if total_requests > 0 else 0
    )

    return {
        "window_seconds": window_seconds,
        "total_requests": total_requests,
        "successful_requests": successful_requests,
        "failed_requests": failed_requests,
        "blocked_requests": blocked_requests,
        "write_requests": write_requests,
        "unique_tools": unique_tools,
        "failure_rate": round(failure_rate, 3)
    }


if __name__ == "__main__":

    print(extract_features(window_seconds=3600))
