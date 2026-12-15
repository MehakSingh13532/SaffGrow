// The whole agent API as one Express app: mounted as its own Vercel function and,
// locally, next to the existing SaffGrow API.
import {
  convertToModelMessages,
  pipeUIMessageStreamToResponse,
  toUIMessageStream,
  validateUIMessages,
  type LanguageModel,
} from "ai";
import express, { type Request, type Response } from "express";
import { actionsFromHistory, createTools, runAgent } from "./agent.js";
import { mcpHandler } from "./mcp.js";
import { getModel, HttpError, MODEL_ID } from "./model.js";
import { rateLimited } from "./ratelimit.js";
import { ChatRequest } from "./schemas.js";
import { flushTraces } from "./telemetry.js";

export function createAgentApp(modelFactory: () => LanguageModel = getModel) {
  const app = express();
  app.disable("x-powered-by");
  const ip = (req: Request) => String(req.headers["x-real-ip"] ?? req.socket.remoteAddress ?? "unknown");

  app.post("/api/agent/chat", express.json({ limit: "600kb" }), async (req: Request, res: Response) => {
    try {
      if (rateLimited(ip(req), "chat", 10)) throw new HttpError(429, "Too many requests. Wait a minute and retry.");
      const approvalSecret = process.env.TOOL_APPROVAL_SECRET;
      if (!approvalSecret || approvalSecret.length < 32) throw new HttpError(503, "Server is missing TOOL_APPROVAL_SECRET.");

      const parsed = ChatRequest.safeParse(req.body);
      if (!parsed.success) throw new HttpError(400, "Invalid request.");
      const { scenario, incidents } = parsed.data;
      const messages = await validateUIMessages({ messages: parsed.data.messages }).catch(() => {
        throw new HttpError(400, "Invalid message history.");
      });
      // The browser owns the history, so never accept a system message from it.
      if (messages.some((m) => m.role === "system")) throw new HttpError(400, "System messages are not accepted.");

      const priorActions = actionsFromHistory(messages);
      const tools = createTools(scenario, priorActions, incidents);
      const abort = new AbortController();
      res.on("close", () => {
        if (!res.writableFinished) abort.abort(); // the user pressed Stop or left
      });

      const runId = crypto.randomUUID().slice(0, 8);
      const startedAt = Date.now();
      let steps = 0;
      const toolMs: Record<string, number> = {};
      const log = (event: string, data: object) => console.log(JSON.stringify({ event, runId, model: MODEL_ID, ...data }));

      const result = runAgent({
        model: modelFactory(),
        scenario,
        priorActions,
        incidents,
        messages: await convertToModelMessages(messages, { tools, ignoreIncompleteToolCalls: true }),
        approvalSecret,
        abortSignal: abort.signal,
        onStepEnd: (step) => {
          steps++;
          log("step", { step: steps, usage: step.usage, tools: step.toolCalls.map((c: any) => c.toolName) });
        },
        onToolExecutionEnd: (e) => {
          toolMs[e.toolCall.toolName] = Math.round(e.toolExecutionMs);
          log("tool", { tool: e.toolCall.toolName, ms: Math.round(e.toolExecutionMs), ok: e.toolOutput.type !== "tool-error" });
        },
      });

      pipeUIMessageStreamToResponse({
        response: res,
        stream: toUIMessageStream({
          stream: result.stream,
          tools,
          originalMessages: messages,
          messageMetadata: ({ part }) =>
            part.type === "finish"
              ? {
                  runs: {
                    [runId]: {
                      ms: Date.now() - startedAt,
                      steps,
                      inputTokens: part.totalUsage.inputTokens ?? 0,
                      outputTokens: part.totalUsage.outputTokens ?? 0,
                      toolMs,
                    },
                  },
                }
              : undefined,
          onError: (error) => {
            const message = error instanceof Error ? error.message : String(error);
            log("error", { message });
            if (/quota|rate limit|429/i.test(message)) return "Model rate limit reached. Retry in a minute.";
            if (/high demand|overloaded|503|unavailable/i.test(message)) return "Model is temporarily busy. Retry in a moment.";
            return "The model call failed. Retry.";
          },
        }),
      });
      // Keep the function alive until traces are sent.
      await result.consumeStream();
      await flushTraces();
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 500;
      if (status === 500) console.error(error);
      if (!res.headersSent) res.status(status).send(status === 500 ? "The agent failed to start." : (error as Error).message);
    }
  });

  // MCP handlers speak the web Request/Response standard; adapt it to Express.
  app.all("/api/agent/mcp", express.text({ type: "*/*", limit: "100kb" }), async (req: Request, res: Response) => {
    if (rateLimited(ip(req), "mcp", 30)) return void res.status(429).send("Too many requests");
    const headers = new Headers();
    for (const [name, value] of Object.entries(req.headers)) if (typeof value === "string") headers.set(name, value);
    const body = req.method === "POST" && typeof req.body === "string" ? req.body : undefined;
    const reply = await mcpHandler(new Request(`http://localhost${req.originalUrl}`, { method: req.method, headers, body }));
    res.status(reply.status);
    reply.headers.forEach((value, name) => res.setHeader(name, value));
    res.send(Buffer.from(await reply.arrayBuffer()));
  });

  return app;
}
