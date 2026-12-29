const adminScreens = [
    {
        key: 'dashboard',
        actionCode: 'dashboard_privilege',
        name: 'Dashboard',
        path: '/dashboard',
        description: 'Overview of people, customers, and daily activity.',
        sortOrder: 10,
    },
    {
        key: 'employees',
        actionCode: 'employees_privilege',
        name: 'Employees',
        path: '/employees',
        description: 'Create and manage employee records.',
        sortOrder: 20,
    },
    {
        key: 'customers',
        actionCode: 'client_privilege',
        name: 'Customers',
        path: '/customers',
        description: 'Manage customer locations and contact details.',
        sortOrder: 30,
    },
    {
        key: 'assignments',
        actionCode: 'assignments_privilege',
        name: 'Assignments',
        path: '/assignments',
        description: 'Assign customers to field employees.',
        sortOrder: 40,
    },
    {
        key: 'hr',
        actionCode: 'hr_privilege',
        name: 'Human Resource',
        path: '/hr',
        description: 'Review HR requests and employee support items.',
        sortOrder: 50,
    },
    {
        key: 'privileges',
        actionCode: 'privileges',
        name: 'Roles & Privileges',
        path: '/privileges',
        description: 'Create roles, grant screens, add people, and reset passwords.',
        sortOrder: 60,
    },
    {
        key: 'managers',
        actionCode: 'managers_privilege',
        name: 'Managers',
        path: '/managers',
        description: 'View reporting managers and team structure.',
        sortOrder: 70,
    },
    {
        key: 'masters',
        actionCode: 'masters_privilege',
        name: 'Masters',
        path: '/masters',
        description: 'Maintain departments, designations, and other masters.',
        sortOrder: 80,
    },
    {
        key: 'reports',
        actionCode: 'reports_privilege',
        name: 'Reports',
        path: '/reports',
        description: 'View and export daily field reports.',
        sortOrder: 90,
    },
    {
        key: 'tracking',
        actionCode: 'tracking_privilege',
        name: 'Live tracking',
        path: '/tracking',
        description: 'Watch live employee locations.',
        sortOrder: 100,
    },
];

function screenKeyFromActionCode(actionCode) {
    const code = String(actionCode || '').trim();
    const matched = adminScreens.find(
        (screen) => screen.actionCode === code || screen.key === code
    );

    if (matched) {
        return matched.key;
    }

    if (code.endsWith('_privilege')) {
        const base = code.slice(0, -'_privilege'.length);
        return base === 'client' ? 'customers' : base;
    }

    return code;
}

function actionCodeFromScreenKey(screenKey) {
    const matched = adminScreens.find((screen) => screen.key === screenKey);
    return matched?.actionCode || screenKey;
}

module.exports = {
    adminScreens,
    screenKeyFromActionCode,
    actionCodeFromScreenKey,
};
