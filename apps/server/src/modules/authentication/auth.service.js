const crypto = require('crypto');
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
        departmentId: employee.department_id
            ? Number(employee.department_id)
            : null,
        departmentName: employee.department_name || null,
        designationId: employee.designation_id
            ? Number(employee.designation_id)
            : null,
        designationName: employee.designation_name || null,
        designationCode: employee.designation_code || null,
        categoryName: employee.department_name || null,
        isSuperAdmin: Boolean(access.isSuperAdmin),
        screens: access.screens || [],
        screenKeys: access.screenKeys || [],
        actionCodes: access.actionCodes || [],
        actions: access.actions || [],
    };
}

function parseJson(value, fallback) {
    if (Array.isArray(value)) {
        return value;
    }

    if (typeof value === 'string') {
        try {
            return JSON.parse(value);
        } catch {
            return fallback;
        }
    }

    return fallback;
}

function accessFromSession(session) {
    const actions = parseJson(session.actions_json, []);
    const actionCodes = parseJson(session.action_codes, []);
    const screens = actions.map((action) => ({
        screenKey: action.pageKey || action.userLevel || action.actionCode,
        screenName: action.actionName || action.userLevel || action.actionCode,
        actionCode: action.actionCode,
        userLevel: action.userLevel || null,
        pageKey: action.pageKey || action.userLevel || action.actionCode,
    }));

    return {
        actionCodes,
        actions,
        screens,
        screenKeys: screens.map((screen) => screen.screenKey),
    };
}

function isInactive(employee) {
    return employee.is_active === 0
        || employee.is_active === false
        || employee.role_active === 0
        || employee.role_active === false;
}

function createAccessToken(employee, sessionToken) {
    return jwt.sign(
        {
            sub: String(employee.employee_id || employee.employeeId),
            email: employee.email,
            type: 'access',
            sid: sessionToken,
        },
        getJwtSecret(),
        {
            expiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN || '15m',
        }
    );
}

function createRefreshToken(employee, rememberMe, sessionToken) {
    return jwt.sign(
        {
            sub: String(employee.employee_id || employee.employeeId),
            email: employee.email,
            rememberMe: Boolean(rememberMe),
            type: 'refresh',
            sid: sessionToken,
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

async function issueTokens(employee, rememberMe, clientApp, existingSession) {
    const sessionToken = existingSession?.session_token || crypto.randomBytes(32).toString('hex');
    const access = existingSession
        ? {
            isSuperAdmin: Boolean(employee.is_super_admin),
            ...accessFromSession(existingSession),
        }
        : await privilegeService.getAccessForEmployee(
            employee.employee_id || employee.employeeId
        );
    const refreshExpiresAt = getRefreshExpiryDate(rememberMe);

    if (!existingSession) {
        await authModel.createSession({
            employeeId: employee.employee_id || employee.employeeId,
            clientApp,
            sessionToken,
            actionCodes: access.actionCodes,
            actions: access.actions,
            expiresAt: refreshExpiresAt,
        });
    }

    return {
        accessToken: createAccessToken(employee, sessionToken),
        refreshToken: createRefreshToken(employee, rememberMe, sessionToken),
        refreshExpiresAt,
        employee: toPublicEmployee(employee, access),
        rememberMe: Boolean(rememberMe),
    };
}

async function login({ email, password, rememberMe, clientApp }) {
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

    return issueTokens(employee, rememberMe, clientApp);
}

async function refreshTokens(refreshToken, clientApp) {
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
    const session = payload.sid ? await authModel.findSession(payload.sid) : null;

    if (!employee || isInactive(employee) || !session || Number(session.employee_id) !== Number(employee.employee_id)) {
        const error = new Error('Invalid refresh token.');
        error.statusCode = 401;
        throw error;
    }

    return issueTokens(employee, Boolean(payload.rememberMe), clientApp, session);
}

async function getAuthenticatedEmployee(accessToken) {
    if (!accessToken) {
        return null;
    }

    const payload = verifyToken(accessToken, 'access');

    if (!payload?.sid) {
        return null;
    }

    const employee = await authModel.findEmployeeById(payload.sub);
    const session = await authModel.findSession(payload.sid);

    if (!employee || isInactive(employee) || !session || Number(session.employee_id) !== Number(employee.employee_id)) {
        return null;
    }

    const access = accessFromSession(session);
    return toPublicEmployee(employee, {
        ...access,
        isSuperAdmin: Boolean(employee.is_super_admin),
    });
}

async function logout(accessToken, refreshToken) {
    const accessPayload = accessToken ? verifyToken(accessToken, 'access') : null;
    const refreshPayload = !accessPayload && refreshToken
        ? verifyToken(refreshToken, 'refresh')
        : null;
    const sessionToken = accessPayload?.sid || refreshPayload?.sid;

    await authModel.deleteSession(sessionToken);
}

module.exports = {
    login,
    refreshTokens,
    getAuthenticatedEmployee,
    logout,
};
