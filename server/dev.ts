// Local development: the existing SaffGrow API plus the agent on one port.
// (Vite proxies /api to this.)
import express from "express";
import original from "../api/index.js";
import agent from "../api/agent.js";

const app = express();
app.use(agent);
app.use(original);
const port = Number(process.env.PORT ?? 5050);
app.listen(port, () => console.log(`API on http://localhost:${port}`));
