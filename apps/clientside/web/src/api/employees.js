import { apiRequest } from './client.js';

export function getEmployees({ page = 1, pageSize = 5, search = '' } = {}) {
	const params = new URLSearchParams({
		page: String(page),
		pageSize: String(pageSize),
	});

	if (search) {
		params.set('search', search);
	}

	return apiRequest(`/api/employees?${params.toString()}`);
}

export function getEmployeeCategories() {
	return apiRequest('/api/employees/categories');
}

export function getEmployee(employeeId) {
	return apiRequest(`/api/employees/${employeeId}`);
}

export function createEmployee(payload) {
	return apiRequest('/api/employees', {
		method: 'POST',
		body: JSON.stringify(payload),
	});
}

export function updateEmployee(employeeId, payload) {
	return apiRequest(`/api/employees/${employeeId}`, {
		method: 'PATCH',
		body: JSON.stringify(payload),
	});
}
