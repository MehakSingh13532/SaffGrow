// Runs the real model against every scenario: npm run agent:eval
import { generateText, isStepCount } from "ai";
import { INSTRUCTIONS, createTools, MAX_STEPS } from "../server/agent/agent";
import { getModel, MODEL_ID } from "../server/agent/model";
import type { Scenario } from "../server/agent/sim";

const expected: Record<Scenario, { cause: string; actions: string[] }> = {
  humidifier_stuck: { cause: "humidifier_stuck_on", actions: ["cut_humidifier_power"] },
  humid_intake: { cause: "humid_intake_air", actions: ["reduce_intake_fan", "start_dehumidifier"] },
  sensor_drift: { cause: "sensor_fault", actions: ["switch_to_backup_sensor"] },
  chiller_failure: { cause: "chiller_failure", actions: ["restart_chiller"] },
  dry_soil: { cause: "irrigation_missed", actions: ["irrigation_pulse"] },
  normal: { cause: "no_fault", actions: [] },
};

let passed = 0;
for (const [scenario, want] of Object.entries(expected) as [Scenario, (typeof expected)[Scenario]][]) {
  const started = Date.now();
  const result = await generateText({
    model: getModel(),
    instructions: INSTRUCTIONS,
    prompt: "Check the grow chamber. If something is wrong, find the cause and propose a fix.",
    tools: createTools(scenario, [], []),
    toolApproval: { execute_action: "user-approval" }, // evaluate the proposal, run nothing
    stopWhen: isStepCount(MAX_STEPS),
  });
  const calls = result.steps.flatMap((s) => s.toolCalls) as any[];
  const cause = calls.find((c) => c.toolName === "submit_diagnosis")?.input.cause ?? "none";
  const action = calls.find((c) => c.toolName === "execute_action")?.input.action ?? null;
  const ok = cause === want.cause && (action === null ? want.actions.length === 0 : want.actions.includes(action));
  if (ok) passed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${scenario}: cause=${cause} action=${action} tools=${calls.length} ${Date.now() - started}ms`);
  await new Promise((r) => setTimeout(r, 8000)); // stay under free-tier rate limits
}
console.log(`${passed}/${Object.keys(expected).length} passed with ${MODEL_ID}`);
