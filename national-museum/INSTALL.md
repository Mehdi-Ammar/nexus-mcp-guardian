# Nexus MCP Guardian + Mémoires 2046

Integration patch based on RayenMrad/nuit_de_l-info, master, commit 3e6365d0a21a021dd8dab8f07b44933775dff999. No upstream files have been changed remotely. Keep both repositories separate. Obtain national team consent and merge the museum-side changes before submission.

## Museum
Copy contents of `national-museum/` into the national repository root (including the updated Vite config). In `src/App.tsx` add `import GuardianTour from "./components/GuardianTour";` and insert `<GuardianTour />` immediately after the closing `</header>`. The tour panel displays ordered exhibit descriptions from the same museum JSON used by the 3D website.

Add `.env.museum` and `*.db` to the national repository .gitignore. Copy `.env.museum.example` to `.env.museum`, and set a random key (generate with `python -c "import secrets; print(secrets.token_urlsafe(32))"`). Do not commit it.

In museum root, run `python -m pip install -r requirements-museum.txt` then `python -m uvicorn museum_api:app --host 127.0.0.1 --port 8002`. In another terminal run `npm ci` then `npm run dev -- --port 5173 --strictPort`. Check http://localhost:5173/api/innovations?year=2041 and http://127.0.0.1:8002/docs.

## Guardian
Copy the contents of `guardian/mcp-server/` into existing `mcp-server/`. Ensure `services/__init__.py` and `tools/__init__.py` exist. Add settings from `.env.integration.example` to existing `.env`, using the same key as museum. Keep `.env` and all SQLite databases out of Git. Install `httpx python-dotenv` in Guardian virtual environment. In existing `server.py` add `from tools.museum_tools import register_museum_tools` and call `register_museum_tools(mcp)` after constructing `mcp` and before running the server. Do not replace existing server, logger, monitoring API or dashboard.

Run existing MCP server on 8000 and monitoring API on 8001. Dashboard remains on 3000. In Inspector use Streamable HTTP `http://127.0.0.1:8000/mcp`, connect and list tools. Call `list_exhibitions`, `search_innovations` with year 2041, then `get_innovation_details` with a returned item ID. The catalog is not a mock: museum_api reads src/data/museum.json each request.

## Write demo
Call `prepare_guided_tour` with a title and 1–12 real distinct exhibit IDs. Copy the returned approval_id. Attempt `create_guided_tour` before approval (must be denied and logged). In a separate local terminal in Guardian mcp-server, run `python -m services.tour_approval APPROVAL_ID`. Review exact payload and type APPROVE. Call `create_guided_tour` with same title, ordered IDs and approval ID. Open returned visit_url in museum. Reload and verify the tour persists. Repeat same approval ID; it must be rejected. If a write fails after consuming approval, prepare a fresh approval rather than retrying blindly. Use the dashboard to see blocked and successful operations.

## Security scope
Local demonstration only: museum writes require a shared service key, reads are public, saved tours have opaque bearer links and should contain no personal data. Approval is local operator-only, payload-bound, expires after 10 minutes, single use. Global in-process rate limiter allows 20 museum tool attempts per rolling minute. Restart resets it; not per-user. No arbitrary URL/path tool is exposed. Returned exhibit text is untrusted; tool descriptions say so; this is not comprehensive prompt-injection defense. MCP transport itself is not authenticated by this patch; do not expose it or the monitoring API publicly. To deploy safely add authenticated HTTPS gateway for MCP, identity-scoped authorization and rate limits, and protected dashboard. For serving museum only, `npm run build` then restart museum_api (serves dist if present); deploy behind HTTPS with persistent SQLite storage and secret environment config. Build/runtime on full national repository not verified here. Set MUSEUM_PUBLIC_URL to actual deployed museum origin. Do not claim online deployment until tested.

## Client configuration
Inspector: Streamable HTTP, URL above. For clients that accept an MCP JSON config with HTTP transport (e.g. Cursor), use `{"mcpServers":{"nexus-guardian":{"url":"http://127.0.0.1:8000/mcp"}}}`. Client schema may vary. Do not put museum service key in AI client config. 

## Validation
`python tests/test_integration.py` from extracted patch root exercises catalog, authorization, tour persistence, approval binding/replay against a small isolated schema fixture. It does not test MCP wire protocol or frontend. Run full live demo as above. Existing Guardian behavioral engine is rule based, not trained ML.
