import { SERVER_URL } from './config';

const API_BASE_URL = SERVER_URL;

const cookieJar = {
	mobile_access_token: null,
	mobile_refresh_token: null,
};

function readSetCookieHeaders(response) {
	if (typeof response.headers.getSetCookie === 'function') {
		return response.headers.getSetCookie();
	}

	const header = response.headers.get('set-cookie');
	return header ? [header] : [];
}

function storeCookies(response) {
	for (const entry of readSetCookieHeaders(response)) {
		const [pair] = entry.split(';');
		const separatorIndex = pair.indexOf('=');

		if (separatorIndex === -1) {
			continue;
		}

		const name = pair.slice(0, separatorIndex).trim();
		const value = pair.slice(separatorIndex + 1).trim();

		if (name === 'mobile_access_token' || name === 'mobile_refresh_token') {
			cookieJar[name] = value || null;
		}
	}
}

function buildCookieHeader() {
	return Object.entries(cookieJar)
		.filter(([, value]) => value)
		.map(([name, value]) => `${name}=${value}`)
		.join('; ');
}

async function request(path, options = {}, allowRefresh = true) {
	const headers = {
		'X-Client-App': 'mobile',
		...(options.body && !(options.body instanceof FormData)
			? { 'Content-Type': 'application/json' }
			: {}),
		...(options.headers || {}),
	};

	const cookieHeader = buildCookieHeader();
	if (cookieHeader) {
		headers.Cookie = cookieHeader;
	}

	const response = await fetch(`${API_BASE_URL}${path}`, {
		...options,
		headers,
		credentials: 'include',
	});

	storeCookies(response);

	const data = await response.json().catch(() => ({}));

	if (response.status === 401 && allowRefresh && !path.startsWith('/api/auth/')) {
		try {
			await request('/api/auth/refresh', { method: 'POST' }, false);
			return request(path, options, false);
		} catch {
			const error = new Error(data.message || 'Request failed.');
			error.status = 401;
			throw error;
		}
	}

	if (!response.ok) {
		const firstError = data.errors ? Object.values(data.errors)[0] : null;
		const error = new Error(firstError || data.message || 'Request failed.');
		error.status = response.status;
		throw error;
	}

	return data;
}

export function clearStoredCookies() {
	cookieJar.mobile_access_token = null;
	cookieJar.mobile_refresh_token = null;
}

export default {
	get: (path) => request(path),
	post: (path, body) =>
		request(path, {
			method: 'POST',
			body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
		}),
};
