// Memory across sessions: a short incident log kept in this browser.
import type { Incident } from "../../server/agent/schemas";

const KEY = "saffgrow_agent_incidents";

export function loadIncidents(): Incident[] {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(value) ? value.slice(-10) : [];
  } catch {
    return [];
  }
}

export function saveIncidents(incidents: Incident[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(incidents.slice(-10)));
  } catch {
    // Storage can be blocked; the agent still works without history.
  }
}
