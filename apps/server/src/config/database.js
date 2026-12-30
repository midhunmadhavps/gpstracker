const mysql = require('mysql2/promise');
const { tableStatements } = require('./database_schema');

const requiredSettings = [
    'MYSQL_HOST',
    'MYSQL_DATABASE',
    'MYSQL_USER',
    'MYSQL_PASSWORD',
];

const mysqlConfig = {
    host: process.env.MYSQL_HOST,
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
};

const pool = mysql.createPool({
    ...mysqlConfig,
    database: process.env.MYSQL_DATABASE,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
});

async function initializeDatabase() {
    const missingSettings = requiredSettings.filter((setting) => {
        if (setting === 'MYSQL_PASSWORD') {
            return process.env.MYSQL_PASSWORD === undefined;
        }
        return !process.env[setting];
    });

    if (missingSettings.length) {
        throw new Error(
            `Missing MySQL configuration: ${missingSettings.join(', ')}`
        );
    }

    const setupConnection = await mysql.createConnection(mysqlConfig);

    try {
        await setupConnection.query(
            `CREATE DATABASE IF NOT EXISTS ??
             CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
            [process.env.MYSQL_DATABASE]
        );
    } finally {
        await setupConnection.end();
    }

    const connection = await pool.getConnection();

    try {
        for (const statement of tableStatements) {
            await connection.query(statement);
        }

        const [employeeColumns] = await connection.query(
            'SHOW COLUMNS FROM dj_employee'
        );
        const employeeColumnNames = employeeColumns.map((column) => column.Field);

        if (!employeeColumnNames.includes('name')) {
            await connection.query(
                'ALTER TABLE dj_employee ADD COLUMN name VARCHAR(150) NULL AFTER employee_id'
            );
        }

        if (
            employeeColumnNames.includes('employee_type') &&
            !employeeColumnNames.includes('category_id')
        ) {
            const [oldConstraints] = await connection.query(
                `SELECT CONSTRAINT_NAME
                 FROM information_schema.TABLE_CONSTRAINTS
                 WHERE TABLE_SCHEMA = ?
                   AND TABLE_NAME = 'dj_employee'
                   AND CONSTRAINT_NAME = 'fk_dj_employee_type'`,
                [process.env.MYSQL_DATABASE]
            );

            if (oldConstraints.length) {
                await connection.query(
                    'ALTER TABLE dj_employee DROP FOREIGN KEY fk_dj_employee_type'
                );
            }

            await connection.query(
                'ALTER TABLE dj_employee CHANGE COLUMN employee_type category_id BIGINT UNSIGNED NULL'
            );
        }

        const [updatedEmployeeColumns] = await connection.query(
            'SHOW COLUMNS FROM dj_employee'
        );
        const updatedEmployeeColumnNames = updatedEmployeeColumns.map(
            (column) => column.Field
        );

        if (!updatedEmployeeColumnNames.includes('category_id')) {
            await connection.query(
                'ALTER TABLE dj_employee ADD COLUMN category_id BIGINT UNSIGNED NULL AFTER email'
            );
        }

        const [categoryIndexes] = await connection.query(
            `SHOW INDEX FROM dj_employee WHERE Key_name = 'idx_dj_employee_category'`
        );

        if (!categoryIndexes.length) {
            await connection.query(
                'ALTER TABLE dj_employee ADD KEY idx_dj_employee_category (category_id)'
            );
        }

        const [employeeConstraints] = await connection.query(
            `SELECT CONSTRAINT_NAME
             FROM information_schema.TABLE_CONSTRAINTS
             WHERE TABLE_SCHEMA = ?
               AND TABLE_NAME = 'dj_employee'
               AND CONSTRAINT_NAME = 'fk_dj_employee_category'`,
            [process.env.MYSQL_DATABASE]
        );

        if (!employeeConstraints.length) {
            await connection.query(
                `ALTER TABLE dj_employee
                 ADD CONSTRAINT fk_dj_employee_category
                 FOREIGN KEY (category_id)
                 REFERENCES dj_employee_group (id)
                 ON DELETE SET NULL`
            );
        }

        await migratePrivilegeSchema(connection);
        await migrateClientSchema(connection);
        await syncPrivilegeCatalog(connection);
        await dropUnusedScreenTables(connection);

        console.log('Database initialized successfully.');
    } finally {
        connection.release();
    }
}

async function columnExists(connection, tableName, columnName) {
    const [rows] = await connection.query(
        `SELECT COUNT(*) AS total
         FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
        [process.env.MYSQL_DATABASE, tableName, columnName]
    );
    return rows[0].total > 0;
}

async function addColumn(connection, tableName, columnName, definition) {
    if (!(await columnExists(connection, tableName, columnName))) {
        await connection.query(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition}`);
    }
}

async function migrateClientSchema(connection) {
    await addColumn(connection, 'dj_clients', 'latitude', 'DECIMAL(10, 7) NULL AFTER address');
    await addColumn(connection, 'dj_clients', 'longitude', 'DECIMAL(10, 7) NULL AFTER latitude');
    await addColumn(connection, 'dj_clients', 'location_link', 'VARCHAR(500) NULL AFTER longitude');
    await addColumn(connection, 'dj_clients', 'appointments_count', 'INT UNSIGNED NOT NULL DEFAULT 0 AFTER location_link');
    await addColumn(connection, 'dj_clients', 'requests_count', 'INT UNSIGNED NOT NULL DEFAULT 0 AFTER appointments_count');
    await addColumn(connection, 'dj_clients', 'rating', 'DECIMAL(3, 2) NULL AFTER requests_count');
    await addColumn(connection, 'dj_clients', 'employee_id', 'BIGINT UNSIGNED NULL AFTER rating');

    const [employeeIndexes] = await connection.query(
        `SHOW INDEX FROM dj_clients WHERE Key_name = 'idx_dj_clients_employee'`
    );
    if (!employeeIndexes.length) {
        await connection.query(
            'ALTER TABLE dj_clients ADD KEY idx_dj_clients_employee (employee_id)'
        );
    }

    const [employeeConstraints] = await connection.query(
        `SELECT CONSTRAINT_NAME
         FROM information_schema.TABLE_CONSTRAINTS
         WHERE TABLE_SCHEMA = ?
           AND TABLE_NAME = 'dj_clients'
           AND CONSTRAINT_NAME = 'fk_dj_clients_employee'`,
        [process.env.MYSQL_DATABASE]
    );
    if (!employeeConstraints.length) {
        await connection.query(
            `ALTER TABLE dj_clients
             ADD CONSTRAINT fk_dj_clients_employee
             FOREIGN KEY (employee_id)
             REFERENCES dj_employee (employee_id)
             ON DELETE SET NULL`
        );
    }

    await addColumn(connection, 'dj_clients_visit_history', 'latitude', 'DECIMAL(10, 7) NULL AFTER visit_proof');
    await addColumn(connection, 'dj_clients_visit_history', 'longitude', 'DECIMAL(10, 7) NULL AFTER latitude');
}

async function migratePrivilegeSchema(connection) {
    await addColumn(connection, 'dj_employee_group', 'role_key', 'VARCHAR(80) NULL AFTER group_name');
    await addColumn(connection, 'dj_employee_group', 'is_system', 'BOOLEAN NOT NULL DEFAULT FALSE');
    await addColumn(connection, 'dj_employee_group', 'is_super_admin', 'BOOLEAN NOT NULL DEFAULT FALSE');
    await addColumn(connection, 'dj_employee', 'is_active', 'BOOLEAN NOT NULL DEFAULT TRUE');
    await addColumn(connection, 'dj_employee', 'must_change_password', 'BOOLEAN NOT NULL DEFAULT FALSE');
    await addColumn(connection, 'dj_employee', 'dob', 'DATE NULL AFTER name');
    await addColumn(connection, 'dj_employee', 'phone', 'VARCHAR(30) NULL AFTER email');
    await addColumn(connection, 'dj_employee', 'address', 'VARCHAR(500) NULL AFTER phone');
    await addColumn(connection, 'dj_privileged_action', 'action_name', 'VARCHAR(150) NULL AFTER action_code');

    const actionNames = [
        ['tracking_privilege', 'Tracking'],
        ['privileges', 'Privileges'],
        ['dashboard_privilege', 'Dashboard'],
        ['employees_privilege', 'Employees'],
        ['client_privilege', 'Clients'],
        ['assignments_privilege', 'Assignments'],
        ['reports_privilege', 'Reports'],
        ['passwordRest_privilege', 'Password Reset'],
        ['add_employee_privilege', 'Add Employee'],
        ['edit_employee_privilege', 'Edit Employee'],
        ['client_add_privilage', 'Add Client'],
        ['client_edit_privilage', 'Edit Client'],
        ['configuration_privilage', 'Configurations'],
    ];

    for (const [actionCode, actionName] of actionNames) {
        await connection.query(
            `UPDATE dj_privileged_action
             SET action_name = ?
             WHERE action_code = ?
               AND (action_name IS NULL OR action_name = '')`,
            [actionName, actionCode]
        );
    }

    await connection.query(
        `UPDATE dj_privileged_action
         SET action_name = REPLACE(REPLACE(COALESCE(user_level, action_code), '_', ' '), 'privilege', 'Privilege')
         WHERE action_name IS NULL OR action_name = ''`
    );

    await connection.query(
        `UPDATE dj_privileged_action
         SET action_name = 'Clients'
         WHERE action_code = 'client_privilege'`
    );

    const clientActions = [
        ['client_add_privilage', 'Add Client'],
        ['client_edit_privilage', 'Edit Client'],
    ];

    for (const [actionCode, actionName] of clientActions) {
        await connection.query(
            `INSERT INTO dj_privileged_action (action_code, action_name, user_level)
             VALUES (?, ?, NULL)
             ON DUPLICATE KEY UPDATE action_name = VALUES(action_name)`,
            [actionCode, actionName]
        );
    }

    await connection.query(
        `INSERT INTO dj_privileged_action (action_code, action_name, user_level)
         VALUES ('configuration_privilage', 'Configurations', 'configurations')
         ON DUPLICATE KEY UPDATE
            action_name = VALUES(action_name),
            user_level = VALUES(user_level)`
    );

    await connection.query(
        `INSERT INTO dj_privileged_employee_group (action_id, customer_group_id, customer_group)
         SELECT pa.id, g.id, g.group_name
         FROM dj_privileged_action pa
         INNER JOIN dj_employee_group g ON g.group_name = 'IT wing'
         WHERE pa.action_code IN ('client_add_privilage', 'client_edit_privilage', 'configuration_privilage')
         ON DUPLICATE KEY UPDATE customer_group = VALUES(customer_group)`
    );

    const employeeContacts = [
        ['admin@example.com', '+91 98765 41001', 'Kochi, Kerala'],
        ['midhun@gmail.com', '+91 98765 41003', 'Kochi, Kerala'],
        ['vinay@gmail.com', '+91 98765 41010', 'Kochi, Kerala'],
    ];

    for (const [email, phone, address] of employeeContacts) {
        await connection.query(
            `UPDATE dj_employee
             SET phone = COALESCE(NULLIF(phone, ''), ?),
                 address = COALESCE(NULLIF(address, ''), ?)
             WHERE email = ?`,
            [phone, address, email]
        );
    }
}

async function dropUnusedScreenTables(connection) {
    await connection.query('DROP TABLE IF EXISTS dj_role_screen');
    await connection.query('DROP TABLE IF EXISTS dj_admin_screen');
}

async function syncPrivilegeCatalog(connection) {
    const systemRoles = [
        ['SUPER_ADMIN', 'Super Admin', 'Full access to every admin screen', true, true],
        ['ADMIN', 'Admin', 'Administrator group', true, false],
        ['MANAGER', 'Manager', 'Manager group', true, false],
        ['EMPLOYEE', 'Employee', 'General employee group', true, false],
        ['HR', 'HR', 'HR group', true, false],
    ];

    for (const [roleKey, groupName, description, isSystem, isSuperAdmin] of systemRoles) {
        await connection.query(
            `INSERT INTO dj_employee_group (group_name, role_key, description, is_system, is_super_admin, is_active)
             VALUES (?, ?, ?, ?, ?, TRUE)
             ON DUPLICATE KEY UPDATE
                role_key = VALUES(role_key),
                description = VALUES(description),
                is_system = VALUES(is_system),
                is_super_admin = VALUES(is_super_admin)`,
            [groupName, roleKey, description, isSystem, isSuperAdmin]
        );
    }

    await connection.query(
        `UPDATE dj_employee_group
         SET role_key = UPPER(REPLACE(group_name, ' ', '_'))
         WHERE role_key IS NULL OR role_key = ''`
    );

    const [roleKeyIndex] = await connection.query(
        `SHOW INDEX FROM dj_employee_group WHERE Key_name = 'uq_dj_employee_group_role_key'`
    );
    if (!roleKeyIndex.length) {
        try {
            await connection.query(
                'ALTER TABLE dj_employee_group ADD UNIQUE KEY uq_dj_employee_group_role_key (role_key)'
            );
        } catch (error) {
            if (error.code !== 'ER_DUP_ENTRY' && error.code !== 'ER_DUP_KEYNAME') {
                throw error;
            }
        }
    }

}

module.exports = {
    pool,
    initializeDatabase,
};
