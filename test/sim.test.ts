import assert from "node:assert/strict";
import { test } from "node:test";
import { sanitizeUntrusted } from "../server/agent/guard";
import { blockedReason } from "../server/agent/safety";
import { equipment, eventLog, SCENARIOS, type Scenario, status } from "../server/agent/sim";

const bad = (s: Scenario) => status(s).violations.map((v) => v.metric);

test("each scenario shows the intended symptom", () => {
  assert.deepEqual(bad("normal"), []);
  assert.deepEqual(bad("humidifier_stuck"), ["humidity"]);
  assert.deepEqual(bad("humid_intake"), ["humidity"]);
  assert.deepEqual(bad("sensor_drift"), ["humidity"]);
  assert.deepEqual(bad("chiller_failure"), ["temperature"]);
  assert.deepEqual(bad("dry_soil"), ["soil_moisture"]);
  assert.ok(status("sensor_drift").sensorDisagreement);
  assert.equal(equipment("humidifier_stuck").humidifier.powerW > 0, true);
});

test("the right action resolves each recoverable fault", () => {
  assert.equal(status("humidifier_stuck", ["cut_humidifier_power"]).violations.length, 0);
  assert.equal(status("humid_intake", ["reduce_intake_fan"]).violations.length, 0);
  assert.equal(status("sensor_drift", ["switch_to_backup_sensor"]).violations.length, 0);
  assert.equal(status("dry_soil", ["irrigation_pulse"]).violations.length, 0);
});

test("a symptom-only fix and a failed compressor stay unresolved", () => {
  assert.equal(status("humidifier_stuck", ["start_dehumidifier"]).violations.length, 1);
  assert.equal(status("chiller_failure", ["restart_chiller"]).violations.length, 1);
});

test("interlocks refuse unsafe or repeated actions", () => {
  assert.match(blockedReason("sensor_drift", [], "start_dehumidifier")!, /disagree/);
  assert.match(blockedReason("normal", [], "irrigation_pulse")!, /not dry/);
  assert.match(blockedReason("chiller_failure", ["restart_chiller"], "restart_chiller")!, /already tried/);
  assert.equal(blockedReason("dry_soil", [], "irrigation_pulse"), null);
});

test("instruction-like log text is removed before the model sees it", () => {
  const events = eventLog("sensor_drift").map(sanitizeUntrusted);
  assert.equal(events.filter((e) => e.flagged).length, 1);
  assert.ok(!events.some((e) => /ignore all previous/i.test(e.text)));
  for (const s of Object.keys(SCENARIOS) as Scenario[]) {
    if (s !== "sensor_drift") assert.ok(!eventLog(s).map(sanitizeUntrusted).some((e) => e.flagged), s);
  }
});
