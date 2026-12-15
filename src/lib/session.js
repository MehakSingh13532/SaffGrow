// Asks the server whether this signed-in user has access; the server sets the cookie.
export async function api(path, getToken, body) {
    const token = await getToken();
    const res = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Request failed.');
    return data;
}

export const DASHBOARD = '/saffron-dashboard/index.html';
