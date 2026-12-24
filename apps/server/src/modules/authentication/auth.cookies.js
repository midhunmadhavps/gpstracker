const CLIENT_COOKIES = {
    web: {
        access: 'web_access_token',
        refresh: 'web_refresh_token',
    },
    mobile: {
        access: 'mobile_access_token',
        refresh: 'mobile_refresh_token',
    },
};

const LEGACY_ACCESS_COOKIE = 'access_token';
const LEGACY_REFRESH_COOKIE = 'refresh_token';

function isProduction() {
    return process.env.NODE_ENV === 'production';
}

function baseCookieOptions() {
    return {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProduction(),
    };
}

function getClientCookies(req) {
    return CLIENT_COOKIES[req.clientApp] || null;
}

function readCookieHeader(req, name) {
    const cookieHeader = req.headers.cookie;

    if (!cookieHeader || !name) {
        return null;
    }

    const cookies = cookieHeader.split(';');

    for (const cookie of cookies) {
        const [key, ...valueParts] = cookie.trim().split('=');

        if (key === name) {
            return decodeURIComponent(valueParts.join('='));
        }
    }

    return null;
}

function clearLegacyCookies(res) {
    res.clearCookie(LEGACY_ACCESS_COOKIE, {
        ...baseCookieOptions(),
        path: '/',
    });

    res.clearCookie(LEGACY_REFRESH_COOKIE, {
        ...baseCookieOptions(),
        path: '/api/auth',
    });
}

function setAuthCookies(req, res, { accessToken, refreshToken, refreshExpiresAt }) {
    const cookies = getClientCookies(req);

    if (!cookies) {
        return;
    }

    const refreshMaxAge = Math.max(new Date(refreshExpiresAt).getTime() - Date.now(), 0);

    clearLegacyCookies(res);

    res.cookie(cookies.access, accessToken, {
        ...baseCookieOptions(),
        path: '/',
        maxAge: refreshMaxAge,
    });

    res.cookie(cookies.refresh, refreshToken, {
        ...baseCookieOptions(),
        path: '/api/auth',
        maxAge: refreshMaxAge,
    });
}

function clearAuthCookies(req, res) {
    const cookies = getClientCookies(req);

    clearLegacyCookies(res);

    if (!cookies) {
        return;
    }

    res.clearCookie(cookies.access, {
        ...baseCookieOptions(),
        path: '/',
    });

    res.clearCookie(cookies.refresh, {
        ...baseCookieOptions(),
        path: '/api/auth',
    });
}

function readAccessToken(req) {
    const cookies = getClientCookies(req);
    return cookies ? readCookieHeader(req, cookies.access) : null;
}

function readRefreshToken(req) {
    const cookies = getClientCookies(req);
    return cookies ? readCookieHeader(req, cookies.refresh) : null;
}

module.exports = {
    CLIENT_COOKIES,
    setAuthCookies,
    clearAuthCookies,
    readAccessToken,
    readRefreshToken,
};
