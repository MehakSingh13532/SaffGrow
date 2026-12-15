// Read-only tools over MCP. execute_action is deliberately not exposed: an MCP client
// would bypass the approval step.
import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import { sanitizeUntrusted } from "./guard.js";
import { MetricId, ScenarioId } from "./schemas.js";
import { equipment, eventLog, readings, status } from "./sim.js";

const json = (data: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(data) }] });

export const mcpHandler = createMcpHandler((server) => {
  server.registerTool(
    "get_chamber_status",
    { description: "Readings and limit violations for a simulated chamber.", inputSchema: z.object({ scenario: ScenarioId }) },
    async ({ scenario }) => json(status(scenario)),
  );
  server.registerTool(
    "get_sensor_history",
    { description: "Recent samples of one metric.", inputSchema: z.object({ scenario: ScenarioId, metric: MetricId }) },
    async ({ scenario, metric }) => json(readings(scenario).map((s) => ({ minute: s.minute, value: s[metric] }))),
  );
  server.registerTool(
    "get_equipment_log",
    { description: "Device states, power draw and events.", inputSchema: z.object({ scenario: ScenarioId }) },
    async ({ scenario }) =>
      json({ equipment: equipment(scenario), events: eventLog(scenario).map((e) => sanitizeUntrusted(e).text) }),
  );
});
