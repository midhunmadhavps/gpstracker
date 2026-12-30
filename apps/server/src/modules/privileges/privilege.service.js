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

function toPublicDesignation(row) {
    return {
        designationId: Number(row.designation_id || row.id),
        designationName: row.designation_name || '',
        designationCode: row.designation_code || '',
        departmentId: row.department_id ? Number(row.department_id) : null,
        departmentName: row.department_name || '',
        alreadyAssigned: Boolean(row.already_assigned),
    };
}

async function listDesignationsForGrant(actionId) {
    await requireAction(actionId);
    const rows = await privilegeModel.listDesignationsForGrant(actionId);
    return {
        designations: rows.map(toPublicDesignation),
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

    await privilegeModel.grantActionToSuperAdminDesignations(actionId);

    return {
        actionId: Number(actionId),
        actionCode: payload.actionCode,
        actionName: payload.actionName,
    };
}

function toPublicActionDetail(action) {
    return {
        actionId: Number(action.id),
        actionCode: action.action_code || '',
        actionName: action.action_name || action.action_code || '',
        userLevel: action.user_level || '',
    };
}

function toPublicEmployee(row) {
    return {
        employeeId: Number(row.employee_id),
        name: row.name || row.email || '',
        email: row.email || '',
        groupId: row.group_id ? Number(row.group_id) : null,
        groupName: row.group_name || '',
        designationId: row.designation_id ? Number(row.designation_id) : null,
        designationName: row.designation_name || '',
        isActive: row.is_active !== 0 && row.is_active !== false,
        alreadyAssigned: Boolean(row.already_assigned),
    };
}

async function requireAction(actionId) {
    const action = await privilegeModel.findActionById(actionId);
    if (!action) {
        throw httpError('Privilege not found.', 404);
    }
    return action;
}

async function getPrivilegeActionDetail(actionId) {
    const action = await requireAction(actionId);
    return toPublicActionDetail(action);
}

async function listAssignedGroups(actionId, { page = 1, pageSize = 5, search = '' } = {}) {
    const action = await requireAction(actionId);
    const safePageSize = Math.min(50, Math.max(1, Number(pageSize) || 5));
    const safeSearch = String(search || '').trim();
    const total = await privilegeModel.countAssignedGroups(actionId, safeSearch);
    const totalPages = Math.max(1, Math.ceil(total / safePageSize) || 1);
    const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
    const rows = total
        ? await privilegeModel.listAssignedGroups(actionId, {
            search: safeSearch,
            limit: safePageSize,
            offset: (safePage - 1) * safePageSize,
        })
        : [];

    return {
        ...toPublicActionDetail(action),
        groups: rows.map((row) => ({
            groupId: Number(row.group_id),
            groupName: row.group_name || '',
        })),
        page: safePage,
        pageSize: safePageSize,
        total,
        totalPages,
    };
}

async function listAssignedDesignations(actionId, { page = 1, pageSize = 5, search = '' } = {}) {
    const action = await requireAction(actionId);
    const safePageSize = Math.min(50, Math.max(1, Number(pageSize) || 5));
    const safeSearch = String(search || '').trim();
    const total = await privilegeModel.countAssignedDesignations(actionId, safeSearch);
    const totalPages = Math.max(1, Math.ceil(total / safePageSize) || 1);
    const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
    const rows = total
        ? await privilegeModel.listAssignedDesignations(actionId, {
            search: safeSearch,
            limit: safePageSize,
            offset: (safePage - 1) * safePageSize,
        })
        : [];

    return {
        ...toPublicActionDetail(action),
        designations: rows.map(toPublicDesignation),
        page: safePage,
        pageSize: safePageSize,
        total,
        totalPages,
    };
}

async function listCustomEmployees(actionId, { page = 1, pageSize = 5, search = '' } = {}) {
    const action = await requireAction(actionId);
    const safePageSize = Math.min(50, Math.max(1, Number(pageSize) || 5));
    const safeSearch = String(search || '').trim();
    const total = await privilegeModel.countCustomEmployees(actionId, safeSearch);
    const totalPages = Math.max(1, Math.ceil(total / safePageSize) || 1);
    const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
    const rows = total
        ? await privilegeModel.listCustomEmployees(actionId, {
            search: safeSearch,
            limit: safePageSize,
            offset: (safePage - 1) * safePageSize,
        })
        : [];

    return {
        ...toPublicActionDetail(action),
        employees: rows.map(toPublicEmployee),
        page: safePage,
        pageSize: safePageSize,
        total,
        totalPages,
    };
}

async function listEmployeesForGrant(actionId, { page = 1, pageSize = 5, search = '' } = {}) {
    await requireAction(actionId);
    const safePageSize = Math.min(50, Math.max(1, Number(pageSize) || 5));
    const safeSearch = String(search || '').trim();
    const total = await privilegeModel.countEmployeesForGrant(safeSearch);
    const totalPages = Math.max(1, Math.ceil(total / safePageSize) || 1);
    const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
    const rows = total
        ? await privilegeModel.listEmployeesForGrant(actionId, {
            search: safeSearch,
            limit: safePageSize,
            offset: (safePage - 1) * safePageSize,
        })
        : [];

    return {
        employees: rows.map(toPublicEmployee),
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
            throw httpError('Select active departments.', 400);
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

async function assignPrivilegeToDesignations(actionId, designationIds) {
    const action = await requireAction(actionId);
    const grantedDesignations = [];

    for (const designationId of designationIds) {
        const designation = await privilegeModel.findDesignationForGrant(designationId);
        if (
            !designation
            || designation.is_active === 0
            || designation.is_active === false
            || designation.department_active === 0
            || designation.department_active === false
        ) {
            throw httpError('Select active designations.', 400);
        }

        await privilegeModel.createDesignationGrant(actionId, designation.id, designation.designation_name);
        grantedDesignations.push(toPublicDesignation(designation));
    }

    return {
        actionId: Number(action.id),
        actionName: action.action_name || action.action_code,
        grantedDesignations,
    };
}

async function assignPrivilegeToEmployees(actionId, employeeIds) {
    const action = await requireAction(actionId);
    const grantedEmployees = [];

    for (const employeeId of employeeIds) {
        const employee = await privilegeModel.findEmployeeForGrant(employeeId);
        if (!employee || employee.is_active === 0 || employee.is_active === false) {
            throw httpError('Select active employees.', 400);
        }

        await privilegeModel.createUserGrant(actionId, employee.employee_id);
        grantedEmployees.push({
            employeeId: Number(employee.employee_id),
            name: employee.name || employee.email,
            groupName: employee.group_name || '',
        });
    }

    return {
        actionId: Number(action.id),
        actionName: action.action_name || action.action_code,
        grantedEmployees,
    };
}

async function deletePrivilegeGroupGrant(actionId, groupId) {
    const action = await requireAction(actionId);
    const group = await privilegeModel.findGroupForGrant(groupId);
    if (!group) {
        throw httpError('Department not found.', 404);
    }

    const grant = await privilegeModel.findGroupGrant(actionId, groupId);
    if (!grant) {
        throw httpError('Department privilege entry not found.', 404);
    }

    await privilegeModel.deleteGroupGrant(actionId, groupId);
    return {
        actionId: Number(action.id),
        actionName: action.action_name || action.action_code,
        groupId: Number(group.id),
        groupName: group.group_name || grant.department,
    };
}

async function deletePrivilegeDesignationGrant(actionId, designationId) {
    const action = await requireAction(actionId);
    const designation = await privilegeModel.findDesignationForGrant(designationId);
    if (!designation) {
        throw httpError('Designation not found.', 404);
    }

    const grant = await privilegeModel.findDesignationGrant(actionId, designationId);
    if (!grant) {
        throw httpError('Designation privilege entry not found.', 404);
    }

    await privilegeModel.deleteDesignationGrant(actionId, designationId);
    return {
        actionId: Number(action.id),
        actionName: action.action_name || action.action_code,
        ...toPublicDesignation(designation),
    };
}

async function deletePrivilegeEmployeeGrant(actionId, employeeId) {
    const action = await requireAction(actionId);
    const employee = await privilegeModel.findEmployeeForGrant(employeeId);
    if (!employee) {
        throw httpError('Employee not found.', 404);
    }

    const grant = await privilegeModel.findUserGrant(actionId, employeeId);
    if (!grant) {
        throw httpError('Custom privilege entry not found.', 404);
    }

    await privilegeModel.deleteUserGrant(actionId, employeeId);
    return {
        actionId: Number(action.id),
        actionName: action.action_name || action.action_code,
        employeeId: Number(employee.employee_id),
        employeeName: employee.name || employee.email,
        groupId: employee.group_id ? Number(employee.group_id) : null,
        groupName: employee.group_name || '',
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
    listDesignationsForGrant,
    createPrivilegeAction,
    getPrivilegeActionDetail,
    listAssignedGroups,
    listAssignedDesignations,
    listCustomEmployees,
    listEmployeesForGrant,
    assignPrivilegeToGroups,
    assignPrivilegeToDesignations,
    assignPrivilegeToEmployees,
    deletePrivilegeGroupGrant,
    deletePrivilegeDesignationGrant,
    deletePrivilegeEmployeeGrant,
    deletePrivilegeAction,
};
