
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({
    path: path.resolve(__dirname, '../../../.env'),
});
dotenv.config({
    path: path.resolve(__dirname, '../.env.local'),
    override: true,
});

const bcrypt = require('bcryptjs');
const {
    pool,
    initializeDatabase,
    backfillEmployeeCodes,
} = require('../src/config/database');

const privilegeActions = [
    ['tracking_privilege', 'Tracking', 'tracking'],
    ['privileges', 'Privileges', 'privileges'],
    ['dashboard_privilege', 'Dashboard', 'dashboard'],
    ['employees_privilege', 'Employees', 'employees'],
    ['client_privilege', 'Clients', 'customers'],
    ['assignments_privilege', 'Assignments', 'assignments'],
    ['reports_privilege', 'Reports', 'reports'],
    ['passwordRest_privilege', 'Password Reset', null],
    ['add_employee_privilege', 'Add Employee', null],
    ['edit_employee_privilege', 'Edit Employee', null],
    ['client_add_privilage', 'Add Client', null],
    ['client_edit_privilage', 'Edit Client', null],
    ['configuration_privilage', 'Configurations', 'configurations'],
    ['bulk_upload_privilege', 'Bulk Upload', null],
    ['department_designation_view_privilege', 'Department & Designation', 'department_designation'],
    ['department_designation_add_privilege', 'Department & Designation Add', null],
    ['department_designation_edit_privilege', 'Department & Designation Edit', null],
    ['assign_client', 'Assign a client to employee', null],
    ['show_assigned_clients', 'Show Assigned Clients', null],
];

const departmentPrivilegeGrants = [
    ['dashboard_privilege', 'IT'],
    ['dashboard_privilege', 'HR'],
    ['dashboard_privilege', 'SALES'],
    ['dashboard_privilege', 'FIN'],
    ['dashboard_privilege', 'SUP'],
    ['dashboard_privilege', 'ADMIN'],
    ['client_add_privilage', 'IT'],
    ['client_edit_privilage', 'IT'],
    ['configuration_privilage', 'IT'],
];

const designationPrivilegeGrants = [
    'tracking_privilege',
    'privileges',
    'employees_privilege',
    'client_privilege',
    'assignments_privilege',
    'reports_privilege',
    'passwordRest_privilege',
    'add_employee_privilege',
    'edit_employee_privilege',
    'client_add_privilage',
    'client_edit_privilage',
    'configuration_privilage',
    'bulk_upload_privilege',
    'department_designation_view_privilege',
    'department_designation_add_privilege',
    'department_designation_edit_privilege',
    'assign_client',
];

async function ensureAdminCatalog() {
    const [adminDepartments] = await pool.execute(
        `SELECT id FROM dj_department WHERE department_code = 'ADMIN' LIMIT 1`
    );

    if (!adminDepartments[0]?.id) {
        await pool.execute(
            `INSERT INTO dj_department (department_name, department_code, status)
             VALUES ('Admin', 'ADMIN', 1)`
        );
    }

    const [adminDepartmentRows] = await pool.execute(
        `SELECT id FROM dj_department WHERE department_code = 'ADMIN' LIMIT 1`
    );
    const adminDepartmentId = adminDepartmentRows[0]?.id;

    if (!adminDepartmentId) {
        throw new Error('Admin department was not created.');
    }

    const [superAdminDesignations] = await pool.execute(
        `SELECT id
         FROM dj_designation
         WHERE department_id = ? AND designation_code = 'SUPER_ADMIN'
         LIMIT 1`,
        [adminDepartmentId]
    );

    if (!superAdminDesignations[0]?.id) {
        await pool.execute(
            `INSERT INTO dj_designation (department_id, designation_name, designation_code, status)
             VALUES (?, 'Super Admin', 'SUPER_ADMIN', 1)`,
            [adminDepartmentId]
        );
    }
}

async function seedPrivileges() {
    await ensureAdminCatalog();

    for (const [actionCode, actionName, userLevel] of privilegeActions) {
        await pool.execute(
            `INSERT INTO dj_privileged_action (action_code, action_name, user_level)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE
                action_name = VALUES(action_name),
                user_level = VALUES(user_level)`,
            [actionCode, actionName, userLevel]
        );
    }

    for (const [actionCode, departmentCode] of departmentPrivilegeGrants) {
        await pool.execute(
            `INSERT INTO dj_privileged_department (action_id, department_id, department)
             SELECT pa.id, d.id, d.department_name
             FROM dj_privileged_action pa
             INNER JOIN dj_department d ON d.department_code = ?
             WHERE pa.action_code = ?
             ON DUPLICATE KEY UPDATE department = VALUES(department)`,
            [departmentCode, actionCode]
        );
    }

    for (const actionCode of designationPrivilegeGrants) {
        await pool.execute(
            `INSERT INTO dj_privileged_designation (action_id, designation_id, designation)
             SELECT pa.id, d.id, d.designation_name
             FROM dj_privileged_action pa
             INNER JOIN dj_designation d
                ON d.designation_code IN ('SD', 'SUPER_ADMIN')
             INNER JOIN dj_department dept ON dept.id = d.department_id
             WHERE pa.action_code = ?
               AND (
                    (d.designation_code = 'SD' AND dept.department_code = 'IT')
                    OR (d.designation_code = 'SUPER_ADMIN' AND dept.department_code = 'ADMIN')
               )
             ON DUPLICATE KEY UPDATE designation = VALUES(designation)`,
            [actionCode]
        );
    }

    await pool.execute(
        `INSERT INTO dj_privileged_designation (action_id, designation_id, designation)
         SELECT pa.id, d.id, d.designation_name
         FROM dj_privileged_action pa
         INNER JOIN dj_designation d ON d.designation_code = 'SE'
         INNER JOIN dj_department dept ON dept.id = d.department_id
         WHERE pa.action_code = 'client_privilege'
           AND dept.department_code = 'SALES'
         ON DUPLICATE KEY UPDATE designation = VALUES(designation)`
    );

    await pool.execute(
        `INSERT INTO dj_privileged_designation (action_id, designation_id, designation)
         SELECT pa.id, d.id, d.designation_name
         FROM dj_privileged_action pa
         INNER JOIN dj_designation d ON d.designation_code = 'SE'
         INNER JOIN dj_department dept ON dept.id = d.department_id
         WHERE pa.action_code = 'show_assigned_clients'
           AND dept.department_code = 'SALES'
         ON DUPLICATE KEY UPDATE designation = VALUES(designation)`
    );
}

async function seedDatabase() {
    try {
        await initializeDatabase();
        await seedPrivileges();

        // 1. Seed employee
        const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@djsolutions.com';
        const adminPassword = process.env.SEED_ADMIN_PASSWORD
            || process.env.SUPER_ADMIN_PASSWORD
            || 'Admin@123';

        const passwordHash = await bcrypt.hash(adminPassword, 12);
        const itPasswordHash = await bcrypt.hash('Admin@123', 12);

        const [itDepartments] = await pool.execute(
            `SELECT id FROM dj_department WHERE department_code = 'IT' LIMIT 1`
        );
        const [developerDesignations] = await pool.execute(
            `SELECT id FROM dj_designation WHERE designation_code = 'SD' LIMIT 1`
        );
        const [managerDesignations] = await pool.execute(
            `SELECT id FROM dj_designation WHERE designation_code = 'ITM' LIMIT 1`
        );
        const itDepartmentId = itDepartments[0]?.id;
        const developerDesignationId = developerDesignations[0]?.id;
        const managerDesignationId = managerDesignations[0]?.id;

        if (!itDepartmentId || !developerDesignationId || !managerDesignationId) {
            throw new Error('IT department and designations were not created.');
        }

        // 2. Seed employees
        await pool.execute(
            `INSERT INTO dj_employee (name, email, department_id, designation_id, is_super_admin, password_hash, is_active)
             VALUES (?, ?, ?, ?, TRUE, ?, TRUE)
             ON DUPLICATE KEY UPDATE
                name = VALUES(name),
                department_id = VALUES(department_id),
                designation_id = VALUES(designation_id),
                is_super_admin = TRUE,
                password_hash = VALUES(password_hash),
                is_active = TRUE`,
            ['Super Admin', adminEmail, itDepartmentId, managerDesignationId, passwordHash]
        );

        await pool.execute(
            `INSERT INTO dj_employee (name, email, phone, address, department_id, designation_id, password_hash)
             VALUES (?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                name = VALUES(name),
                phone = VALUES(phone),
                address = VALUES(address),
                department_id = VALUES(department_id),
                designation_id = VALUES(designation_id),
                password_hash = VALUES(password_hash)`,
            ['Midhun', 'midhun@gmail.com', '+91 98765 41003', 'Kochi, Kerala', itDepartmentId, developerDesignationId, itPasswordHash]
        );

        await pool.execute(
            `INSERT INTO dj_employee (name, email, phone, address, department_id, designation_id, password_hash)
             VALUES (?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                name = VALUES(name),
                phone = VALUES(phone),
                address = VALUES(address),
                department_id = VALUES(department_id),
                designation_id = VALUES(designation_id),
                password_hash = VALUES(password_hash)`,
            ['Vinay', 'vinay@gmail.com', '+91 98765 41010', 'Kochi, Kerala', itDepartmentId, developerDesignationId, itPasswordHash]
        );

        // 3. Seed clients
        const clients = [
            ['Sarah Johnson', 'sarah.johnson@email.com', '+1 (555) 123-4567', 'Johnson Enterprises', 'London, UK', 51.5074000, -0.1278000, 12, 5, 4.80, true],
            ['John Davis', 'john.davis@email.com', '+1 (555) 210-1188', 'Davis Logistics', 'Chicago, USA', 41.8781000, -87.6298000, 8, 3, 4.60, true],
            ['Emily Martinez', 'emily.martinez@email.com', '+1 (555) 310-2299', 'Martinez Studio', 'Austin, USA', 30.2672000, -97.7431000, 6, 2, 4.90, true],
            ['Michael Kim', 'michael.kim@email.com', '+1 (555) 410-3300', 'Kim Retail', 'Seattle, USA', 47.6062000, -122.3321000, 4, 1, 4.40, true],
            ['Laura Taylor', 'laura.taylor@email.com', '+1 (555) 510-4411', 'Taylor Health', 'Boston, USA', 42.3601000, -71.0589000, 9, 4, 4.70, true],
            ['David Wilson', 'david.wilson@email.com', '+1 (555) 610-5522', 'Wilson Solutions', 'California, USA', 36.7783000, -119.4179000, 5, 2, 4.50, true],
            ['Sophia Perez', 'sophia.perez@email.com', '+1 (555) 710-6633', 'Perez Foods', 'Miami, USA', 25.7617000, -80.1918000, 7, 3, 4.30, false],
            ['Robert Brown', 'robert.brown@email.com', '+1 (555) 810-7744', 'Brown Finance', 'New York, USA', 40.7128000, -74.0060000, 3, 1, 4.20, true],
            ['John Smith', 'john@example.com', '+1 555 0101', 'Smith Technologies', 'New York, USA', 40.7306100, -73.9352420, 2, 1, 4.10, true],
        ];

        for (const client of clients) {
            const locationLink = `https://maps.google.com/?q=${client[5]},${client[6]}`;
            await pool.execute(
                `INSERT INTO dj_clients
                    (client_name, email, phone, company_name, address, latitude, longitude, location_link, appointments_count, requests_count, rating, is_active)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                    client_name = VALUES(client_name),
                    phone = VALUES(phone),
                    company_name = VALUES(company_name),
                    address = VALUES(address),
                    latitude = VALUES(latitude),
                    longitude = VALUES(longitude),
                    location_link = VALUES(location_link),
                    appointments_count = VALUES(appointments_count),
                    requests_count = VALUES(requests_count),
                    rating = VALUES(rating),
                    is_active = VALUES(is_active)`,
                [...client.slice(0, 7), locationLink, ...client.slice(7)]
            );
        }

        const [midhunRows] = await pool.execute(
            `SELECT employee_id FROM dj_employee WHERE email = ? LIMIT 1`,
            ['midhun@gmail.com']
        );
        const [vinayRows] = await pool.execute(
            `SELECT employee_id FROM dj_employee WHERE email = ? LIMIT 1`,
            ['vinay@gmail.com']
        );
        const midhunId = midhunRows[0]?.employee_id;
        const vinayId = vinayRows[0]?.employee_id;

        if (midhunId) {
            await pool.execute(
                `UPDATE dj_clients
                 SET employee_id = ?
                 WHERE email IN (?, ?, ?, ?, ?)`,
                [
                    midhunId,
                    'sarah.johnson@email.com',
                    'john.davis@email.com',
                    'emily.martinez@email.com',
                    'michael.kim@email.com',
                    'john@example.com',
                ]
            );
        }

        if (vinayId) {
            await pool.execute(
                `UPDATE dj_clients
                 SET employee_id = ?
                 WHERE email IN (?, ?, ?, ?, ?)`,
                [
                    vinayId,
                    'laura.taylor@email.com',
                    'david.wilson@email.com',
                    'sophia.perez@email.com',
                    'robert.brown@email.com',
                    'david@example.com',
                ]
            );
        }

        await backfillEmployeeCodes(pool);
        console.log('Privileges seeded successfully.');
        console.log('Employee seeded successfully.');
        console.log('Departments and designations seeded successfully.');
        console.log('Clients seeded successfully.');
        console.log('Database seeding completed.');

    } catch (error) {
        console.error('Database seeding failed:', error);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}

seedDatabase();
