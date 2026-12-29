const adminScreens = [
    {
        key: 'dashboard',
        name: 'Dashboard',
        path: '/dashboard',
        description: 'Overview of people, customers, and daily activity.',
        sortOrder: 10,
    },
    {
        key: 'employees',
        name: 'Employees',
        path: '/employees',
        description: 'Create and manage employee records.',
        sortOrder: 20,
    },
    {
        key: 'customers',
        name: 'Customers',
        path: '/customers',
        description: 'Manage customer locations and contact details.',
        sortOrder: 30,
    },
    {
        key: 'assignments',
        name: 'Assignments',
        path: '/assignments',
        description: 'Assign customers to field employees.',
        sortOrder: 40,
    },
    {
        key: 'hr',
        name: 'Human Resource',
        path: '/hr',
        description: 'Review HR requests and employee support items.',
        sortOrder: 50,
    },
    {
        key: 'privileges',
        name: 'Roles & Privileges',
        path: '/privileges',
        description: 'Create roles, grant screens, add people, and reset passwords.',
        sortOrder: 60,
    },
    {
        key: 'managers',
        name: 'Managers',
        path: '/managers',
        description: 'View reporting managers and team structure.',
        sortOrder: 70,
    },
    {
        key: 'masters',
        name: 'Masters',
        path: '/masters',
        description: 'Maintain departments, designations, and other masters.',
        sortOrder: 80,
    },
    {
        key: 'reports',
        name: 'Reports',
        path: '/reports',
        description: 'View and export daily field reports.',
        sortOrder: 90,
    },
    {
        key: 'tracking',
        name: 'Live tracking',
        path: '/tracking',
        description: 'Watch live employee locations.',
        sortOrder: 100,
    },
];

const defaultRoleScreens = {
    SUPER_ADMIN: adminScreens.map((screen) => screen.key),
    ADMIN: ['dashboard', 'employees', 'customers', 'assignments', 'managers', 'reports', 'tracking'],
    HR: ['dashboard', 'employees', 'hr', 'reports'],
    MANAGER: ['dashboard', 'employees', 'managers', 'tracking'],
    EMPLOYEE: [],
};

module.exports = {
    adminScreens,
    defaultRoleScreens,
};
