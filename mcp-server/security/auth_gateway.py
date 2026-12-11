
import hmac
import os
from pathlib import Path

from dotenv import load_dotenv
from starlette.responses import JSONResponse

from ueba.event_logger import log_event

load_dotenv(Path(__file__).resolve().parents[1] / ".env")


class GuardianAuthGateway:

    def __init__(self, app):
        self.app = app
        self.token = os.getenv("MCP_ACCESS_TOKEN", "").strip()

        if len(self.token) < 32:
            raise RuntimeError("MCP_ACCESS_TOKEN is missing or too short.")

    async def __call__(self, scope, receive, send):

        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        headers = [
            value
            for name, value in scope.get("headers", [])
            if name.lower() == b"authorization"
        ]

        expected = f"Bearer {self.token}".encode("utf-8")

        authorized = (
            len(headers) == 1
            and hmac.compare_digest(headers[0], expected)
        )

        if not authorized:

            print("[GUARDIAN AUTH] Unauthorized request blocked")

            try:
                log_event(
                    tool_name="mcp_authentication",
                    action_type="read",
                    status="blocked",
                    risk_score=60,
                    execution_time_ms=0
                )
            except Exception as exc:
                print("[GUARDIAN AUTH] Logging error:", type(exc).__name__)

            response = JSONResponse(
                status_code=401,
                content={
                    "error": "unauthorized",
                    "message": "Valid MCP access token required"
                },
                headers={
                    "WWW-Authenticate": "Bearer",
                    "Cache-Control": "no-store"
                }
            )

            await response(scope, receive, send)
            return

        await self.app(scope, receive, send)
