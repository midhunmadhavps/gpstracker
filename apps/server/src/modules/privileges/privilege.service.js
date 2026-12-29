const bcrypt = require('bcryptjs');
const privilegeModel = require('./privilege.model');
const { generatePassword } = require('../../utils/password');
const { sendCredentialsEmail } = require('../../utils/mail');
const { screenKeyFromActionCode } = require('../../config/adminScreens');

function httpError(message, statusCode) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function toPublicScreen(row) {
    if (!row?.screen_key) {
        return null;
    }

    return {
        screenId: Number(row.screen_id),
        screenKey: row.screen_key,
        screenName: row.screen_name,
        routePath: row.route_path,
        description: row.description,
        sortOrder: Number(row.sort_order || 0),
    };
}

function toPublicAction(row, screensByKey) {
    const screenKey = screenKeyFromActionCode(row.action_code);
    const screen = screensByKey[screenKey] || null;

    return {
        actionId: Number(row.id),
        actionCode: row.action_code,
        actionName: screen?.screen_name || row.action_code,
        description: screen?.description || row.user_level || '',
        screenKey,
        userLevel: row.user_level || null,
    };
}

function toPublicRole(row, actionIds = []) {
    return {
        roleId: Number(row.id),
        roleName: row.group_name,
        roleKey: row.role_key,
        description: row.description,
        isActive: Boolean(row.is_active),
        isSystem: Boolean(row.is_system),
        isSuperAdmin: Boolean(row.is_super_admin),
        actionIds,
        screenIds: actionIds,
    };
}

function toPublicUser(row) {
    return {
        userId: Number(row.employee_id),
        name: row.name,
        email: row.email,
        roleId: row.category_id ? Number(row.category_id) : null,
        roleName: row.group_name,
        roleKey: row.role_key,
        isActive: Boolean(row.is_active),
        isSuperAdmin: Boolean(row.is_super_admin),
        mustChangePassword: Boolean(row.must_change_password),
    };
}

function uniqueScreens(rows) {
    const seen = new Set();
    const screens = [];

    for (const row of rows) {
        const screen = toPublicScreen(row);
        if (!screen || seen.has(screen.screenKey)) {
            continue;
        }
        seen.add(screen.screenKey);
        screens.push(screen);
    }

    return screens.sort((left, right) => left.sortOrder - right.sortOrder);
}

async function getAccessForEmployee(employeeId) {
    const rows = await privilegeModel.listAccessForEmployee(employeeId);
    const first = rows[0] || {};
    const userActive = first.user_active !== 0 && first.user_active !== false;
    const roleActive = first.role_active !== 0 && first.role_active !== false;
    const isSuperAdmin = Boolean(first.is_super_admin) && userActive && roleActive;

    if (!userActive || !roleActive) {
        return {
            isSuperAdmin: false,
            screens: [],
            screenKeys: [],
            actionCodes: [],
        };
    }

    if (isSuperAdmin) {
        const screens = (await privilegeModel.listScreens()).map(toPublicScreen);
        const actions = await privilegeModel.listActions();
        return {
            isSuperAdmin: true,
            screens,
            screenKeys: screens.map((screen) => screen.screenKey),
            actionCodes: actions.map((action) => action.action_code),
        };
    }

    const actionCodes = [...new Set(rows.map((row) => row.action_code).filter(Boolean))];
    const screens = uniqueScreens(rows);

    return {
        isSuperAdmin: false,
        screens,
        screenKeys: screens.map((screen) => screen.screenKey),
        actionCodes,
    };
}

async function getCatalog() {
    const [screens, actions, roles] = await Promise.all([
        privilegeModel.listScreens(),
        privilegeModel.listActions(),
        privilegeModel.listRoles(),
    ]);
    const screensByKey = Object.fromEntries(screens.map((screen) => [screen.screen_key, screen]));
    const publicActions = actions.map((action) => toPublicAction(action, screensByKey));

    const rolesWithActions = [];
    for (const role of roles) {
        const actionIds = role.is_super_admin
            ? publicActions.map((action) => action.actionId)
            : await privilegeModel.listGroupActionIds(role.id);
        rolesWithActions.push(toPublicRole(role, actionIds));
    }

    return {
        screens: screens.map(toPublicScreen),
        actions: publicActions,
        roles: rolesWithActions,
        users: (await privilegeModel.listUsers()).map(toPublicUser),
    };
}

async function createRole(payload, actor) {
    if (!actor.isSuperAdmin) {
        throw httpError('Only Super Admin can create roles.', 403);
    }

    try {
        const roleId = await privilegeModel.createRole(payload);
        return { roleId };
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            throw httpError('Role name or key already exists.', 400);
        }
        throw error;
    }
}

async function updateRole(roleId, payload, actor) {
    if (!actor.isSuperAdmin) {
        throw httpError('Only Super Admin can update roles.', 403);
    }

    const role = await privilegeModel.findRoleById(roleId);
    if (!role) {
        throw httpError('Role not found.', 404);
    }
    if (role.is_super_admin && payload.isActive === false) {
        throw httpError('Super Admin role cannot be deactivated.', 400);
    }

    try {
        await privilegeModel.updateRole(roleId, payload);
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            throw httpError('Role name already exists.', 400);
        }
        throw error;
    }
}

async function saveRoleScreens(roleId, actionIds, actor) {
    const role = await privilegeModel.findRoleById(roleId);
    if (!role) {
        throw httpError('Role not found.', 404);
    }
    if (role.is_super_admin) {
        throw httpError('Super Admin already has every privilege.', 400);
    }
    if (!actor.isSuperAdmin && !actor.screenKeys.includes('privileges') && !actor.actionCodes?.includes('privileges')) {
        throw httpError('You do not have privilege to change role screens.', 403);
    }

    const actions = await privilegeModel.listActions();
    const validIds = new Set(actions.map((action) => Number(action.id)));
    const uniqueIds = [...new Set((actionIds || []).map(Number))].filter((id) => validIds.has(id));

    if (!actor.isSuperAdmin) {
        const privilegeAction = actions.find((action) => action.action_code === 'privileges');
        const currentIds = await privilegeModel.listGroupActionIds(roleId);
        const privilegeId = privilegeAction ? Number(privilegeAction.id) : null;

        if (privilegeId && uniqueIds.includes(privilegeId) && !currentIds.includes(privilegeId)) {
            throw httpError('Only Super Admin can grant the Roles & Privileges screen.', 403);
        }

        if (privilegeId && currentIds.includes(privilegeId) && !uniqueIds.includes(privilegeId)) {
            throw httpError('Only Super Admin can remove the Roles & Privileges screen.', 403);
        }
    }

    await privilegeModel.replaceGroupActions(roleId, role.group_name, uniqueIds);
}

async function createUser(payload, actor) {
    const role = await privilegeModel.findRoleById(payload.roleId);
    if (!role || !role.is_active) {
        throw httpError('Select an active role.', 400);
    }
    if (role.is_super_admin && !actor.isSuperAdmin) {
        throw httpError('Only Super Admin can create another Super Admin.', 403);
    }
    if (await privilegeModel.findUserByEmail(payload.email)) {
        throw httpError('Email already exists.', 400);
    }

    const password = generatePassword();
    const userId = await privilegeModel.createUser({
        name: payload.name,
        email: payload.email,
        roleId: payload.roleId,
        passwordHash: await bcrypt.hash(password, 12),
    });

    const mail = await sendCredentialsEmail({
        to: payload.email,
        name: payload.name,
        password,
        roleName: role.group_name,
    });

    return {
        userId,
        email: payload.email,
        password,
        emailSent: mail.sent,
        emailMessage: mail.reason || 'Login details were emailed.',
    };
}

async function updateUser(userId, payload, actor) {
    const user = await privilegeModel.findUserById(userId);
    if (!user) {
        throw httpError('User not found.', 404);
    }
    if (user.is_super_admin && payload.isActive === false) {
        throw httpError('Super Admin cannot be deactivated.', 400);
    }
    if (user.is_super_admin && !actor.isSuperAdmin) {
        throw httpError('Only Super Admin can update a Super Admin account.', 403);
    }
    if (payload.roleId) {
        const role = await privilegeModel.findRoleById(payload.roleId);
        if (!role || !role.is_active) {
            throw httpError('Select an active role.', 400);
        }
        if (role.is_super_admin && !actor.isSuperAdmin) {
            throw httpError('Only Super Admin can assign the Super Admin role.', 403);
        }
        if (user.is_super_admin && !role.is_super_admin) {
            throw httpError('Super Admin role cannot be changed.', 400);
        }
    }

    await privilegeModel.updateUser(userId, payload);
}

async function resetPassword(userId, actor) {
    const user = await privilegeModel.findUserById(userId);
    if (!user) {
        throw httpError('User not found.', 404);
    }
    if (user.is_super_admin && !actor.isSuperAdmin) {
        throw httpError('Only Super Admin can reset a Super Admin password.', 403);
    }

    const password = generatePassword();
    await privilegeModel.updatePassword(userId, await bcrypt.hash(password, 12));
    const mail = await sendCredentialsEmail({
        to: user.email,
        name: user.name,
        password,
        roleName: user.group_name,
        reset: true,
    });

    return {
        email: user.email,
        password,
        emailSent: mail.sent,
        emailMessage: mail.reason || 'The new password was emailed.',
    };
}

module.exports = {
    getAccessForEmployee,
    getCatalog,
    createRole,
    updateRole,
    saveRoleScreens,
    createUser,
    updateUser,
    resetPassword,
};
