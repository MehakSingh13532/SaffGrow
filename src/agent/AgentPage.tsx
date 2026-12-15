import { useState } from "react";
import { Link } from "react-router-dom";
import { ACTIONS, SCENARIOS, type Scenario } from "../../server/agent/sim";
import Session from "./Session";
import "./agent.css";

export default function AgentPage() {
  const [scenario, setScenario] = useState<Scenario>("humidifier_stuck");
  const [round, setRound] = useState(0);

  const pick = (next: Scenario) => {
    setScenario(next);
    setRound((r) => r + 1); // a new scenario is a new conversation
  };

  return (
    <div className="ag">
      <header className="ag-header">
        <div>
          <h1>Grow-room incident agent</h1>
          <p>Finds why a reading is wrong, proposes one of {ACTIONS.length} actions, and waits for your approval.</p>
        </div>
        <Link to="/">SaffGrow home</Link>
      </header>
      <p className="ag-note">
        Demo sandbox: chamber sensors and equipment are simulated. Only the weather forecast is live. Nothing here
        controls real hardware.
      </p>
      <nav className="ag-scenarios" aria-label="Fault scenarios">
        {(Object.keys(SCENARIOS) as Scenario[]).map((id) => (
          <button key={id} className={id === scenario ? "active" : ""} onClick={() => pick(id)}>
            {SCENARIOS[id]}
          </button>
        ))}
      </nav>
      <Session key={`${scenario}-${round}`} scenario={scenario} onReset={() => setRound((r) => r + 1)} />
    </div>
  );
}
