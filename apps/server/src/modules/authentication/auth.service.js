const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const authModel = require('./auth.model');
const privilegeService = require('../privileges/privilege.service');

function getJwtSecret() {
    if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET is required.');
    }

    return process.env.JWT_SECRET;
}

function getRefreshExpiresIn(rememberMe) {
    if (rememberMe) {
        return `${Number(process.env.REFRESH_TOKEN_REMEMBER_DAYS || 30)}d`;
    }

    return `${Number(process.env.REFRESH_TOKEN_HOURS || 8)}h`;
}

function getRefreshExpiryDate(rememberMe) {
    const expiresAt = new Date();
    const rememberDays = Number(process.env.REFRESH_TOKEN_REMEMBER_DAYS || 30);
    const sessionHours = Number(process.env.REFRESH_TOKEN_HOURS || 8);

    if (rememberMe) {
        expiresAt.setDate(expiresAt.getDate() + rememberDays);
    } else {
        expiresAt.setHours(expiresAt.getHours() + sessionHours);
    }

    return expiresAt;
}

function toPublicEmployee(employee, access = {}) {
    return {
        employeeId: Number(employee.employee_id || employee.employeeId),
        name: employee.name || null,
        email: employee.email,
        categoryId: employee.category_id
            ? Number(employee.category_id)
            : null,
        categoryName: employee.group_name || null,
        roleKey: employee.role_key || null,
        isSuperAdmin: Boolean(access.isSuperAdmin),
        screens: access.screens || [],
        screenKeys: access.screenKeys || [],
        actionCodes: access.actionCodes || [],
    };
}

function isInactive(employee) {
    return employee.is_active === 0
        || employee.is_active === false
        || employee.role_active === 0
        || employee.role_active === false;
}

function createAccessToken(employee) {
    return jwt.sign(
        {
            sub: String(employee.employee_id || employee.employeeId),
            email: employee.email,
            type: 'access',
        },
        getJwtSecret(),
        {
            expiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN || '15m',
        }
    );
}

function createRefreshToken(employee, rememberMe) {
    return jwt.sign(
        {
            sub: String(employee.employee_id || employee.employeeId),
            email: employee.email,
            rememberMe: Boolean(rememberMe),
            type: 'refresh',
        },
        getJwtSecret(),
        {
            expiresIn: getRefreshExpiresIn(rememberMe),
        }
    );
}

function verifyToken(token, expectedType) {
    try {
        const payload = jwt.verify(token, getJwtSecret());

        if (payload.type !== expectedType || !payload.sub) {
            return null;
        }

        return payload;
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            const expiredError = new Error(
                expectedType === 'access'
                    ? 'Access token expired.'
                    : 'Refresh token expired.'
            );
            expiredError.statusCode = 401;
            expiredError.code =
                expectedType === 'access'
                    ? 'ACCESS_TOKEN_EXPIRED'
                    : 'REFRESH_TOKEN_EXPIRED';
            throw expiredError;
        }

        return null;
    }
}

async function issueTokens(employee, rememberMe) {
    const access = await privilegeService.getAccessForEmployee(
        employee.employee_id || employee.employeeId
    );

    return {
        accessToken: createAccessToken(employee),
        refreshToken: createRefreshToken(employee, rememberMe),
        refreshExpiresAt: getRefreshExpiryDate(rememberMe),
        employee: toPublicEmployee(employee, access),
        rememberMe: Boolean(rememberMe),
    };
}

async function login({ email, password, rememberMe }) {
    const employee = await authModel.findEmployeeByEmail(email);

    if (!employee) {
        const error = new Error('Invalid email or password.');
        error.statusCode = 401;
        throw error;
    }

    const passwordMatches = await bcrypt.compare(password, employee.password_hash);

    if (!passwordMatches) {
        const error = new Error('Invalid email or password.');
        error.statusCode = 401;
        throw error;
    }

    if (isInactive(employee)) {
        const error = new Error('Your account is inactive. Contact Super Admin.');
        error.statusCode = 403;
        throw error;
    }

    return issueTokens(employee, rememberMe);
}

async function refreshTokens(refreshToken) {
    if (!refreshToken) {
        const error = new Error('Refresh token cookie is required.');
        error.statusCode = 401;
        throw error;
    }

    const payload = verifyToken(refreshToken, 'refresh');

    if (!payload) {
        const error = new Error('Invalid refresh token.');
        error.statusCode = 401;
        throw error;
    }

    const employee = await authModel.findEmployeeById(payload.sub);

    if (!employee || isInactive(employee)) {
        const error = new Error('Invalid refresh token.');
        error.statusCode = 401;
        throw error;
    }

    return issueTokens(employee, Boolean(payload.rememberMe));
}

async function getAuthenticatedEmployee(accessToken) {
    if (!accessToken) {
        return null;
    }

    const payload = verifyToken(accessToken, 'access');

    if (!payload) {
        return null;
    }

    const employee = await authModel.findEmployeeById(payload.sub);

    if (!employee || isInactive(employee)) {
        return null;
    }

    const access = await privilegeService.getAccessForEmployee(employee.employee_id);
    return toPublicEmployee(employee, access);
}

module.exports = {
    login,
    refreshTokens,
    getAuthenticatedEmployee,
};
