// Tool calls rendered as components instead of raw text.
const STEP_LABEL: Record<string, string> = {
  get_chamber_status: "Read chamber status",
  get_sensor_history: "Read sensor history",
  get_equipment_log: "Check equipment and event log",
  get_weather_forecast: "Get outdoor forecast",
};

const nice = (id: string) => id.replace(/_/g, " ");

export function ToolPart({ part, onDecide }: { part: any; onDecide: (id: string, approved: boolean) => void }) {
  const name = String(part.type).slice("tool-".length);
  if (part.state === "output-error") return <div className="ag-card bad">{nice(name)} failed: {part.errorText}</div>;

  if (name === "submit_diagnosis") {
    const d = part.output;
    if (!d) return <div className="ag-step running">Writing diagnosis</div>;
    return (
      <section className="ag-card ag-diagnosis">
        <h3>Diagnosis: {nice(d.cause)}</h3>
        <p>Confidence: {d.confidence}{d.needsTechnician ? " · technician needed" : ""}</p>
        <ul>{d.evidence.map((e: string, i: number) => <li key={i}>{e}</li>)}</ul>
        {d.ruledOut.length > 0 && (
          <>
            <h4>Ruled out</h4>
            <ul>{d.ruledOut.map((r: any, i: number) => <li key={i}>{nice(r.cause)}: {r.why}</li>)}</ul>
          </>
        )}
      </section>
    );
  }

  if (name === "execute_action") return <ActionCard part={part} onDecide={onDecide} />;

  const running = part.state !== "output-available";
  return (
    <details className={`ag-step ${running ? "running" : ""}`}>
      <summary>
        {STEP_LABEL[name] ?? nice(name)}
        {part.input?.metric ? `: ${nice(part.input.metric)}` : ""}
        {part.output?.injectionFlagged ? " · suspicious log text removed" : ""}
      </summary>
      {!running && <pre>{JSON.stringify(part.output, null, 2)}</pre>}
    </details>
  );
}

function ActionCard({ part, onDecide }: { part: any; onDecide: (id: string, approved: boolean) => void }) {
  const { input, output, approval, state } = part;
  if (state === "input-streaming") return <div className="ag-step running">Preparing an action</div>;
  const title = <h3>Action: {nice(input?.action ?? "")}</h3>;

  if (state === "approval-requested") {
    return (
      <section className="ag-card ag-approval">
        {title}
        <p>{input.reason}</p>
        <p>Expected: {input.expectedEffect}</p>
        <button className="ag-primary" onClick={() => onDecide(approval.id, true)}>Approve</button>
        <button onClick={() => onDecide(approval.id, false)}>Reject</button>
      </section>
    );
  }
  if (state === "output-denied" || approval?.approved === false) {
    return <section className="ag-card">{title}<p>Not run. {approval?.reason ?? "You rejected it."}</p></section>;
  }
  if (!output) return <section className="ag-card">{title}<p>Running</p></section>;
  if (!output.executed) return <section className="ag-card bad">{title}<p>Blocked by safety rule: {output.blocked}</p></section>;

  const line = (side: any) =>
    side.violations.length
      ? side.violations.map((v: any) => `${nice(v.metric)} ${v.value}${v.unit}`).join(", ")
      : "all within limits";
  return (
    <section className={`ag-card ${output.resolved ? "good" : "bad"}`}>
      {title}
      <p>Before: {line(output.before)}</p>
      <p>One hour after: {line(output.after)}</p>
      <strong>{output.resolved ? "Resolved" : "Not resolved"}</strong>
    </section>
  );
}
