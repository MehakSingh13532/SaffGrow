import { LIMITS, type Metric, type Sample } from "../../server/agent/sim";

const LABEL: Record<Metric, string> = {
  temperature: "Temperature",
  humidity: "Humidity",
  soil_moisture: "Soil moisture",
  co2: "CO2",
};

export default function Chart({ metric, samples, useBackup }: { metric: Metric; samples: Sample[]; useBackup: boolean }) {
  const { min, max, unit } = LIMITS[metric];
  const backupKey = metric === "humidity" ? "humidity_backup" : null;
  const primary = samples.map((s) => s[metric]);
  const backup = backupKey ? samples.map((s) => s[backupKey]) : [];
  const all = [...primary, ...backup, min, max];
  const low = Math.min(...all) - 1;
  const high = Math.max(...all) + 1;
  const x = (i: number) => (i / (samples.length - 1)) * 300;
  const y = (v: number) => 80 - ((v - low) / (high - low)) * 80;
  const points = (values: number[]) => values.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  const current = useBackup && backup.length ? backup[backup.length - 1] : primary[primary.length - 1];
  const bad = current < min || current > max;

  return (
    <figure className={`ag-card ag-chart ${bad ? "bad" : ""}`}>
      <figcaption>
        <span>{LABEL[metric]}</span>
        <strong>
          {current} {unit}
        </strong>
      </figcaption>
      <svg viewBox="0 0 300 80" preserveAspectRatio="none" role="img" aria-label={`${LABEL[metric]} trend`}>
        <rect x="0" width="300" y={y(max)} height={y(min) - y(max)} className="band" />
        <polyline points={points(primary)} className="primary" />
        {backup.length > 0 && <polyline points={points(backup)} className="backup" />}
      </svg>
      <small>
        Safe {min}–{max} {unit}
        {backup.length > 0 && " · dashed = backup sensor"}
      </small>
    </figure>
  );
}
