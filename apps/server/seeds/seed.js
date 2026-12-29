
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
} = require('../src/config/database');

async function seedDatabase() {
    try {
        await initializeDatabase();

        // 1. Seed employee
        const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@djsolutions.com';
        const adminPassword = process.env.SEED_ADMIN_PASSWORD
            || process.env.SUPER_ADMIN_PASSWORD
            || 'Admin@123';

        const passwordHash = await bcrypt.hash(adminPassword, 12);
        const itPasswordHash = await bcrypt.hash('Admin@123', 12);

        // 1. Seed employee groups
        const groups = [
            [1, 'Admin', 'Administrator group'],
            [2, 'Manager', 'Manager group'],
            [3, 'Employee', 'General employee group'],
            [4, 'IT wing', 'IT wing category'],
            [5, 'HR', 'HR group'],
            [6, 'Accountant', 'Accountant group'],
            [7, 'Sales', 'Sales group'],
            [8, 'Support', 'Support group'],
        ];

        for (const [, groupName, description] of groups) {
            await pool.execute(
                `INSERT INTO dj_employee_group
                    (group_name, description)
                 VALUES (?, ?)
                 ON DUPLICATE KEY UPDATE
                    description = VALUES(description)`,
                [groupName, description]
            );
        }

        await pool.execute(
            `UPDATE dj_employee_group
             SET role_key = UPPER(REPLACE(group_name, ' ', '_'))
             WHERE role_key IS NULL OR role_key = ''`
        );

        const [superAdminRoles] = await pool.execute(
            `SELECT id FROM dj_employee_group WHERE role_key = 'SUPER_ADMIN' LIMIT 1`
        );
        const [itGroups] = await pool.execute(
            `SELECT id FROM dj_employee_group WHERE group_name = 'IT wing' LIMIT 1`
        );
        const superAdminGroupId = superAdminRoles[0]?.id;
        const itGroupId = itGroups[0]?.id;

        if (!superAdminGroupId) {
            throw new Error('Super Admin role was not created.');
        }
        if (!itGroupId) {
            throw new Error('IT wing role was not created.');
        }

        // 2. Seed employees
        await pool.execute(
            `INSERT INTO dj_employee (name, email, category_id, password_hash, is_active)
             VALUES (?, ?, ?, ?, TRUE)
             ON DUPLICATE KEY UPDATE
                name = VALUES(name),
                category_id = VALUES(category_id),
                password_hash = VALUES(password_hash),
                is_active = TRUE`,
            ['Super Admin', adminEmail, superAdminGroupId, passwordHash]
        );

        await pool.execute(
            `INSERT INTO dj_employee (name, email, category_id, password_hash)
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                name = VALUES(name),
                category_id = VALUES(category_id),
                password_hash = VALUES(password_hash)`,
            ['Midhun', 'midhun@gmail.com', itGroupId, itPasswordHash]
        );

        await pool.execute(
            `INSERT INTO dj_employee (name, email, category_id, password_hash)
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                name = VALUES(name),
                category_id = VALUES(category_id),
                password_hash = VALUES(password_hash)`,
            ['Vinay', 'vinay@gmail.com', itGroupId, itPasswordHash]
        );

        // 3. Seed clients
        const clients = [
            [
                'John Smith',
                'john@example.com',
                '+1 555 0101',
                'Smith Technologies',
                'New York, USA',
            ],
            [
                'David Wilson',
                'david@example.com',
                '+1 555 0102',
                'Wilson Solutions',
                'California, USA',
            ],
            [
                'Sarah Johnson',
                'sarah@example.com',
                '+1 555 0103',
                'Johnson Enterprises',
                'London, UK',
            ],
        ];

        for (const client of clients) {
            await pool.execute(
                `INSERT INTO dj_clients
                    (client_name, email, phone, company_name, address)
                 VALUES (?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                    client_name = VALUES(client_name),
                    phone = VALUES(phone),
                    company_name = VALUES(company_name),
                    address = VALUES(address)`,
                client
            );
        }

        console.log('Employee seeded successfully.');
        console.log('Employee groups seeded successfully.');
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
