const bcrypt = require('bcryptjs');
const privilegeModel = require('./privilege.model');
const { generatePassword } = require('../../utils/password');
const { sendCredentialsEmail } = require('../../utils/mail');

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

function toPublicRole(row, screenIds = []) {
    return {
        roleId: Number(row.id),
        roleName: row.group_name,
        roleKey: row.role_key,
        description: row.description,
        isActive: Boolean(row.is_active),
        isSystem: Boolean(row.is_system),
        isSuperAdmin: Boolean(row.is_super_admin),
        screenIds,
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

async function getAccessForEmployee(employeeId) {
    const rows = await privilegeModel.listScreensForEmployee(employeeId);
    const first = rows[0] || {};
    const userActive = first.user_active !== 0 && first.user_active !== false;
    const roleActive = first.role_active !== 0 && first.role_active !== false;
    const isSuperAdmin = Boolean(first.is_super_admin) && userActive && roleActive;

    if (!userActive || !roleActive) {
        return {
            isSuperAdmin: false,
            screens: [],
            screenKeys: [],
        };
    }

    const screens = isSuperAdmin
        ? (await privilegeModel.listScreens()).map(toPublicScreen)
        : rows.map(toPublicScreen).filter(Boolean);

    return {
        isSuperAdmin,
        screens,
        screenKeys: screens.map((screen) => screen.screenKey),
    };
}

async function getCatalog() {
    const [screens, roles] = await Promise.all([
        privilegeModel.listScreens(),
        privilegeModel.listRoles(),
    ]);

    const rolesWithScreens = [];
    for (const role of roles) {
        const screenIds = role.is_super_admin
            ? screens.map((screen) => Number(screen.screen_id))
            : await privilegeModel.listRoleScreenIds(role.id);
        rolesWithScreens.push(toPublicRole(role, screenIds));
    }

    return {
        screens: screens.map(toPublicScreen),
        roles: rolesWithScreens,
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

async function saveRoleScreens(roleId, screenIds, actor) {
    const role = await privilegeModel.findRoleById(roleId);
    if (!role) {
        throw httpError('Role not found.', 404);
    }
    if (role.is_super_admin) {
        throw httpError('Super Admin already has every screen.', 400);
    }
    if (!actor.isSuperAdmin && !actor.screenKeys.includes('privileges')) {
        throw httpError('You do not have privilege to change role screens.', 403);
    }

    const screens = await privilegeModel.listScreens();
    const validIds = new Set(screens.map((screen) => Number(screen.screen_id)));
    const uniqueIds = [...new Set((screenIds || []).map(Number))].filter((id) => validIds.has(id));

    if (!actor.isSuperAdmin) {
        const privilegeScreen = screens.find((screen) => screen.screen_key === 'privileges');
        const currentIds = await privilegeModel.listRoleScreenIds(roleId);
        const privilegeId = privilegeScreen ? Number(privilegeScreen.screen_id) : null;

        if (privilegeId && uniqueIds.includes(privilegeId) && !currentIds.includes(privilegeId)) {
            throw httpError('Only Super Admin can grant the Roles & Privileges screen.', 403);
        }

        if (privilegeId && currentIds.includes(privilegeId) && !uniqueIds.includes(privilegeId)) {
            throw httpError('Only Super Admin can remove the Roles & Privileges screen.', 403);
        }
    }

    await privilegeModel.replaceRoleScreens(roleId, uniqueIds);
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
