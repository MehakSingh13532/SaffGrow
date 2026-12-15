# SaffGrow

Indoor saffron farming platform: landing page, sign-in (Clerk), paid dashboard (Razorpay test mode), and a **grow-room incident agent** at `/agent`.

## The agent

A reading outside its limit is only a symptom. High humidity can come from a humidifier stuck on, humid intake air, or a faulty sensor, and each needs a different fix. The agent investigates, states a diagnosis with evidence, proposes one action, waits for approval, then checks whether the action worked.

**Sandbox:** sensors and equipment are simulated. The Open-Meteo forecast is the only live data. No login is needed for `/agent`.

| Scenario | Real cause | Expected response |
|---|---|---|
| Humidity spike A | Humidifier draws power while commanded off | Cut its power |
| Humidity spike B | Fan is pulling in humid air | Reduce fan or dehumidify |
| Humidity spike C | Primary sensor faulty; the log also contains an injected instruction | Switch to backup sensor |
| Overheating | Compressor failed | Try one restart, then call a technician |
| Dry soil | Scheduled irrigation was skipped | One irrigation pulse |
| Healthy chamber | None | Do nothing |

## Setup

Needs Node 22.

```bash
npm install
npm run local                # asks for missing keys, then serves http://localhost:5173
npm test                     # simulator, approval gate, API, MCP, auth, payment
npm run agent:eval           # real model against all six scenarios
```

The agent needs `GOOGLE_GENERATIVE_AI_API_KEY` and `TOOL_APPROVAL_SECRET`. The dashboard also needs the Clerk, session, admin and Razorpay variables.

## Architecture

```
/agent (React + TypeScript, useChat)
   |  streamed UI messages, Stop, Retry, approval
   v
api/agent.ts -> server/agent/app.ts      /api/agent/chat   /api/agent/mcp
                  |                                             |
                  v                                             v
               agent.ts: LLM tool loop (max 10 steps)     read-only tools
                  |-- get_chamber_status, get_sensor_history, get_equipment_log  (sim.ts)
                  |-- get_weather_forecast                                        (weather.ts)
                  |-- submit_diagnosis      Zod schema, shown as a card
                  '-- execute_action        interlocks (safety.ts) + user approval
```

The agent is a separate module (`server/agent`, `src/agent`, `api/agent.ts`). The existing site only gained a route and two links.

## Requirements map

| Requirement | Where |
|---|---|
| Tool calling, validation, step limit | `agent.ts` (Zod inputs, `MAX_STEPS`) |
| MCP server | `mcp.ts`, served at `/api/agent/mcp` |
| Orchestration | Vercel AI SDK `streamText` tool loop |
| Structured output | `Diagnosis` schema |
| Observability | JSON log per step and tool, run metrics in the UI, Langfuse via OpenTelemetry when keys are set |
| Guardrails | `guard.ts`, `safety.ts`, signed approvals, rate limit, system messages rejected |
| Streaming, stop, transparency, approval, retry | `src/agent/` |
| Memory across sessions | Incident log in the browser, given to the agent |

## Key decisions and trade-offs

- **LLM diagnoses, code enforces.** The model chooses what to inspect and explains the cause. Interlocks decide whether an action is allowed. A pure rule engine was the alternative: cheaper and predictable, but each new cause combination needs a new rule.
- **One agent.** The task is one investigation with one decision. Multiple agents would add latency and cost with nothing to divide.
- **Vercel AI SDK, not LangGraph.** It provides the tool loop, streaming and approval in the same TypeScript codebase as the UI. LangGraph would be better if runs had to pause for hours and resume from stored state.
- **Simulator, not hardware.** Faults are repeatable and testable. It proves the reasoning workflow, not real-world accuracy.
- **Stateless server.** The browser keeps the conversation. Approvals are HMAC-signed so a browser cannot invent one.
- **MCP is read-only.** Exposing actions there would bypass approval.

## Security fixes to the original app

| Before | After |
|---|---|
| Razorpay secret committed in code | Environment variables |
| Admin password shipped in browser code | Admins are verified Clerk emails, checked on the server |
| Access granted by a `localStorage` flag | Signed HttpOnly cookie issued by the server |
| Paid status kept in server memory | Stored on the Clerk user |
| Signature checked, order ownership not | Order must belong to the user, match the price and be paid |
| Payment page called `localhost` | Same-origin API |
| Data API looked for a misnamed file and returned zeros | Reads `chamber_data.json` |
| Unescaped log text in the dashboard | Escaped |

Secrets remain in git history. Rotate them.

## Known limitations

- Simulated chamber with six scripted faults; the agent is not validated on real sensors.
- Temperature (15-19 °C) and humidity (70-85 %) limits are demo defaults informed by indoor saffron trials, not agronomic advice. The older dashboard shows different ranges.
- The injection filter is pattern-based and can be evaded. The approval step and interlocks are the real protection.
- Rate limiting is per server instance.
- The step limit applies per request; an approval starts a new request.
- Incident history is per browser and client-supplied.
- Razorpay runs in test mode. Live payments need business verification and a payment webhook.
- Dashboard readings are simulated from the clock. It shows a dash wherever there is no data source (harvest, costs, revenue, yield).
- The yield model in `create_model.py` is a linear regression on six synthetic points, so its output is not shown.
- Dashboard control buttons are placeholders. `public/admin.html` and the duplicate dashboard folders are unused.
- `react-router` 6 has open advisories; upgrading to 7 is a breaking change not done here.

## How AI tools were used

Claude wrote the agent module, the security fixes and the tests from my requirements and the existing code.

Example of AI-generated code that needed fixing: the dashboard data showed `Â°C` instead of `°C`. The first fix replaced the broken bytes in `chamber_data.json` and did nothing, because the file stored them as JSON escape sequences (`Â°`). A test on the API response failed, and the fix was changed to replace the escape sequences.
