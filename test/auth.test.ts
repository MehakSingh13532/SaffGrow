import assert from "node:assert/strict";
import { register } from "node:module";
import { after, test } from "node:test";

register("./fakes/hooks.mjs", import.meta.url); // fake Clerk
process.env.CLERK_SECRET_KEY = "sk_test_dummy";
process.env.SESSION_SECRET = "s".repeat(40);
const { default: app } = await import("../api/index.js");
const { setSession } = await import("../server/auth.js");

const server = app.listen(0);
after(() => server.close());
const get = (path: string, cookie = "") => fetch(`http://127.0.0.1:${(server.address() as any).port}${path}`, { headers: { cookie } });

const cookieFor = (id: string) => {
  let header = "";
  setSession({ append: (_: string, v: string) => (header = v) } as any, id);
  return header.split(";")[0];
};

test("data needs a valid signed cookie", async () => {
  assert.equal((await get("/api/chamber-data")).status, 401);
  const good = cookieFor("user_1");
  assert.equal((await get("/api/chamber-data", good.slice(0, -2) + "xx")).status, 401);
  const res = await get("/api/chamber-data", good);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).environmental_data.temperature.unit, "°C");
});

test("signed-in user gets dashboard session directly without payment", async () => {
  const port = (server.address() as any).port;
  const res = await fetch(`http://127.0.0.1:${port}/api/session`, {
    method: "POST",
    headers: { authorization: "Bearer alice" },
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { entitled: true });
  const cookie = res.headers.get("set-cookie") ?? "";
  assert.match(cookie, /saffgrow_access=.+HttpOnly/);
});

test("dashboard readings change with time and use the agent's safe ranges", async () => {
  const { dashboardData, RANGES } = await import("../server/dashboard.js");
  const { LIMITS } = await import("../server/agent/sim.js");
  const [a, b] = [dashboardData(0), dashboardData(10 * 60 * 1000)];
  assert.notEqual(a.environmental_data.temperature.current, b.environmental_data.temperature.current);
  const { co2_level, ...rest } = RANGES;
  assert.deepEqual({ ...rest, co2: co2_level }, LIMITS);
});
