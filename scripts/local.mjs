// One command for local use: asks for missing keys, writes .env.local, starts both servers.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";

const FILE = ".env.local";
const REQUIRED = {
  GOOGLE_GENERATIVE_AI_API_KEY: "Gemini API key (https://aistudio.google.com/apikey)",
  VITE_CLERK_PUBLISHABLE_KEY: "Clerk publishable key (pk_test_...)",
  CLERK_SECRET_KEY: "Clerk secret key from the same Clerk app (sk_test_...)",
};
const GENERATED = ["TOOL_APPROVAL_SECRET", "SESSION_SECRET"];

let env = readFileSync(existsSync(FILE) ? FILE : ".env.example", "utf8");
const get = (name) => env.match(new RegExp(`^${name}=(.*)$`, "m"))?.[1].trim() ?? "";
const set = (name, value) => {
  const line = `${name}=${value}`;
  const pattern = new RegExp(`^${name}=.*$`, "m");
  env = pattern.test(env) ? env.replace(pattern, () => line) : `${env.trimEnd()}\n${line}\n`;
};

for (const name of GENERATED) if (get(name).length < 32) set(name, randomBytes(32).toString("base64"));

const missing = Object.keys(REQUIRED).filter((name) => !get(name));
if (missing.length) {
  console.log(`\nPaste each key and press Enter. Saved only to ${FILE}, which git ignores.\n`);
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  for (const name of missing) set(name, (await prompt.question(`${REQUIRED[name]}: `)).trim());
  prompt.close();
}
writeFileSync(FILE, env, { mode: 0o600 });
const empty = Object.keys(REQUIRED).filter((name) => !get(name));
if (empty.length) console.log(`\nStill empty, so those features will not work: ${empty.join(", ")}`);

const children = ["server", "dev"].map((script) =>
  spawn(`npm run ${script}`, { shell: true, stdio: "inherit" }),
);
for (const child of children) child.on("exit", (code) => process.exit(code ?? 0));
setTimeout(() => console.log("\n  Open http://localhost:5173\n"), 3000);
