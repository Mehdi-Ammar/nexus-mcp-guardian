
import uvicorn

from mcp.server import MCPServer

from ueba.event_logger import init_db
from ueba.risk_engine import analyze_behavior

from security.monitor import monitor_tool
from security.auth_gateway import GuardianAuthGateway

from tools.museum_tools import register_museum_tools


init_db()

mcp = MCPServer("Nexus MCP Guardian")

register_museum_tools(mcp)


@mcp.tool()
@monitor_tool(action_type="read")
def health_check() -> dict:
    """Check whether the MCP server is operational."""

    return {
        "status": "online",
        "service": "Nexus MCP Guardian",
        "version": "1.1.0"
    }


@mcp.tool()
@monitor_tool(action_type="read")
def get_security_status() -> dict:
    """
    Retrieve the current Guardian behavioral risk
    score and security activity over the last 60 seconds.
    """

    return analyze_behavior(window_seconds=60)


# Protect the MCP application with authentication
app = GuardianAuthGateway(
    mcp.streamable_http_app()
)


if __name__ == "__main__":
    uvicorn.run(
        app,
        host="127.0.0.1",
        port=8000
    )
