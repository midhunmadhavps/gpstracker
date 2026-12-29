import { apiRequest } from './client.js';

export function getLiveLocations() {
	return apiRequest('/api/clients/visits/live');
}

export function getVisitTrail(visitId) {
	return apiRequest(`/api/clients/visits/${visitId}/locations`);
}
