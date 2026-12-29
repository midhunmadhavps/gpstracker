const FALLBACK_SERVER_URL = 'http://localhost:5000';
const FALLBACK_FRONTEND_URL = 'http://localhost:5173';
const FALLBACK_MOBILE_WEB_URL = 'http://localhost:8081';

function trimUrl(value) {
    return String(value || '').trim().replace(/\/$/, '');
}

function originVariants(url) {
    const origins = [trimUrl(url)].filter(Boolean);

    try {
        const parsed = new URL(url);
        if (parsed.hostname === 'localhost') {
            parsed.hostname = '127.0.0.1';
            origins.push(parsed.origin);
        } else if (parsed.hostname === '127.0.0.1') {
            parsed.hostname = 'localhost';
            origins.push(parsed.origin);
        }
    } catch {
        return origins;
    }

    return origins;
}

function getServerUrl() {
    const configured = trimUrl(process.env.SERVER_URL);
    if (configured) {
        return configured;
    }

    const host = process.env.HOST || 'localhost';
    const port = process.env.PORT || 5000;
    return trimUrl(`http://${host}:${port}`) || FALLBACK_SERVER_URL;
}

function getFrontendUrl() {
    return trimUrl(process.env.FRONTEND_URL) || FALLBACK_FRONTEND_URL;
}

function getAllowedOrigins() {
    return [...new Set([
        ...originVariants(getFrontendUrl()),
        ...originVariants(FALLBACK_FRONTEND_URL),
        ...originVariants(FALLBACK_MOBILE_WEB_URL),
    ])];
}

function getListenPort() {
    return Number(process.env.PORT || 5000);
}

module.exports = {
    FALLBACK_SERVER_URL,
    FALLBACK_FRONTEND_URL,
    getServerUrl,
    getFrontendUrl,
    getAllowedOrigins,
    getListenPort,
};
