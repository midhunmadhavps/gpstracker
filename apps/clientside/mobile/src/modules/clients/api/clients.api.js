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

export function startClientVisit(clientId, employeeId, location) {
	return api.post(`/api/clients/${clientId}/visits/start`, {
		employeeId,
		latitude: location.latitude,
		longitude: location.longitude,
	});
}

export function getOpenVisits() {
	return api.get('/api/clients/visits/open');
}

export function postVisitLocation(visitId, location) {
	return api.post(`/api/clients/visits/${visitId}/locations`, {
		latitude: location.latitude,
		longitude: location.longitude,
		accuracy: location.accuracy,
	});
}

export function endClientVisit(clientId, employeeId, visitProofFile) {
	const formData = new FormData();
	formData.append('employeeId', String(employeeId));
	formData.append('visitProof', visitProofFile);
	return api.post(`/api/clients/${clientId}/visits/end`, formData);
}
