import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";

const usage = {
  inputTokens: { total: 10, noCache: 10, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 5, text: 5, reasoning: undefined },
};

export const call = (toolName: string, input: object, id = `${toolName}-1`) => [
  { type: "tool-call" as const, toolCallId: id, toolName, input: JSON.stringify(input) },
  { type: "finish" as const, finishReason: { unified: "tool-calls" as const, raw: undefined }, usage },
];
export const say = (text: string) => [
  { type: "text-start" as const, id: "t" },
  { type: "text-delta" as const, id: "t", delta: text },
  { type: "text-end" as const, id: "t" },
  { type: "finish" as const, finishReason: { unified: "stop" as const, raw: undefined }, usage },
];

/** A fake model that replays scripted turns; the last turn repeats forever. */
export function scripted(...turns: any[][]) {
  let i = 0;
  return new MockLanguageModelV4({
    doStream: async () => ({ stream: simulateReadableStream({ chunks: turns[Math.min(i++, turns.length - 1)] }) }),
  });
}
