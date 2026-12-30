import { apiRequest } from './client.js';

function withListParams({ page = 1, pageSize = 5, search = '' } = {}) {
	const params = new URLSearchParams({
		page: String(page),
		pageSize: String(pageSize),
	});

	if (search) {
		params.set('search', search);
	}

	return params.toString();
}

export function getPrivilegeActions({ page = 1, pageSize = 5, search = '' } = {}) {
	return apiRequest(`/api/privileges?${withListParams({ page, pageSize, search })}`);
}

export function getPrivilegeGroups() {
	return apiRequest('/api/privileges/groups');
}

export function getPrivilegeDesignations(actionId) {
	return apiRequest(`/api/privileges/${actionId}/assign-designations`);
}

export function getPrivilegeAction(actionId) {
	return apiRequest(`/api/privileges/${actionId}`);
}

export function getPrivilegeAssignedGroups(actionId, { page = 1, pageSize = 5, search = '' } = {}) {
	return apiRequest(`/api/privileges/${actionId}/groups?${withListParams({ page, pageSize, search })}`);
}

export function getPrivilegeAssignedDesignations(actionId, { page = 1, pageSize = 5, search = '' } = {}) {
	return apiRequest(`/api/privileges/${actionId}/designations?${withListParams({ page, pageSize, search })}`);
}

export function getPrivilegeCustomEmployees(actionId, { page = 1, pageSize = 5, search = '' } = {}) {
	return apiRequest(`/api/privileges/${actionId}/employees?${withListParams({ page, pageSize, search })}`);
}

export function getPrivilegeAssignEmployees(actionId, { page = 1, pageSize = 5, search = '' } = {}) {
	return apiRequest(`/api/privileges/${actionId}/assign-employees?${withListParams({ page, pageSize, search })}`);
}

export function assignPrivilegeToGroups(actionId, groupIds) {
	return apiRequest(`/api/privileges/${actionId}/assign`, {
		method: 'POST',
		body: JSON.stringify({ groupIds }),
	});
}

export function assignPrivilegeToDesignations(actionId, designationIds) {
	return apiRequest(`/api/privileges/${actionId}/designation-assign`, {
		method: 'POST',
		body: JSON.stringify({ designationIds }),
	});
}

export function assignPrivilegeToEmployees(actionId, employeeIds) {
	return apiRequest(`/api/privileges/${actionId}/custom-assign`, {
		method: 'POST',
		body: JSON.stringify({ employeeIds }),
	});
}

export function deletePrivilegeGroupGrant(actionId, groupId) {
	return apiRequest(`/api/privileges/${actionId}/groups/${groupId}`, {
		method: 'DELETE',
	});
}

export function deletePrivilegeDesignationGrant(actionId, designationId) {
	return apiRequest(`/api/privileges/${actionId}/designations/${designationId}`, {
		method: 'DELETE',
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
