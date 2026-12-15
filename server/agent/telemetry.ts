// OpenTelemetry spans for model calls, tool calls, tokens and latency go to Langfuse
// when its keys are set. Without them the app still logs one JSON line per step.
import { LangfuseSpanProcessor } from "@langfuse/otel";
import { NodeTracerProvider } from "@opentelemetry/sdk-trace-node";
import { OpenTelemetry } from "@ai-sdk/otel";
import { registerTelemetry } from "ai";

let processor: LangfuseSpanProcessor | null = null;

if (process.env.LANGFUSE_SECRET_KEY && process.env.LANGFUSE_PUBLIC_KEY) {
  processor = new LangfuseSpanProcessor({ exportMode: "immediate" });
  new NodeTracerProvider({ spanProcessors: [processor] }).register();
  registerTelemetry(new OpenTelemetry());
}

export async function flushTraces() {
  await processor?.forceFlush().catch((error) => console.warn("Trace export failed", error));
}
