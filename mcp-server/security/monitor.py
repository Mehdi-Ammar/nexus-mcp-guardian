
import time
import sqlite3
from functools import wraps

from ueba.event_logger import log_event, DB_PATH
from ueba.risk_engine import analyze_behavior


def monitor_tool(action_type: str = "read"):

    def decorator(func):

        @wraps(func)
        def wrapper(*args, **kwargs):

            start = time.perf_counter()
            status = "success"

            try:
                result = func(*args, **kwargs)

            except PermissionError:
                status = "blocked"
                raise

            except Exception:
                status = "failed"
                raise

            finally:

                duration = (
                    time.perf_counter() - start
                ) * 1000

                event = log_event(
                    tool_name=func.__name__,
                    action_type=action_type,
                    status=status,
                    risk_score=0,
                    execution_time_ms=round(duration, 3)
                )

                analysis = analyze_behavior(
                    window_seconds=60
                )

                conn = sqlite3.connect(DB_PATH)

                try:
                    conn.execute("""
                        UPDATE mcp_events
                        SET risk_score = ?
                        WHERE event_id = ?
                    """, (
                        analysis["risk_score"],
                        event["event_id"]
                    ))

                    conn.commit()

                finally:
                    conn.close()

                print(
                    f"[GUARDIAN] "
                    f"Tool: {func.__name__} | "
                    f"Status: {status} | "
                    f"Risk: {analysis['risk_score']}/100 | "
                    f"Level: {analysis['risk_level']}"
                )

            return result

        return wrapper

    return decorator
