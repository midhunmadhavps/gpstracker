export const PRIVILEGE_ACTIONS = {
	DASHBOARD: 'dashboard_privilege',
	EMPLOYEES: 'employees_privilege',
	CLIENTS: 'client_privilege',
	ASSIGNMENTS: 'assignments_privilege',
	HR: 'hr_privilege',
	PRIVILEGES: 'privileges',
	MANAGERS: 'managers_privilege',
	MASTERS: 'masters_privilege',
	REPORTS: 'reports_privilege',
	TRACKING: 'tracking_privilege',
};

export const ACTION_SCREEN_MAP = {
	dashboard_privilege: 'dashboard',
	employees_privilege: 'employees',
	client_privilege: 'customers',
	assignments_privilege: 'assignments',
	hr_privilege: 'hr',
	privileges: 'privileges',
	managers_privilege: 'managers',
	masters_privilege: 'masters',
	reports_privilege: 'reports',
	tracking_privilege: 'tracking',
};

export function screenKeyFromActionCode(actionCode) {
	const code = String(actionCode || '').trim();
	if (ACTION_SCREEN_MAP[code]) {
		return ACTION_SCREEN_MAP[code];
	}

	if (code.endsWith('_privilege')) {
		const base = code.slice(0, -'_privilege'.length);
		return base === 'client' ? 'customers' : base;
	}

	return code;
}
