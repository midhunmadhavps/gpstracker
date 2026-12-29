import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';

const webRoot = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(webRoot, '../../..');
const FALLBACK_SERVER_URL = 'http://localhost:5000';
const FALLBACK_FRONTEND_URL = 'http://localhost:5173';

function readFrontendPort(frontendUrl) {
	try {
		const parsed = new URL(frontendUrl);
		return Number(parsed.port || 5173);
	} catch {
		return 5173;
	}
}

export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, repoRoot, '');
	const serverUrl = (env.SERVER_URL || FALLBACK_SERVER_URL).replace(/\/$/, '');
	const frontendUrl = (env.FRONTEND_URL || FALLBACK_FRONTEND_URL).replace(/\/$/, '');

	return {
		envDir: repoRoot,
		envPrefix: ['VITE_', 'SERVER_', 'FRONTEND_'],
		define: {
			'import.meta.env.SERVER_URL': JSON.stringify(serverUrl),
			'import.meta.env.FRONTEND_URL': JSON.stringify(frontendUrl),
		},
		server: {
			port: readFrontendPort(frontendUrl),
			strictPort: true,
			fs: {
				allow: [webRoot, path.resolve(webRoot, '../shared')],
			},
		},
	};
});
