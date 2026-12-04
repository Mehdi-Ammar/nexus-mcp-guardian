
import asyncio
import os
import time
import traceback
from pathlib import Path

import httpx2
from dotenv import load_dotenv
from mcp import ClientSession
from mcp.client.streamable_http import streamable_http_client

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

URL = "http://127.0.0.1:8000/mcp"
TOKEN = os.getenv("MCP_ACCESS_TOKEN")


async def main():

    if not TOKEN:
        raise RuntimeError("MCP access token missing")

    headers = {
        "Authorization": f"Bearer {TOKEN}"
    }

    successful = 0
    rejected = 0
    errors = 0

    async with httpx2.AsyncClient(
        headers=headers,
        timeout=30.0
    ) as http_client:

        async with streamable_http_client(
            URL,
            http_client=http_client
        ) as (read, write):

            async with ClientSession(read, write) as session:

                await session.initialize()

                print("\n=== GUARDIAN RATE LIMIT TEST ===\n")

                start = time.monotonic()

                for i in range(25):

                    try:
                        result = await session.call_tool(
                            "search_innovations",
                            arguments={
                                "query": "",
                                "year": 2041,
                                "category": "invention",
                                "limit": 1
                            }
                        )

                        if hasattr(result, "is_error"):
                            is_error = result.is_error

                        elif hasattr(result, "isError"):
                            is_error = result.isError

                        else:
                            raise AttributeError(
                                "Unknown response format: "
                                f"{type(result).__name__}"
                            )

                        if is_error:
                            rejected += 1
                            print(f"Request {i+1}: REJECTED")

                        else:
                            successful += 1
                            print(f"Request {i+1}: SUCCESS")

                    except Exception as exc:
                        errors += 1

                        print(f"Request {i+1}: ERROR")
                        print(f"{type(exc).__name__}: {exc}")

                        traceback.print_exc()
                        break

                elapsed = time.monotonic() - start

                print("\n=== TEST RESULTS ===")
                print(f"Successful: {successful}")
                print(f"Rejected: {rejected}")
                print(f"Execution errors: {errors}")
                print(f"Duration: {elapsed:.2f} seconds")


if __name__ == "__main__":
    asyncio.run(main())
