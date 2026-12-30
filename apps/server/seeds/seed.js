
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
        console.log('Employee seeded successfully.');
        console.log('Departments and designations seeded successfully.');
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
