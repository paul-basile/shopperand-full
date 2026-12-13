
const API_URL = import.meta.env.VITE_API_URL.replace(/\/$/, '');

export async function apiRequest(
    path,
    {
        method = 'GET',
        body,
        token,
        signal
    } = {}
) {
    const headers = {};

    if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
    }

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}${path}`, {
        method,
        headers,
        signal,
        body: body === undefined
            ? undefined
            : JSON.stringify(body)
    });

    if (response.status === 204) {
        return null;
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {
        throw new Error(
            data?.error || `Request failed (${response.status})`
        );
    }

    return data;
}
