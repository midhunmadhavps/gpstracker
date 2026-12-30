import { apiRequest } from './client.js';

export function getClients({ page = 1, pageSize = 5, search = '' } = {}) {
	const params = new URLSearchParams({
		page: String(page),
		pageSize: String(pageSize),
	});

	if (search) {
		params.set('search', search);
	}

	return apiRequest(`/api/clients?${params.toString()}`);
}

export function getClient(clientId) {
	return apiRequest(`/api/clients/${clientId}`);
}

export function createClient(payload) {
	return apiRequest('/api/clients', {
		method: 'POST',
		body: JSON.stringify(payload),
	});
}

export function updateClient(clientId, payload) {
	return apiRequest(`/api/clients/${clientId}`, {
		method: 'PATCH',
		body: JSON.stringify(payload),
	});
}
