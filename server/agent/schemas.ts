import { z } from "zod";
import { ACTIONS, METRICS, SCENARIOS, type Scenario } from "./sim.js";

export const ScenarioId = z.enum(Object.keys(SCENARIOS) as [Scenario, ...Scenario[]]);
export const ActionId = z.enum(ACTIONS);
export const MetricId = z.enum(METRICS);

export const CAUSES = [
  "humidifier_stuck_on",
  "humid_intake_air",
  "sensor_fault",
  "chiller_failure",
  "irrigation_missed",
  "no_fault",
  "unknown",
] as const;

export const Diagnosis = z.object({
  cause: z.enum(CAUSES),
  confidence: z.enum(["low", "medium", "high"]),
  evidence: z.array(z.string().min(1).max(200)).min(1).max(5).describe("Facts taken from tool results"),
  ruledOut: z.array(z.object({ cause: z.enum(CAUSES), why: z.string().max(200) })).max(4),
  needsTechnician: z.boolean(),
});
export type Diagnosis = z.infer<typeof Diagnosis>;

export const Incident = z.object({
  at: z.string().max(40),
  cause: z.enum(CAUSES),
  action: ActionId.nullable(),
  resolved: z.boolean().nullable(),
});
export type Incident = z.infer<typeof Incident>;

export const ChatRequest = z.object({
  messages: z.array(z.any()).min(1).max(30),
  scenario: ScenarioId,
  incidents: z.array(Incident).max(10).default([]),
});
