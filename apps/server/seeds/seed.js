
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
        const adminEmail = process.env.SEED_ADMIN_EMAIL;
        const adminPassword = process.env.SEED_ADMIN_PASSWORD;

        if (!adminEmail || !adminPassword) {
            throw new Error(
                'SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are required.'
            );
        }

        const passwordHash = await bcrypt.hash(adminPassword, 12);

        await pool.execute(
            `INSERT INTO dj_employee (name, email, password_hash)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE
                name = VALUES(name),
                email = VALUES(email)`,
            ['Admin', adminEmail, passwordHash]
        );

        // 2. Seed employee groups
        const groups = [
            ['Admin', 'Administrator group'],
            ['Manager', 'Manager group'],
            ['Employee', 'General employee group'],
        ];

        for (const [groupName, description] of groups) {
            await pool.execute(
                `INSERT INTO dj_employee_group
                    (group_name, description)
                 VALUES (?, ?)
                 ON DUPLICATE KEY UPDATE
                    description = VALUES(description)`,
                [groupName, description]
            );
        }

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
