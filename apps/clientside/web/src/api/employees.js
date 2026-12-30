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

export function getEmployeeDepartments() {
	return apiRequest('/api/employees/departments');
}

export function getNextEmployeeCode() {
	return apiRequest('/api/employees/next-code');
}

function toEmployeeFormData(payload, photoFile) {
	const data = new FormData();
	Object.entries(payload).forEach(([key, value]) => {
		if (value !== undefined && value !== null) {
			data.append(key, String(value));
		}
	});
	if (photoFile) {
		data.append('photo', photoFile);
	}
	return data;
}

export function getEmployee(employeeId) {
	return apiRequest(`/api/employees/${employeeId}`);
}

export function getAssignableClients(employeeId, { page = 1, pageSize = 5 } = {}) {
	const params = new URLSearchParams({
		page: String(page),
		pageSize: String(pageSize),
	});
	return apiRequest(`/api/employees/${employeeId}/clients?${params.toString()}`);
}

export function assignClientToEmployee(employeeId, clientId) {
	return apiRequest(`/api/employees/${employeeId}/clients/${clientId}`, {
		method: 'POST',
	});
}

export function unassignClientFromEmployee(employeeId, clientId) {
	return apiRequest(`/api/employees/${employeeId}/clients/${clientId}`, {
		method: 'DELETE',
	});
}

export function createEmployee(payload, photoFile) {
	return apiRequest('/api/employees', {
		method: 'POST',
		body: toEmployeeFormData(payload, photoFile),
	});
}

export function updateEmployee(employeeId, payload, photoFile) {
	return apiRequest(`/api/employees/${employeeId}`, {
		method: 'PATCH',
		body: toEmployeeFormData(payload, photoFile),
	});
}
