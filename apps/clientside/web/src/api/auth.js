const API_BASE_URL = 'http://localhost:5000';
const CLIENT_HEADERS = {
	'X-Client-App': 'web',
};

async function parseResponse(response) {
	const data = await response.json().catch(() => ({}));

	if (!response.ok) {
		const error = new Error(data.message || 'Request failed.');
		error.status = response.status;
		error.details = data.errors;
		throw error;
	}

	return data;
}

export async function login({ email, password, rememberMe }) {
	const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
		method: 'POST',
		credentials: 'include',
		headers: {
			...CLIENT_HEADERS,
			'Content-Type': 'application/json',
		},
		body: JSON.stringify({ email, password, rememberMe }),
	});

	return parseResponse(response);
}

export async function getCurrentEmployee() {
	const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
		credentials: 'include',
		headers: CLIENT_HEADERS,
	});

	if (response.status !== 401) {
		return parseResponse(response);
	}

	const refreshResponse = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
		method: 'POST',
		credentials: 'include',
		headers: CLIENT_HEADERS,
	});

	if (!refreshResponse.ok) {
		return null;
	}

	const retryResponse = await fetch(`${API_BASE_URL}/api/auth/me`, {
		credentials: 'include',
		headers: CLIENT_HEADERS,
	});

	if (retryResponse.status === 401) {
		return null;
	}

	return parseResponse(retryResponse);
}

export async function logout() {
	const response = await fetch(`${API_BASE_URL}/api/auth/logout`, {
		method: 'POST',
		credentials: 'include',
		headers: CLIENT_HEADERS,
	});

	return parseResponse(response);
}
