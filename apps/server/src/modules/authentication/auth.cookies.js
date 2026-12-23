const ACCESS_COOKIE = 'access_token';
const REFRESH_COOKIE = 'refresh_token';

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

function readCookieHeader(req, name) {
    const cookieHeader = req.headers.cookie;

    if (!cookieHeader) {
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

function setAuthCookies(res, { accessToken, refreshToken, refreshExpiresAt }) {
    const refreshMaxAge = Math.max(new Date(refreshExpiresAt).getTime() - Date.now(), 0);

    res.cookie(ACCESS_COOKIE, accessToken, {
        ...baseCookieOptions(),
        path: '/',
        maxAge: refreshMaxAge,
    });

    res.cookie(REFRESH_COOKIE, refreshToken, {
        ...baseCookieOptions(),
        path: '/api/auth',
        maxAge: refreshMaxAge,
    });
}

function clearAuthCookies(res) {
    res.clearCookie(ACCESS_COOKIE, {
        ...baseCookieOptions(),
        path: '/',
    });

    res.clearCookie(REFRESH_COOKIE, {
        ...baseCookieOptions(),
        path: '/api/auth',
    });
}

function readAccessToken(req) {
    return readCookieHeader(req, ACCESS_COOKIE);
}

function readRefreshToken(req) {
    return readCookieHeader(req, REFRESH_COOKIE);
}

module.exports = {
    ACCESS_COOKIE,
    REFRESH_COOKIE,
    setAuthCookies,
    clearAuthCookies,
    readAccessToken,
    readRefreshToken,
};
