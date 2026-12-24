import api, { clearStoredCookies } from '../../../api/client';

export async function loginUser(email, password, rememberMe = false) {
	return api.post('/api/auth/login', {
		email,
		password,
		rememberMe,
	});
}

export async function getCurrentEmployee() {
	try {
		return await api.get('/api/auth/me');
	} catch (error) {
		if (error.status !== 401) {
			throw error;
		}

		try {
			await api.post('/api/auth/refresh');
			return await api.get('/api/auth/me');
		} catch (refreshError) {
			if (refreshError.status === 401) {
				return null;
			}

			throw refreshError;
		}
	}
}

export async function logoutUser() {
	try {
		return await api.post('/api/auth/logout');
	} finally {
		clearStoredCookies();
	}
}
