const fs = require('fs');
const path = require('path');
const appJson = require('./app.json');

const FALLBACK_SERVER_URL = 'http://localhost:5000';
const FALLBACK_FRONTEND_URL = 'http://localhost:5173';

function loadEnvFile(filePath) {
	if (!fs.existsSync(filePath)) {
		return {};
	}

	return fs.readFileSync(filePath, 'utf8').split(/\r?\n/).reduce((values, line) => {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith('#')) {
			return values;
		}

		const separatorIndex = trimmed.indexOf('=');
		if (separatorIndex === -1) {
			return values;
		}

		const key = trimmed.slice(0, separatorIndex).trim();
		const value = trimmed.slice(separatorIndex + 1).trim().replace(/^["']|["']$/g, '');
		values[key] = value;
		return values;
	}, {});
}

function trimUrl(value, fallback) {
	const configured = String(value || '').trim().replace(/\/$/, '');
	return configured || fallback;
}

const rootEnv = loadEnvFile(path.resolve(__dirname, '../../../.env'));

module.exports = {
	expo: {
		...appJson.expo,
		extra: {
			serverUrl: trimUrl(rootEnv.SERVER_URL, FALLBACK_SERVER_URL),
			frontendUrl: trimUrl(rootEnv.FRONTEND_URL, FALLBACK_FRONTEND_URL),
		},
	},
};
