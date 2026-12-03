
from mcp.server import MCPServer

mcp = MCPServer("National Challenge MCP")


@mcp.tool()
def health_check() -> dict:
    """Check whether the MCP server is operational."""
    return {
        "status": "online",
        "service": "National Challenge MCP",
        "version": "1.0.0"
    }


if __name__ == "__main__":
    mcp.run(transport="streamable-http")
