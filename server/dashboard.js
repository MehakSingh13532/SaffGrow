// Data for the dashboard. No sensors are connected, so readings are generated from the
// clock and labelled as simulated. The safe ranges are the agent's (server/agent/sim.ts).
export const RANGES = {
    temperature: { min: 15, max: 19, unit: '°C' },
    humidity: { min: 70, max: 85, unit: '%' },
    soil_moisture: { min: 40, max: 60, unit: '%' },
    co2_level: { min: 380, max: 600, unit: 'ppm' },
};

// [midpoint, swing, phase]
const SIGNAL = { temperature: [17, 0.8, 1], humidity: [77, 3, 2], soil_moisture: [49, 2, 3], co2_level: [430, 20, 4] };
const SLOT_MS = 10 * 60 * 1000;

function value(key, slot) {
    const [mid, swing, phase] = SIGNAL[key];
    const n = mid + Math.sin(slot * 1.7 + phase) * swing;
    return key === 'co2_level' ? Math.round(n) : Math.round(n * 10) / 10;
}

const clock = (ms) => new Date(ms).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' });

export function dashboardData(now = Date.now()) {
    const slot = Math.floor(now / SLOT_MS);
    const environmental_data = Object.fromEntries(Object.entries(RANGES).map(([key, range]) => {
        const current = value(key, slot);
        const status = current < range.min ? 'Low' : current > range.max ? 'High' : 'Optimal';
        return [key, { current, ...range, status }];
    }));
    const history = Array.from({ length: 24 }, (_, i) => {
        const s = slot - 23 + i;
        return { time: clock(s * SLOT_MS), temperature: value('temperature', s), humidity: value('humidity', s) };
    });
    const outside = Object.entries(environmental_data).filter(([, m]) => m.status !== 'Optimal');
    return {
        simulated: true,
        environmental_data,
        history,
        system_logs: history.slice(-6).reverse()
            .map((h) => `${h.time} - simulated reading: ${h.temperature} °C, ${h.humidity} % humidity`),
        alerts_notifications: outside.length
            ? outside.map(([key, m]) => ({ type: 'warning', message: `${key.replace('_', ' ')} is ${m.status.toLowerCase()}.` }))
            : [{ type: 'info', message: 'All simulated readings are within range.' }],
    };
}
