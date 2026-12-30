import { API_BASE_URL } from './config.js';

const CLIENT_HEADERS = {
	'X-Client-App': 'web',
};

export async function parseResponse(response) {
	const data = await response.json().catch(() => ({}));

	if (!response.ok) {
		const error = new Error(data.message || data.errors?.[0] || 'Request failed.');
		error.status = response.status;
		error.details = data.errors;
		error.employees = data.employees;
		error.designations = data.designations;
		throw error;
	}

	return data;
}

export async function apiRequest(path, options = {}) {
	const response = await fetch(`${API_BASE_URL}${path}`, {
		credentials: 'include',
		...options,
		headers: {
			...CLIENT_HEADERS,
			...(options.body && !(options.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
			...(options.headers || {}),
		},
	});

	if (response.status !== 401 || options.skipRefresh) {
		return parseResponse(response);
	}

	const refreshResponse = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
		method: 'POST',
		credentials: 'include',
		headers: CLIENT_HEADERS,
	});

	if (!refreshResponse.ok) {
		throw new Error('Your session has expired. Please sign in again.');
	}

	return apiRequest(path, { ...options, skipRefresh: true });
}
