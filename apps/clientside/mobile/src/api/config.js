import Constants from 'expo-constants';
import { Platform } from 'react-native';

const FALLBACK_SERVER_URL =
	Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';
const FALLBACK_FRONTEND_URL = 'http://localhost:5173';

function trimUrl(value) {
	return String(value || '').trim().replace(/\/$/, '');
}

function resolveServerUrl() {
	const configured = trimUrl(Constants.expoConfig?.extra?.serverUrl);

	if (!configured) {
		return FALLBACK_SERVER_URL;
	}

	if (Platform.OS === 'android') {
		return configured.replace('localhost', '10.0.2.2').replace('127.0.0.1', '10.0.2.2');
	}

	return configured;
}

export const SERVER_URL = resolveServerUrl();
export const FRONTEND_URL =
	trimUrl(Constants.expoConfig?.extra?.frontendUrl) || FALLBACK_FRONTEND_URL;
