import { PRIVILEGE_ACTIONS, screenKeyFromActionCode } from './privilege.actions.js';

export function getActionCodes(employee) {
	return employee?.actionCodes || [];
}

export function getPrivilegedScreens(employee) {
	return employee?.screens || [];
}

export function hasPrivilege(employee, actionCode) {
	if (!employee || !actionCode) {
		return false;
	}

	if (employee.isSuperAdmin) {
		return true;
	}

	const actionCodes = getActionCodes(employee);
	if (actionCodes.includes(actionCode)) {
		return true;
	}

	const screenKey = screenKeyFromActionCode(actionCode);
	return (employee.screenKeys || []).includes(screenKey);
}

export function canOpenTracking(employee) {
	return hasPrivilege(employee, PRIVILEGE_ACTIONS.TRACKING);
}

export function canManagePrivileges(employee) {
	return hasPrivilege(employee, PRIVILEGE_ACTIONS.PRIVILEGES);
}
