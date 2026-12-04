
from mcp.server import MCPServer

from ueba.event_logger import init_db
from ueba.risk_engine import analyze_behavior
from security.monitor import monitor_tool

from tools.museum_tools import register_museum_tools

mcp = MCPServer("Nexus MCP Guardian")
register_museum_tools(mcp)


init_db()


@mcp.tool()
@monitor_tool(action_type="read")
def health_check() -> dict:
    """Check whether the MCP server is operational."""

    return {
        "status": "online",
        "service": "Nexus MCP Guardian",
        "version": "1.0.0"
    }


@mcp.tool()
@monitor_tool(action_type="read")
def get_security_status() -> dict:
    """
    Retrieve the current Guardian behavioral risk
    score and security activity over the last 60 seconds.
    """

    return analyze_behavior(window_seconds=60)


if __name__ == "__main__":
    mcp.run(transport="streamable-http")
