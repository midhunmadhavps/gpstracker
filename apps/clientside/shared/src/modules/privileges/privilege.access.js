export function getActionCodes(employee) {
	return employee?.actionCodes || [];
}

export function getSessionActions(employee) {
	return employee?.actions || [];
}

export function getPrivilegedScreens(employee) {
	return getSessionActions(employee)
		.filter((action) => action.userLevel)
		.map((action) => ({
			screenKey: action.pageKey || action.userLevel || action.actionCode,
			screenName: action.actionName || action.userLevel || action.actionCode,
			actionCode: action.actionCode,
			userLevel: action.userLevel || null,
			pageKey: action.pageKey || action.userLevel || action.actionCode,
		}));
}

export function hasPrivilege(employee, actionCode) {
	if (!employee || !actionCode) {
		return false;
	}

	return getActionCodes(employee).includes(actionCode);
}

export function hasScreen(employee, pageKey) {
	if (!employee || !pageKey) {
		return false;
	}

	return getSessionActions(employee).some(
		(action) => action.pageKey === pageKey || action.userLevel === pageKey || action.actionCode === pageKey
	) || getActionCodes(employee).includes(pageKey);
}
