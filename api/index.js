import express from 'express';
import { clearSession, configured, getUser, hasSession, setSession } from '../server/auth.js';
import { dashboardData } from '../server/dashboard.js';

const app = express();
app.use(express.json({ limit: '10kb' }));

// The page and the API share one origin (Vite proxies /api locally), so no CORS.

/** Wraps a handler that needs a signed-in user. */
const withUser = (handler) => async (req, res) => {
    try {
        if (!configured()) return res.status(503).json({ error: 'Sign-in is not configured on the server.' });
        const user = await getUser(req);
        if (!user) return res.status(401).json({ error: 'Sign in again.' });
        await handler(req, res, user);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Something went wrong. Please retry.' });
    }
};

// 1. Access
app.post('/api/session', withUser(async (req, res, user) => {
    setSession(res, user.id);
    res.json({ entitled: true });
}));

app.get('/api/access', (req, res) => res.json({ entitled: hasSession(req) }));

app.post('/api/logout', (req, res) => {
    clearSession(res);
    res.json({ success: true });
});

// 2. Dashboard data
app.get('/api/chamber-data', (req, res) => {
    if (!hasSession(req)) return res.status(401).json({ error: 'Not signed in.' });
    res.json(dashboardData());
});

// Export the app for Vercel
export default app;
