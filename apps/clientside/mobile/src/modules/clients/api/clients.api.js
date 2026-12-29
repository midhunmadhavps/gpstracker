import api from '../../../api/client';

export function getDashboard() {
	return api.get('/api/clients/dashboard');
}

export function getClients(search = '') {
	const query = search.trim()
		? `?search=${encodeURIComponent(search.trim())}`
		: '';
	return api.get(`/api/clients${query}`);
}

export function getClientDetails(clientId) {
	return api.get(`/api/clients/${clientId}`);
}
