# Nexus MCP Guardian

**Secure Model Context Protocol integration with UEBA-inspired behavioral monitoring.**

Developed for the **Cyberg – IA qu’à demander** challenge during La Nuit de l'Info 2026, Nexus MCP Guardian is a cybersecurity prototype that connects MCP clients to **Mémoires 2046**, an interactive museum exploring historical achievements and imagined future innovations from 2006 to 2046.

The project combines functional museum tools with authentication, access controls, human approval and a live SOC-style monitoring dashboard. Its goal is to make AI-driven tool execution secure, observable and accountable.

## Architecture

```mermaid
flowchart LR
    C[MCP client] <-->|Streamable HTTP / Bearer token| G[Guardian MCP server]
    G --> P[Validation and rate limiting]
    P --> T[Museum tools]
    O[Human operator CLI] --> A[(Approval database)]
    A --> T
    T <-->|REST API / write key| M[Museum FastAPI service]
    M --> J[Exhibit catalog JSON]
    M --> S[(Saved tours)]
    W[React / Vite 3D museum] <-->|REST API| M
    G --> L[(SQLite security events)]
    T --> L
    L --> R[Rule-based risk engine]
    L --> B[Monitoring API]
    R --> B
    B --> D[Next.js SOC dashboard]
```

## Key features

- **Authenticated MCP access:** shared bearer-token authentication rejects missing or invalid credentials with HTTP 401 and records blocked access attempts.
- **Real museum integration:** five museum-related tools expose actual exhibit data and personalized tour creation.
- **Input validation:** exhibit identifier format, text length, year range, category filters and tour contents are checked.
- **Rate limiting:** a shared, in-memory sliding-window limit of 20 museum tool calls per 60 seconds.
- **Human-in-the-loop authorization:** a local operator must approve sensitive tour creation requests separately from the MCP client.
- **Replay protection:** approvals expire after 10 minutes, are bound to the exact title and ordered exhibit identifiers, and can be consumed only once.
- **Behavioral monitoring:** rule-based, UEBA-inspired scoring over a rolling 60-second window.
- **Security audit trail:** SQLite event records track tool name, operation type, outcome, risk score and execution duration.
- **SOC-style dashboard:** overview, risk timeline, severity distribution, investigation and security alerts.
- **Prompt injection precautions:** tool descriptions identify returned museum content as untrusted data, while write authorization is enforced outside the AI client.

## MCP tools

| Tool | Operation | Description |
| --- | --- | --- |
| `health_check` | Read | Check MCP server availability. |
| `get_security_status` | Read | Retrieve the current behavioral score, risk level and detection reasons. |
| `list_exhibitions` | Read | List museum rooms, years and exhibit identifiers. |
| `search_innovations` | Read | Search the museum catalog using text, year and category filters. |
| `get_innovation_details` | Read | Retrieve exhibit history, context, feasibility and other details. |
| `prepare_guided_tour` | Preparation | Validate a proposed tour and issue a pending approval ID. Does not publish a museum tour. |
| `create_guided_tour` | Write | Consume a valid operator approval, save a tour and return its visitor URL. |

The catalog distinguishes historical content, future projections and fiction.

## Technology stack

| Component | Technology |
| --- | --- |
| MCP server | Python, MCP SDK 2.3.0, Starlette, Uvicorn |
| REST services | FastAPI, HTTPX |
| Security and persistence | Python, SQLite, rule-based behavioral analysis |
| SOC dashboard | Next.js, React, TypeScript, Tailwind CSS, GSAP |
| Museum website | React, Vite, Three.js / React Three Fiber |
| Testing | MCP Inspector, Python MCP client, HTTPX2 |

## Repository structure

```text
nexus-mcp-guardian/
├── mcp-server/
│   ├── security/       # Authentication and tool monitoring
│   ├── services/       # Museum HTTP client and operator approval
│   ├── tools/          # Museum MCP tools
│   ├── ueba/           # Logging, features and risk scoring
│   ├── tests/          # Security and behavioral tests
│   ├── dashboard_api.py
│   ├── requirements.txt
│   └── server.py
├── frontend/           # Guardian SOC dashboard
├── national-museum/    # Integrated Mémoires 2046 website and API
│   ├── src/
│   ├── museum_api.py
│   └── requirements-museum.txt
└── README.md
```

## Local installation

The following commands target Windows PowerShell, the environment used during development. Use Python 3.12, Node.js 22 LTS (or a compatible newer version), npm and Git. The Python dependency snapshot includes Windows-specific `pywin32`; other operating systems may require adjustments.

### 1. Clone the project

```powershell
git clone --branch feature/mcp-security https://github.com/Mehdi-Ammar/nexus-mcp-guardian.git
cd nexus-mcp-guardian
```

The full implementation is on `feature/mcp-security` at the time of writing. Once merged, the default branch can be cloned normally.

### 2. Install Guardian dependencies

```powershell
cd mcp-server
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
cd ..
```

### 3. Install museum dependencies

```powershell
cd national-museum
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-museum.txt
npm ci
cd ..
```

### 4. Install dashboard dependencies

```powershell
cd frontend
npm ci
cd ..
```

If a frontend lockfile is unavailable, use `npm install` in that directory instead.

### 5. Configure secrets

From the repository root, generate two independent random secrets:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48)); print(secrets.token_urlsafe(48))"
```

Create `mcp-server/.env`:

```dotenv
WEBSITE_API_URL=http://127.0.0.1:8002
WEBSITE_API_KEY=REPLACE_WITH_MUSEUM_SECRET
MUSEUM_PUBLIC_URL=http://localhost:5173
MCP_ACCESS_TOKEN=REPLACE_WITH_DIFFERENT_MCP_SECRET
```

Create `national-museum/.env.museum`:

```dotenv
MUSEUM_WRITE_KEY=REPLACE_WITH_MUSEUM_SECRET
```

The `WEBSITE_API_KEY` and `MUSEUM_WRITE_KEY` values must match. The MCP access token must be different and at least 32 characters long. Never commit these files or share real tokens in screenshots, logs or client configuration exports.

### 6. Start the services

Open five separate terminals from the repository root. Keep each service running.

**Terminal 1 — Museum API**

```powershell
cd national-museum
.\.venv\Scripts\python.exe -m uvicorn museum_api:app --host 127.0.0.1 --port 8002
```

**Terminal 2 — Museum website**

```powershell
cd national-museum
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

**Terminal 3 — Guardian MCP server**

```powershell
cd mcp-server
.\.venv\Scripts\python.exe server.py
```

**Terminal 4 — Monitoring API**

```powershell
cd mcp-server
.\.venv\Scripts\python.exe -m uvicorn dashboard_api:app --host 127.0.0.1 --port 8001
```

**Terminal 5 — SOC dashboard**

```powershell
cd frontend
npx next dev --webpack --hostname 127.0.0.1 --port 3000
```

| Service | Local endpoint |
| --- | --- |
| MCP server | `http://127.0.0.1:8000/mcp` |
| Monitoring API docs | http://127.0.0.1:8001/docs |
| Museum API docs | http://127.0.0.1:8002/docs |
| SOC dashboard | http://localhost:3000/dashboard |
| Museum website | http://localhost:5173 |

## Connecting an MCP client

### MCP Inspector (verified)

Start Inspector in a separate terminal:

```powershell
npx -y @modelcontextprotocol/inspector
```

Open the URL printed by Inspector and configure:

- Transport: **Streamable HTTP**
- Server URL: `http://127.0.0.1:8000/mcp`
- Custom header key: `Authorization`
- Custom header value: `Bearer YOUR_MCP_ACCESS_TOKEN`

Replace the placeholder with the configured token. Connect, list the tools and execute `health_check`. Do not open the MCP endpoint directly in a normal browser to test the authenticated session.

### Example client configuration

For clients supporting a `mcpServers` configuration and custom HTTP headers, the following illustrates the connection settings. Configuration formats and secure secret interpolation vary between clients; adapt them to your client's documented format. Full Copilot/ChatGPT integration has not been verified in the recorded demo.

```json
{
  "mcpServers": {
    "nexus-guardian": {
      "type": "http",
      "url": "http://127.0.0.1:8000/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_MCP_ACCESS_TOKEN"
      }
    }
  }
}
```

Keep the real credential in a local secret store or private client configuration, never in a shared repository.

## Demonstration: museum search and secure tour creation

### 1. Search the museum

Call `search_innovations` with:

```json
{
  "query": "",
  "year": 2041,
  "category": "invention",
  "limit": 10
}
```

The demonstrated result includes `2041-invention`, *L'habitat imprimé en régolithe*, classified as a future projection.

### 2. Prepare a tour

Call `prepare_guided_tour` with:

```json
{
  "title": "Voyage vers le futur",
  "item_ids": ["2041-invention", "2046-invention"]
}
```

The server returns an `approval_id`, a 600-second expiration interval and a `pending_operator_approval` status.

### 3. Demonstrate authorization enforcement

Call `create_guided_tour` with the same title, ordered exhibit IDs and returned approval ID **before** approving it. The operation should be blocked and recorded in Guardian.

### 4. Approve as a human operator

From the `mcp-server` directory:

```powershell
.\.venv\Scripts\python.exe -m services.tour_approval YOUR_APPROVAL_ID
```

Review the exact proposed tour and type `APPROVE` only if you authorize it.

### 5. Create the authorized tour

Call `create_guided_tour` again using the same payload:

```json
{
  "title": "Voyage vers le futur",
  "item_ids": ["2041-invention", "2046-invention"],
  "approval_id": "YOUR_APPROVAL_ID"
}
```

Open the returned `visit_url` to view the personalized tour inside the actual museum. Repeating the same approved write should be rejected because approvals are single-use. If the approval has expired or a downstream request failed after consumption, prepare a new approval.

## Behavioral risk engine

The engine evaluates recent global activity using deterministic rules inspired by User and Entity Behavior Analytics (UEBA):

| Detection rule | Score contribution |
| --- | ---: |
| More than 20 recorded requests | +30 |
| At least three failed operations | +20 |
| At least one blocked operation | +40 |
| More than five write requests | +25 |
| Failure rate above 50% | +15 |

The cumulative score is capped at 100. Risk levels are **LOW (0–29)**, **MEDIUM (30–59)** and **HIGH (60–100)**. Authentication failures are separately recorded with a fixed policy score of 60.

The rolling behavioral score describes recent aggregate activity, so even a successful operation may receive an elevated score during an abnormal period. It is not a per-user machine learning model.

## Security testing

### Authentication

```powershell
curl.exe -i http://127.0.0.1:8000/mcp
curl.exe -i -H "Authorization: Bearer invalid-token" http://127.0.0.1:8000/mcp
```

Expected: HTTP 401. The unauthenticated request rejection, authenticated Inspector connection and authentication audit events were observed during local testing.

### Rate limiting

With the MCP and museum API services running, leave the museum tools idle for at least 60 seconds, then run from `mcp-server`:

```powershell
.\.venv\Scripts\python.exe tests/test_rate_limit.py
```

Observed results from a local run of 25 sequential authenticated search calls:

| Metric | Observed result |
| --- | ---: |
| Requests attempted | 25 |
| Successful | 20 |
| Rejected | 5 |
| Client execution errors | 0 |
| Elapsed time | 12.12 seconds |

The SOC dashboard also recorded blocked `search_innovations` events with behavioral risk scores of 70/100. Timing depends on the machine and existing rate-limit window; this is a functional demonstration, not a throughput benchmark.

### Additional controls

- **Verified locally:** museum reads, unauthorized write rejection, operator-approved tour creation, tour rendering in the museum and security event monitoring.
- **Implemented:** exact-payload approval binding, expiration and single-use consumption, identifier and parameter validation, untrusted-content instructions in tool descriptions.
- **Further verification:** isolated tests for each validation rule, approval replay and payload mismatch, model-mediated prompt injection scenarios and multi-client behavior.

## Limitations and roadmap

This is a local cybersecurity prototype, not a production-ready security gateway.

- Authentication uses a shared token, not OAuth or per-user identities.
- Behavioral scoring is global and rule-based; no trained ML model or individual user profiling is deployed.
- The rate limiter is process-local and shared across museum tool calls; it is not a distributed or per-client limiter.
- The monitoring API and dashboard are intended for trusted local access and require additional authorization before public exposure.
- Museum tour reads use a generated tour identifier; tour links should not be treated as private access controls.
- Prompt injection is not comprehensively solved. Server-side authorization remains independent of instruction-like text, but further agent-level evaluation is needed.
- Public hosting, TLS, secret rotation, multi-user access control and comprehensive automated testing are future work.
- The repository setup has been documented from the implementation and local demo; a fresh-clone installation has not been independently rerun here.

## Credits

- **Nexus MCP Guardian:** Mehdi Ammar — MCP integration, security controls, UEBA-inspired monitoring and SOC dashboard.
- **Mémoires 2046:** original interactive museum developed by the national challenge team. Original repository: [RayenMrad/nuit_de_l-info](https://github.com/RayenMrad/nuit_de_l-info).
- **La Nuit de l'Info 2026 — Cyberg challenge:** IA qu’à demander.

The original museum remains the work of its respective contributors. Reuse and redistribution are subject to their applicable permissions and license terms. No new license is asserted for third-party code.

---

**Secure tool execution. Observable behavior. Accountable AI interactions.**

