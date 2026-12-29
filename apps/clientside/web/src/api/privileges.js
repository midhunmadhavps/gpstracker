import { apiRequest } from './client.js';

export function getPrivilegeActions({ page = 1, pageSize = 5 } = {}) {
	const params = new URLSearchParams({
		page: String(page),
		pageSize: String(pageSize),
	});

	return apiRequest(`/api/privileges?${params.toString()}`);
}

export function getPrivilegeEmployees() {
	return apiRequest('/api/privileges/employees');
}

export function getPrivilegeAction(actionId, { page = 1, pageSize = 5 } = {}) {
	const params = new URLSearchParams({
		page: String(page),
		pageSize: String(pageSize),
	});

	return apiRequest(`/api/privileges/${actionId}?${params.toString()}`);
}

export function assignPrivilegeToEmployees(actionId, employeeIds) {
	return apiRequest(`/api/privileges/${actionId}/assign`, {
		method: 'POST',
		body: JSON.stringify({ employeeIds }),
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
