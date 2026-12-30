const privilegeModel = require('./privilege.model');

function actionLabel(value) {
    return String(value || '')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function toPublicAction(row) {
    const actionCode = row.action_code;
    const userLevel = row.user_level || null;

    return {
        actionId: Number(row.action_id || row.id),
        actionCode,
        userLevel,
        actionName: row.action_name || actionLabel(userLevel || actionCode),
        pageKey: userLevel || actionCode,
    };
}

function uniqueActions(rows) {
    const seen = new Set();
    const actions = [];

    for (const row of rows) {
        if (!row?.action_code || seen.has(row.action_code)) {
            continue;
        }
        seen.add(row.action_code);
        actions.push(toPublicAction(row));
    }

    return actions;
}

function screensFromActions(actions) {
    return actions.map((action) => ({
        screenKey: action.pageKey,
        screenName: action.actionName,
        actionCode: action.actionCode,
        userLevel: action.userLevel,
    }));
}

function sessionHasAction(employee, actionCode) {
    return Boolean(actionCode) && (employee?.actionCodes || []).includes(actionCode);
}

function sessionHasScreen(employee, pageKey) {
    return (employee?.actions || []).some(
        (item) => item.pageKey === pageKey || item.userLevel === pageKey || item.actionCode === pageKey
    ) || (employee?.actionCodes || []).includes(pageKey);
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
            actions: [],
        };
    }

    const actionRows = isSuperAdmin
        ? await privilegeModel.listActions()
        : rows;
    const actions = uniqueActions(actionRows);
    const screens = screensFromActions(actions);

    return {
        isSuperAdmin,
        screens,
        screenKeys: screens.map((screen) => screen.screenKey),
        actionCodes: actions.map((action) => action.actionCode),
        actions,
    };
}

async function listPrivilegeActions({ page = 1, pageSize = 5, search = '' } = {}) {
    const safePageSize = Math.min(50, Math.max(1, Number(pageSize) || 5));
    const safeSearch = String(search || '').trim();
    const total = await privilegeModel.countActions(safeSearch);
    const totalPages = Math.max(1, Math.ceil(total / safePageSize));
    const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
    const rows = await privilegeModel.listActionNames({
        search: safeSearch,
        limit: safePageSize,
        offset: (safePage - 1) * safePageSize,
    });

    return {
        actions: rows.map((row) => ({
            actionId: Number(row.id),
            actionCode: row.action_code || '',
            actionName: row.action_name || '',
            userLevel: row.user_level || '',
        })),
        page: safePage,
        pageSize: safePageSize,
        total,
        totalPages,
    };
}

function httpError(message, statusCode) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

async function listGroupsForGrant() {
    const rows = await privilegeModel.listGroupsForGrant();
    return {
        groups: rows.map((row) => ({
            groupId: Number(row.id),
            groupName: row.group_name,
            isSuperAdmin: Boolean(row.is_super_admin),
        })),
    };
}

async function createPrivilegeAction(payload) {
    if (await privilegeModel.findActionByCode(payload.actionCode)) {
        throw httpError('Action code already exists.', 400);
    }

    const actionId = await privilegeModel.createAction({
        actionCode: payload.actionCode,
        actionName: payload.actionName,
    });

    return {
        actionId: Number(actionId),
        actionCode: payload.actionCode,
        actionName: payload.actionName,
    };
}

async function getPrivilegeActionDetail(actionId, { page = 1, pageSize = 5 } = {}) {
    const action = await privilegeModel.findActionById(actionId);
    if (!action) {
        throw httpError('Privilege not found.', 404);
    }

    const safePageSize = Math.min(50, Math.max(1, Number(pageSize) || 5));
    const total = await privilegeModel.countEmployeesForAction(actionId);
    const totalPages = Math.max(1, Math.ceil(total / safePageSize) || 1);
    const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
    const rows = total
        ? await privilegeModel.listEmployeesForAction(actionId, {
            limit: safePageSize,
            offset: (safePage - 1) * safePageSize,
        })
        : [];

    return {
        actionId: Number(action.id),
        actionCode: action.action_code || '',
        actionName: action.action_name || action.action_code || '',
        userLevel: action.user_level || '',
        employees: rows.map((row) => ({
            employeeId: Number(row.employee_id),
            name: row.name || row.email || '',
            email: row.email || '',
            groupId: row.group_id ? Number(row.group_id) : null,
            groupName: row.group_name || '',
            isActive: row.is_active !== 0 && row.is_active !== false,
        })),
        page: safePage,
        pageSize: safePageSize,
        total,
        totalPages,
    };
}

async function assignPrivilegeToGroups(actionId, groupIds) {
    const action = await privilegeModel.findActionById(actionId);
    if (!action) {
        throw httpError('Privilege not found.', 404);
    }

    const grantedGroups = [];

    for (const groupId of groupIds) {
        const group = await privilegeModel.findGroupForGrant(groupId);
        if (!group || group.is_active === 0 || group.is_active === false) {
            throw httpError('Select active groups.', 400);
        }

        await privilegeModel.createGroupGrant(actionId, group.id, group.group_name);
        grantedGroups.push({
            groupId: Number(group.id),
            groupName: group.group_name,
        });
    }

    return {
        actionId: Number(action.id),
        actionName: action.action_name || action.action_code,
        grantedGroups,
    };
}

async function deletePrivilegeEmployeeGrant(actionId, employeeId) {
    const action = await privilegeModel.findActionById(actionId);
    if (!action) {
        throw httpError('Privilege not found.', 404);
    }

    const employee = await privilegeModel.findEmployeeForGrant(employeeId);
    if (!employee) {
        throw httpError('Employee not found.', 404);
    }
    if (!employee.group_id) {
        throw httpError('The employee has no category privilege entry.', 400);
    }

    const grant = await privilegeModel.findGroupGrant(actionId, employee.group_id);
    if (!grant) {
        throw httpError('Privilege group entry not found.', 404);
    }

    await privilegeModel.deleteGroupGrant(actionId, employee.group_id);
    return {
        actionId: Number(action.id),
        actionName: action.action_name || action.action_code,
        employeeId: Number(employee.employee_id),
        employeeName: employee.name || employee.email,
        groupId: Number(employee.group_id),
        groupName: employee.group_name || grant.customer_group,
    };
}

async function deletePrivilegeAction(actionId) {
    const action = await privilegeModel.findActionById(actionId);
    if (!action) {
        throw httpError('Privilege not found.', 404);
    }
    if (action.action_code === 'privileges' || action.user_level === 'privileges') {
        throw httpError('The Privileges action cannot be deleted.', 400);
    }

    const removedGroupCount = await privilegeModel.deleteActionAndGroupGrants(actionId);
    return {
        actionId: Number(action.id),
        actionName: action.action_name || action.action_code,
        removedGroupCount,
    };
}

module.exports = {
    sessionHasAction,
    sessionHasScreen,
    getAccessForEmployee,
    listPrivilegeActions,
    listGroupsForGrant,
    createPrivilegeAction,
    getPrivilegeActionDetail,
    assignPrivilegeToGroups,
    deletePrivilegeEmployeeGrant,
    deletePrivilegeAction,
};
