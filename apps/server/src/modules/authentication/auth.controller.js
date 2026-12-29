const authService = require('./auth.service');
const { validateLoginPayload } = require('./auth.validation');
const {
    setAuthCookies,
    clearAuthCookies,
    readAccessToken,
    readRefreshToken,
} = require('./auth.cookies');

function sendAuthSuccess(req, res, result, message) {
    setAuthCookies(req, res, result);

    return res.status(200).json({
        message,
        employee: result.employee,
    });
}

async function login(req, res, next) {
    try {
        const validation = validateLoginPayload(req.body);

        if (!validation.isValid) {
            return res.status(400).json({
                message: 'Validation failed.',
                errors: validation.errors,
            });
        }

        const result = await authService.login({
            ...validation.value,
            clientApp: req.clientApp,
        });
        return sendAuthSuccess(req, res, result, 'Login successful.');
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({
                message: error.message,
            });
        }

        return next(error);
    }
}

async function refresh(req, res, next) {
    try {
        const result = await authService.refreshTokens(readRefreshToken(req), req.clientApp);
        return sendAuthSuccess(req, res, result, 'Token refreshed.');
    } catch (error) {
        clearAuthCookies(req, res);

        if (error.statusCode) {
            return res.status(error.statusCode).json({
                message: error.message,
                code: error.code,
            });
        }

        return next(error);
    }
}

async function logout(req, res) {
    try {
        await authService.logout(readAccessToken(req), readRefreshToken(req));
    } catch {
        // Cookies are cleared even if the session row is already gone.
    }

    clearAuthCookies(req, res);

    return res.status(200).json({
        message: 'Logout successful.',
    });
}

async function me(req, res) {
    return res.status(200).json({
        employee: req.employee,
    });
}

module.exports = {
    login,
    refresh,
    logout,
    me,
};
