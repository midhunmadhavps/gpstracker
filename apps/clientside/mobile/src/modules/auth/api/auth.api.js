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
		if (error.status === 401) {
			return null;
		}

		throw error;
	}
}

export async function logoutUser() {
	try {
		return await api.post('/api/auth/logout');
	} finally {
		clearStoredCookies();
	}
}
