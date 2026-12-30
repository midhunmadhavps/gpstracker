import { API_BASE_URL } from './config.js';
import { apiRequest, parseResponse } from './client.js';

export async function downloadClientBulkTemplate() {
	const response = await fetch(`${API_BASE_URL}/api/clientBulkUpload/template`, {
		credentials: 'include',
		headers: {
			'X-Client-App': 'web',
		},
	});

	if (!response.ok) {
		const data = await response.json().catch(() => ({}));
		throw new Error(data.message || 'Unable to download the Excel template.');
	}

	const blob = await response.blob();
	const url = URL.createObjectURL(blob);
	const link = document.createElement('a');
	link.href = url;
	link.download = 'client-bulk-upload-template.xlsx';
	document.body.appendChild(link);
	link.click();
	link.remove();
	URL.revokeObjectURL(url);
}

export function previewClientBulkUpload(file) {
	const data = new FormData();
	data.append('file', file);
	return apiRequest('/api/clientBulkUpload/preview', {
		method: 'POST',
		body: data,
	});
}

export function saveClientBulkUpload(clients) {
	return apiRequest('/api/clientBulkUpload/save', {
		method: 'POST',
		body: JSON.stringify({ clients }),
	});
}
