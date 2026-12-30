import { apiRequest } from './client.js';

export function getEmailConfiguration() {
	return apiRequest('/api/emailConfigurations');
}

export function saveEmailConfiguration(payload) {
	return apiRequest('/api/emailConfigurations', {
		method: 'PUT',
		body: JSON.stringify(payload),
	});
}
