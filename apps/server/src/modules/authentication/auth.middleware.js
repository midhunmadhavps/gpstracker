const authService = require('./auth.service');
const { readAccessToken } = require('./auth.cookies');

async function authenticateToken(req, res, next) {
    try {
        const accessToken = readAccessToken(req);

        if (!accessToken) {
            return res.status(401).json({
                message: 'Access token cookie is required.',
                code: 'ACCESS_TOKEN_MISSING',
            });
        }

        const employee = await authService.getAuthenticatedEmployee(accessToken);

        if (!employee) {
            return res.status(401).json({
                message: 'Invalid access token.',
                code: 'ACCESS_TOKEN_INVALID',
            });
        }

        req.employee = employee;
        return next();
    } catch (error) {
        if (error.code === 'ACCESS_TOKEN_EXPIRED') {
            return res.status(401).json({
                message: error.message,
                code: error.code,
            });
        }

        return next(error);
    }
}

module.exports = {
    authenticateToken,
};
