const FALLBACK_SERVER_URL = 'http://localhost:5000';
const FALLBACK_FRONTEND_URL = 'http://localhost:5173';

function trimUrl(value) {
	return String(value || '').trim().replace(/\/$/, '');
}

export const API_BASE_URL = trimUrl(import.meta.env.SERVER_URL) || FALLBACK_SERVER_URL;
export const FRONTEND_URL = trimUrl(import.meta.env.FRONTEND_URL) || FALLBACK_FRONTEND_URL;
