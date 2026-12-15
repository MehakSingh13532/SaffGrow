// Server-side access control. Identity comes from a verified Clerk token;
// the browser holds a signed HttpOnly session cookie.
import crypto from 'node:crypto';
import { verifyToken } from '@clerk/backend';

const COOKIE = 'saffgrow_access';
const TTL_SECONDS = 8 * 60 * 60;

const secureCookie = () => (process.env.VERCEL || process.env.NODE_ENV === 'production' ? '; Secure' : '');

export function configured() {
    return Boolean(process.env.CLERK_SECRET_KEY && process.env.SESSION_SECRET?.length >= 32);
}

/** The signed-in user for this request, or null. */
export async function getUser(req) {
    const token = req.headers.authorization?.replace(/^Bearer /, '');
    if (!token) return null;
    try {
        const { sub } = await verifyToken(token, { secretKey: process.env.CLERK_SECRET_KEY });
        return { id: sub };
    } catch (error) {
        console.warn('Token rejected:', error.message);
        return null;
    }
}

const sign = (value) => crypto.createHmac('sha256', process.env.SESSION_SECRET).update(value).digest('base64url');

export function setSession(res, userId) {
    const value = `${userId}.${Math.floor(Date.now() / 1000) + TTL_SECONDS}`;
    res.append('Set-Cookie', `${COOKIE}=${value}.${sign(value)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${TTL_SECONDS}${secureCookie()}`);
}

export function clearSession(res) {
    res.append('Set-Cookie', `${COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secureCookie()}`);
}

export function hasSession(req) {
    if (!configured()) return false; // fail closed
    const raw = req.headers.cookie?.split(';').map((c) => c.trim()).find((c) => c.startsWith(`${COOKIE}=`));
    if (!raw) return false;
    const [userId, expires, signature] = raw.slice(COOKIE.length + 1).split('.');
    if (!signature || Number(expires) < Date.now() / 1000) return false;
    const expected = Buffer.from(sign(`${userId}.${expires}`));
    const given = Buffer.from(signature);
    return given.length === expected.length && crypto.timingSafeEqual(given, expected);
}
