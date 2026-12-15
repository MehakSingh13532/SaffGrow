import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithApprovalResponses } from "ai";
import { useEffect, useMemo, useRef, useState } from "react";
import { actionsFromParts, latestOutput } from "./history";
import { METRICS, readings, type Scenario } from "../../server/agent/sim";
import Chart from "./Chart";
import { ToolPart } from "./cards";
import { loadIncidents, saveIncidents } from "./incidents";

const START = "Check the grow chamber. If something is wrong, find the cause and propose a fix.";

export default function Session({ scenario, onReset }: { scenario: Scenario; onReset: () => void }) {
  const [history] = useState(loadIncidents);
  const [question, setQuestion] = useState("");
  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/agent/chat", body: () => ({ scenario, incidents: history }) }),
    [scenario, history],
  );
  const { messages, sendMessage, status, stop, error, regenerate, addToolApprovalResponse } = useChat({
    transport,
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  });
  const busy = status === "submitted" || status === "streaming";
  const parts = messages.flatMap((m) => m.parts as any[]);
  const actions = actionsFromParts(parts);
  const samples = readings(scenario, actions);
  const diagnosis = latestOutput(parts, "submit_diagnosis");
  const result = latestOutput(parts, "execute_action");

  const startedAt = useRef(new Date().toISOString());
  useEffect(() => {
    if (busy || !diagnosis) return;
    const entry = {
      at: startedAt.current,
      cause: diagnosis.cause,
      action: result?.executed ? result.action : null,
      resolved: result?.executed ? result.resolved : null,
    };
    saveIncidents([...history.filter((i) => i.at !== entry.at), entry]);
  }, [busy, diagnosis, result, history]);

  const send = (text: string) => {
    sendMessage({ text });
    setQuestion("");
  };

  return (
    <main className="ag-main">
      <section className="ag-charts">
        {METRICS.map((m) => (
          <Chart key={m} metric={m} samples={samples} useBackup={actions.includes("switch_to_backup_sensor")} />
        ))}
      </section>

      <section className="ag-log" aria-live="polite">
        {messages.length === 0 && (
          <button className="ag-primary" onClick={() => send(START)}>Investigate this chamber</button>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`ag-message ${m.role}`}>
            {(m.parts as any[]).map((part, i) => {
              if (part.type === "text") return part.text ? <p key={i}>{part.text}</p> : null;
              if (String(part.type).startsWith("tool-")) {
                return (
                  <ToolPart key={part.toolCallId} part={part} onDecide={(id, approved) => addToolApprovalResponse({ id, approved })} />
                );
              }
              return null;
            })}
            {Object.entries((m.metadata as any)?.runs ?? {}).map(([id, r]: [string, any]) => (
              <small key={id} className="ag-metrics">
                Run {id}: {r.steps} {r.steps === 1 ? "step" : "steps"} · {(r.ms / 1000).toFixed(1)}s · {r.inputTokens} input / {r.outputTokens} output tokens
              </small>
            ))}
          </div>
        ))}
        {busy && (
          <div className="ag-busy">
            <span>Working</span>
            <button onClick={stop}>Stop</button>
          </div>
        )}
        {error && (
          <div className="ag-card bad">
            <p>{error.message || "Request failed."}</p>
            <button onClick={() => regenerate()}>Retry</button>
          </div>
        )}
        {messages.length > 0 && !busy && (
          <form
            className="ag-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (question.trim()) send(question.trim());
            }}
          >
            <input value={question} maxLength={500} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask about this incident" />
            <button>Send</button>
            <button type="button" onClick={onReset}>Reset</button>
          </form>
        )}
      </section>

      {history.length > 0 && (
        <details className="ag-card">
          <summary>Past incidents in this browser ({history.length})</summary>
          <ul>
            {history.map((i) => (
              <li key={i.at}>
                {new Date(i.at).toLocaleString()}: {i.cause.replace(/_/g, " ")}
                {i.action ? `, ${i.action.replace(/_/g, " ")}, ${i.resolved ? "resolved" : "not resolved"}` : ""}
              </li>
            ))}
          </ul>
          <button onClick={() => { saveIncidents([]); onReset(); }}>Clear history</button>
        </details>
      )}
    </main>
  );
}
