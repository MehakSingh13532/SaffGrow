// The one live external source: Open-Meteo forecast (no API key). Defaults to Delhi.
export async function getForecast(signal?: AbortSignal) {
  const lat = Number(process.env.SITE_LATITUDE ?? 28.61);
  const lon = Number(process.env.SITE_LONGITUDE ?? 77.21);
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    "&hourly=temperature_2m,relative_humidity_2m&forecast_hours=6&timezone=auto";
  try {
    const timeout = AbortSignal.timeout(8000);
    const res = await fetch(url, { signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { hourly } = (await res.json()) as any;
    return {
      available: true as const,
      hours: (hourly.time as string[]).map((time, i) => ({
        time,
        temperature: hourly.temperature_2m[i],
        humidity: hourly.relative_humidity_2m[i],
      })),
    };
  } catch (error) {
    if (signal?.aborted) throw error;
    return { available: false as const, hours: [], note: "Forecast unavailable. Do not guess outdoor weather." };
  }
}
