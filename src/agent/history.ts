import type { Action } from "../../server/agent/sim";

export function actionsFromParts(parts: any[]): Action[] {
  return parts
    .filter((p) => p.type === "tool-execute_action" && p.state === "output-available" && p.output?.executed)
    .map((p) => p.output.action);
}

export function latestOutput(parts: any[], tool: string): any {
  return parts.filter((p) => p.type === `tool-${tool}` && p.state === "output-available").at(-1)?.output ?? null;
}
