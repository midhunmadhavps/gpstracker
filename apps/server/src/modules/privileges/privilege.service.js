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

module.exports = {
    sessionHasAction,
    sessionHasScreen,
    getAccessForEmployee,
};
