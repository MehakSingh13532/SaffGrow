// Interlocks enforced in code. The model and the user can propose; these rules decide
// whether an action is physically sensible right now.
import { type Action, type Scenario, LIMITS, status } from "./sim.js";

export function blockedReason(scenario: Scenario, done: Action[], action: Action): string | null {
  const now = status(scenario, done);
  const humidityAction =
    action === "cut_humidifier_power" || action === "start_dehumidifier" || action === "reduce_intake_fan";

  if (done.includes(action)) return "That action was already tried. Repeating it can damage equipment.";
  if (action === "switch_to_backup_sensor") {
    return now.sensorDisagreement ? null : "Both humidity sensors agree, so there is no reason to switch.";
  }
  if (humidityAction) {
    if (now.sensorDisagreement) return "Humidity sensors disagree. Resolve the sensor before acting on humidity.";
    if (now.latest.humidity <= LIMITS.humidity.max) return "Humidity is not above its limit.";
  }
  if (action === "restart_chiller" && now.latest.temperature <= LIMITS.temperature.max) {
    return "Temperature is not above its limit.";
  }
  if (action === "irrigation_pulse" && now.latest.soil_moisture >= LIMITS.soil_moisture.min) {
    return "Soil is not dry. Watering now risks corm rot.";
  }
  return null;
}
