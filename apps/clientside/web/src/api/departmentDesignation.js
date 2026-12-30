import { apiRequest } from './client.js';

function listParams({ page = 1, pageSize = 5, search = '' } = {}) {
	const params = new URLSearchParams({
		page: String(page),
		pageSize: String(pageSize),
	});

	if (search) {
		params.set('search', search);
	}

	return params.toString();
}

export function getDepartments(query) {
	return apiRequest(`/api/departmentDesignation/departments?${listParams(query)}`);
}

export function getDepartmentOptions() {
	return apiRequest('/api/departmentDesignation/department-options');
}

export function createDepartment(payload) {
	return apiRequest('/api/departmentDesignation/departments', {
		method: 'POST',
		body: JSON.stringify(payload),
	});
}

export function updateDepartment(departmentId, payload) {
	return apiRequest(`/api/departmentDesignation/departments/${departmentId}`, {
		method: 'PATCH',
		body: JSON.stringify(payload),
	});
}

export function deleteDepartment(departmentId) {
	return apiRequest(`/api/departmentDesignation/departments/${departmentId}`, {
		method: 'DELETE',
	});
}

export function getDesignations(query) {
	return apiRequest(`/api/departmentDesignation/designations?${listParams(query)}`);
}

export function createDesignation(payload) {
	return apiRequest('/api/departmentDesignation/designations', {
		method: 'POST',
		body: JSON.stringify(payload),
	});
}

export function updateDesignation(designationId, payload) {
	return apiRequest(`/api/departmentDesignation/designations/${designationId}`, {
		method: 'PATCH',
		body: JSON.stringify(payload),
	});
}

export function deleteDesignation(designationId) {
	return apiRequest(`/api/departmentDesignation/designations/${designationId}`, {
		method: 'DELETE',
	});
}
