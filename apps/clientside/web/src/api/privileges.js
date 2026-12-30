import { apiRequest } from './client.js';

export function getPrivilegeActions({ page = 1, pageSize = 5, search = '' } = {}) {
	const params = new URLSearchParams({
		page: String(page),
		pageSize: String(pageSize),
	});

	if (search) {
		params.set('search', search);
	}

	return apiRequest(`/api/privileges?${params.toString()}`);
}

export function getPrivilegeGroups() {
	return apiRequest('/api/privileges/groups');
}

export function getPrivilegeAction(actionId, { page = 1, pageSize = 5 } = {}) {
	const params = new URLSearchParams({
		page: String(page),
		pageSize: String(pageSize),
	});

	return apiRequest(`/api/privileges/${actionId}?${params.toString()}`);
}

export function assignPrivilegeToGroups(actionId, groupIds) {
	return apiRequest(`/api/privileges/${actionId}/assign`, {
		method: 'POST',
		body: JSON.stringify({ groupIds }),
	});
}

export function deletePrivilegeEmployeeGrant(actionId, employeeId) {
	return apiRequest(`/api/privileges/${actionId}/employees/${employeeId}`, {
		method: 'DELETE',
	});
}

export function createPrivilegeAction(payload) {
	return apiRequest('/api/privileges', {
		method: 'POST',
		body: JSON.stringify(payload),
	});
}

export function deletePrivilegeAction(actionId) {
	return apiRequest(`/api/privileges/${actionId}`, {
		method: 'DELETE',
	});
}
