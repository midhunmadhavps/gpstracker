import { apiRequest } from './client.js';

export function getPrivilegeCatalog() {
	return apiRequest('/api/privileges');
}

export function createRole(payload) {
	return apiRequest('/api/privileges/roles', {
		method: 'POST',
		body: JSON.stringify(payload),
	});
}

export function updateRole(roleId, payload) {
	return apiRequest(`/api/privileges/roles/${roleId}`, {
		method: 'PATCH',
		body: JSON.stringify(payload),
	});
}

export function saveRoleScreens(roleId, screenIds) {
	return apiRequest(`/api/privileges/roles/${roleId}/screens`, {
		method: 'PUT',
		body: JSON.stringify({ screenIds }),
	});
}

export function createPrivilegeUser(payload) {
	return apiRequest('/api/privileges/users', {
		method: 'POST',
		body: JSON.stringify(payload),
	});
}

export function updatePrivilegeUser(userId, payload) {
	return apiRequest(`/api/privileges/users/${userId}`, {
		method: 'PATCH',
		body: JSON.stringify(payload),
	});
}

export function resetPrivilegePassword(userId) {
	return apiRequest(`/api/privileges/users/${userId}/reset-password`, {
		method: 'POST',
	});
}
