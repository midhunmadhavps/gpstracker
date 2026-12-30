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
        await migrateEmailConfigurationTableName(connection);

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

        await migratePrivilegeTableNames(connection);
        await migratePrivilegeSchema(connection);
        await migrateClientSchema(connection);
        await seedDepartmentCatalog(connection);
        await migrateEmployeeGroupToDepartments(connection);
        await grantItDepartmentPrivileges(connection);
        await dropUnusedScreenTables(connection);

        console.log('Database initialized successfully.');
    } finally {
        connection.release();
    }
}

async function tableExists(connection, tableName) {
    const [rows] = await connection.query(
        `SELECT COUNT(*) AS total
         FROM information_schema.TABLES
         WHERE TABLE_SCHEMA = ? AND LOWER(TABLE_NAME) = LOWER(?)`,
        [process.env.MYSQL_DATABASE, tableName]
    );
    return rows[0].total > 0;
}

async function migrateEmailConfigurationTableName(connection) {
    const oldTableExists = await tableExists(connection, 'dj_emailConfigurations');
    const newTableExists = await tableExists(connection, 'dj_email_configurations');

    if (!oldTableExists) {
        return;
    }

    if (!newTableExists) {
        await connection.query(
            'RENAME TABLE dj_emailConfigurations TO dj_email_configurations'
        );
        return;
    }

    await connection.query(
        `INSERT INTO dj_email_configurations (
            id,
            smtp_host,
            smtp_port,
            smtp_username,
            smtp_password,
            encryption,
            smtp_auth,
            from_email,
            from_name,
            reply_to,
            timeout,
            is_active,
            created_at,
            updated_at
         )
         SELECT
            id,
            smtp_host,
            smtp_port,
            smtp_username,
            smtp_password,
            encryption,
            smtp_auth,
            from_email,
            from_name,
            reply_to,
            timeout,
            is_active,
            created_at,
            updated_at
         FROM dj_emailConfigurations
         ON DUPLICATE KEY UPDATE
            smtp_host = VALUES(smtp_host),
            smtp_port = VALUES(smtp_port),
            smtp_username = VALUES(smtp_username),
            smtp_password = VALUES(smtp_password),
            encryption = VALUES(encryption),
            smtp_auth = VALUES(smtp_auth),
            from_email = VALUES(from_email),
            from_name = VALUES(from_name),
            reply_to = VALUES(reply_to),
            timeout = VALUES(timeout),
            is_active = VALUES(is_active),
            updated_at = VALUES(updated_at)`
    );
    await connection.query('DROP TABLE dj_emailConfigurations');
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

async function ensureEmployeeCodeIndex(connection) {
    const [indexes] = await connection.query(
        `SHOW INDEX FROM dj_employee WHERE Key_name = 'uq_dj_employee_code'`
    );
    if (!indexes.length) {
        await connection.query(
            'ALTER TABLE dj_employee ADD UNIQUE KEY uq_dj_employee_code (employee_code)'
        );
    }
}

async function backfillEmployeeCodes(connection) {
    const [existing] = await connection.query(
        `SELECT employee_code
         FROM dj_employee
         WHERE employee_code REGEXP '^EMP-[0-9]+$'
         ORDER BY CAST(SUBSTRING(employee_code, 5) AS UNSIGNED) DESC
         LIMIT 1`
    );
    let nextNumber = existing[0]?.employee_code
        ? Number(String(existing[0].employee_code).slice(4)) + 1
        : 100;

    const [missing] = await connection.query(
        `SELECT employee_id
         FROM dj_employee
         WHERE employee_code IS NULL OR employee_code = ''
         ORDER BY employee_id ASC`
    );

    for (const row of missing) {
        await connection.query(
            'UPDATE dj_employee SET employee_code = ? WHERE employee_id = ?',
            [`EMP-${nextNumber}`, row.employee_id]
        );
        nextNumber += 1;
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

async function copyPrivilegeRows(connection, fromTable, toTable, columnMap, updateColumn) {
    const selectColumns = columnMap.map(([fromColumn]) => fromColumn).join(', ');
    const insertColumns = columnMap.map(([, toColumn]) => toColumn).join(', ');
    await connection.query(
        `INSERT INTO ${toTable} (${insertColumns})
         SELECT ${selectColumns}
         FROM ${fromTable}
         ON DUPLICATE KEY UPDATE ${updateColumn} = VALUES(${updateColumn})`
    );
}

async function migratePrivilegeTableNames(connection) {
    if (await tableExists(connection, 'dj_privileged_employee_group')) {
        if (!(await tableExists(connection, 'dj_privileged_department'))) {
            await connection.query(
                'RENAME TABLE dj_privileged_employee_group TO dj_privileged_department'
            );
        } else {
            const sourceIdColumn = await columnExists(connection, 'dj_privileged_employee_group', 'department_id')
                ? 'department_id'
                : 'customer_group_id';
            const sourceNameColumn = await columnExists(connection, 'dj_privileged_employee_group', 'department')
                ? 'department'
                : 'customer_group';
            await copyPrivilegeRows(
                connection,
                'dj_privileged_employee_group',
                'dj_privileged_department',
                [
                    ['action_id', 'action_id'],
                    [sourceIdColumn, 'department_id'],
                    [sourceNameColumn, 'department'],
                    ['created_at', 'created_at'],
                ],
                'department'
            );
            await connection.query('DROP TABLE dj_privileged_employee_group');
        }
    }

    if (await tableExists(connection, 'dj_privileged_employee_group_users')) {
        if (!(await tableExists(connection, 'dj_privileged_employees'))) {
            await connection.query(
                'RENAME TABLE dj_privileged_employee_group_users TO dj_privileged_employees'
            );
        } else {
            const sourceEmployeeColumn = await columnExists(connection, 'dj_privileged_employee_group_users', 'employee_id')
                ? 'employee_id'
                : 'customer_id';
            await copyPrivilegeRows(
                connection,
                'dj_privileged_employee_group_users',
                'dj_privileged_employees',
                [
                    ['action_id', 'action_id'],
                    [sourceEmployeeColumn, 'employee_id'],
                    ['created_at', 'created_at'],
                ],
                'employee_id'
            );
            await connection.query('DROP TABLE dj_privileged_employee_group_users');
        }
    }

    if (await tableExists(connection, 'dj_privileged_department')) {
        if (await columnExists(connection, 'dj_privileged_department', 'customer_group_id')
            && !(await columnExists(connection, 'dj_privileged_department', 'department_id'))) {
            await connection.query(
                'ALTER TABLE dj_privileged_department CHANGE customer_group_id department_id BIGINT UNSIGNED NOT NULL'
            );
        }
        if (await columnExists(connection, 'dj_privileged_department', 'customer_group')
            && !(await columnExists(connection, 'dj_privileged_department', 'department'))) {
            await connection.query(
                'ALTER TABLE dj_privileged_department CHANGE customer_group department VARCHAR(150) NOT NULL'
            );
        }
    }

    if (await tableExists(connection, 'dj_privileged_employees')
        && await columnExists(connection, 'dj_privileged_employees', 'customer_id')
        && !(await columnExists(connection, 'dj_privileged_employees', 'employee_id'))) {
        await connection.query(
            'ALTER TABLE dj_privileged_employees CHANGE customer_id employee_id BIGINT UNSIGNED NOT NULL'
        );
    }

    if (await tableExists(connection, 'dj_privileged_designation')) {
        await addColumn(connection, 'dj_privileged_designation', 'designation', 'VARCHAR(150) NULL AFTER designation_id');
        await connection.query(
            `UPDATE dj_privileged_designation pd
             INNER JOIN dj_designation d ON d.id = pd.designation_id
             SET pd.designation = d.designation_name
             WHERE pd.designation IS NULL OR pd.designation = ''`
        );
        await connection.query(
            `UPDATE dj_privileged_designation
             SET designation = ''
             WHERE designation IS NULL`
        );
        await connection.query(
            'ALTER TABLE dj_privileged_designation MODIFY designation VARCHAR(150) NOT NULL'
        );
    }
}

async function migratePrivilegeSchema(connection) {
    await addColumn(connection, 'dj_employee', 'is_active', 'BOOLEAN NOT NULL DEFAULT TRUE');
    await addColumn(connection, 'dj_employee', 'must_change_password', 'BOOLEAN NOT NULL DEFAULT FALSE');
    await addColumn(connection, 'dj_employee', 'dob', 'DATE NULL AFTER name');
    await addColumn(connection, 'dj_employee', 'phone', 'VARCHAR(30) NULL AFTER email');
    await addColumn(connection, 'dj_employee', 'address', 'VARCHAR(500) NULL AFTER phone');
    await addColumn(connection, 'dj_employee', 'employee_code', 'VARCHAR(30) NULL AFTER employee_id');
    await addColumn(connection, 'dj_employee', 'photo', 'VARCHAR(500) NULL AFTER address');
    await addColumn(connection, 'dj_employee', 'gender', 'VARCHAR(20) NULL AFTER photo');
    await addColumn(connection, 'dj_employee', 'date_of_joining', 'DATE NULL AFTER gender');
    await addColumn(connection, 'dj_employee', 'employment_type', 'VARCHAR(30) NULL AFTER date_of_joining');
    await addColumn(connection, 'dj_employee', 'department_id', 'INT NULL AFTER employment_type');
    await addColumn(connection, 'dj_employee', 'designation_id', 'INT NULL AFTER department_id');
    await addColumn(connection, 'dj_employee', 'is_super_admin', 'BOOLEAN NOT NULL DEFAULT FALSE AFTER designation_id');
    await ensureEmployeeCodeIndex(connection);
    await backfillEmployeeCodes(connection);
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

    const departmentDesignationActions = [
        ['department_designation_view_privilege', 'Department & Designation', 'department_designation'],
        ['department_designation_add_privilege', 'Department & Designation Add', null],
        ['department_designation_edit_privilege', 'Department & Designation Edit', null],
    ];

    for (const [actionCode, actionName, userLevel] of departmentDesignationActions) {
        await connection.query(
            `INSERT INTO dj_privileged_action (action_code, action_name, user_level)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE
                action_name = COALESCE(NULLIF(action_name, ''), VALUES(action_name)),
                user_level = VALUES(user_level)`,
            [actionCode, actionName, userLevel]
        );
    }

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

async function ensureDesignationUniqueIndex(connection) {
    await connection.query(
        `DELETE d1
         FROM dj_designation d1
         INNER JOIN dj_designation d2
            ON d1.department_id = d2.department_id
           AND d1.designation_code = d2.designation_code
           AND d1.id > d2.id`
    );

    const [indexes] = await connection.query(
        `SHOW INDEX FROM dj_designation WHERE Key_name = 'uq_dj_designation_department_code'`
    );
    if (!indexes.length) {
        await connection.query(
            'ALTER TABLE dj_designation ADD UNIQUE KEY uq_dj_designation_department_code (department_id, designation_code)'
        );
    }
}

async function seedDepartmentCatalog(connection) {
    await ensureDesignationUniqueIndex(connection);

    const [departmentCountRows] = await connection.query(
        'SELECT COUNT(*) AS total FROM dj_department'
    );
    const departments = [
        [1, 'IT', 'IT'],
        [2, 'HR', 'HR'],
        [3, 'Sales', 'SALES'],
        [4, 'Finance', 'FIN'],
        [5, 'Support', 'SUP'],
    ];

    if (!Number(departmentCountRows[0]?.total || 0)) {
        for (const [id, departmentName, departmentCode] of departments) {
            await connection.query(
                `INSERT INTO dj_department (id, department_name, department_code, status)
                 VALUES (?, ?, ?, 1)`,
                [id, departmentName, departmentCode]
            );
        }
    }

    const designations = [
        [1, 'Software Developer', 'SD'],
        [1, 'IT Manager', 'ITM'],
        [1, 'System Administrator', 'SA'],
        [2, 'HR Executive', 'HRE'],
        [2, 'HR Manager', 'HRM'],
        [3, 'Sales Executive', 'SE'],
        [3, 'Sales Manager', 'SM'],
        [4, 'Accountant', 'ACC'],
        [4, 'Finance Manager', 'FM'],
        [5, 'Support Executive', 'SPE'],
        [5, 'Support Manager', 'SPM'],
    ];

    const [designationCountRows] = await connection.query(
        'SELECT COUNT(*) AS total FROM dj_designation'
    );

    if (!Number(designationCountRows[0]?.total || 0)) {
        for (const [departmentId, designationName, designationCode] of designations) {
            await connection.query(
                `INSERT INTO dj_designation
                    (department_id, designation_name, designation_code, status)
                 VALUES (?, ?, ?, 1)`,
                [departmentId, designationName, designationCode]
            );
        }
    }
}

async function findDesignationId(connection, designationCode) {
    const [rows] = await connection.query(
        `SELECT id FROM dj_designation WHERE designation_code = ? LIMIT 1`,
        [designationCode]
    );
    return rows[0]?.id || null;
}

async function ensureEmployeeDepartmentConstraints(connection) {
    const [departmentIndexes] = await connection.query(
        `SHOW INDEX FROM dj_employee WHERE Key_name = 'idx_dj_employee_department'`
    );
    if (!departmentIndexes.length) {
        await connection.query(
            'ALTER TABLE dj_employee ADD KEY idx_dj_employee_department (department_id)'
        );
    }

    const [designationIndexes] = await connection.query(
        `SHOW INDEX FROM dj_employee WHERE Key_name = 'idx_dj_employee_designation'`
    );
    if (!designationIndexes.length) {
        await connection.query(
            'ALTER TABLE dj_employee ADD KEY idx_dj_employee_designation (designation_id)'
        );
    }

    const [departmentConstraints] = await connection.query(
        `SELECT CONSTRAINT_NAME
         FROM information_schema.TABLE_CONSTRAINTS
         WHERE TABLE_SCHEMA = ?
           AND TABLE_NAME = 'dj_employee'
           AND CONSTRAINT_NAME = 'fk_dj_employee_department'`,
        [process.env.MYSQL_DATABASE]
    );
    if (!departmentConstraints.length) {
        await connection.query(
            `ALTER TABLE dj_employee
             ADD CONSTRAINT fk_dj_employee_department
             FOREIGN KEY (department_id)
             REFERENCES dj_department (id)
             ON DELETE SET NULL`
        );
    }

    const [designationConstraints] = await connection.query(
        `SELECT CONSTRAINT_NAME
         FROM information_schema.TABLE_CONSTRAINTS
         WHERE TABLE_SCHEMA = ?
           AND TABLE_NAME = 'dj_employee'
           AND CONSTRAINT_NAME = 'fk_dj_employee_designation'`,
        [process.env.MYSQL_DATABASE]
    );
    if (!designationConstraints.length) {
        await connection.query(
            `ALTER TABLE dj_employee
             ADD CONSTRAINT fk_dj_employee_designation
             FOREIGN KEY (designation_id)
             REFERENCES dj_designation (id)
             ON DELETE SET NULL`
        );
    }
}

async function migrateEmployeeGroupToDepartments(connection) {
    await ensureEmployeeDepartmentConstraints(connection);

    const designationByRole = {
        SUPER_ADMIN: 'ITM',
        ADMIN: 'ITM',
        MANAGER: 'ITM',
        EMPLOYEE: 'SPE',
        IT_WING: 'SD',
        HR: 'HRE',
        ACCOUNTANT: 'ACC',
        SALES: 'SE',
        SUPPORT: 'SPE',
    };
    const departmentByRole = {
        IT_WING: 'IT',
        HR: 'HR',
        ACCOUNTANT: 'FIN',
        SALES: 'SALES',
        SUPPORT: 'SUP',
        MANAGER: 'IT',
        ADMIN: 'IT',
        SUPER_ADMIN: 'IT',
        EMPLOYEE: 'SUP',
    };

    if (await tableExists(connection, 'dj_employee_group') && await columnExists(connection, 'dj_employee', 'category_id')) {
        const [employees] = await connection.query(
            `SELECT e.employee_id, g.role_key, g.is_super_admin
             FROM dj_employee e
             LEFT JOIN dj_employee_group g ON g.id = e.category_id`
        );

        for (const employee of employees) {
            const roleKey = employee.role_key || '';
            const designationCode = designationByRole[roleKey] || 'SPE';
            const departmentCode = departmentByRole[roleKey] || 'SUP';
            const designationId = await findDesignationId(connection, designationCode);
            const [departments] = await connection.query(
                `SELECT id FROM dj_department WHERE department_code = ? LIMIT 1`,
                [departmentCode]
            );

            await connection.query(
                `UPDATE dj_employee
                 SET department_id = COALESCE(department_id, ?),
                     designation_id = COALESCE(designation_id, ?),
                     is_super_admin = CASE WHEN ? THEN TRUE ELSE is_super_admin END
                 WHERE employee_id = ?`,
                [
                    departments[0]?.id || null,
                    designationId,
                    Boolean(employee.is_super_admin),
                    employee.employee_id,
                ]
            );
        }

        const [grants] = await connection.query(
            `SELECT peg.id, peg.action_id, peg.department_id, g.role_key
             FROM dj_privileged_department peg
             LEFT JOIN dj_employee_group g ON g.id = peg.department_id`
        );

        for (const grant of grants) {
            const departmentCode = departmentByRole[grant.role_key || ''];
            if (!departmentCode) {
                await connection.query(
                    'DELETE FROM dj_privileged_department WHERE id = ?',
                    [grant.id]
                );
                continue;
            }

            const [departments] = await connection.query(
                `SELECT id, department_name FROM dj_department WHERE department_code = ? LIMIT 1`,
                [departmentCode]
            );
            const department = departments[0];
            if (!department) {
                continue;
            }

            const [existing] = await connection.query(
                `SELECT id
                 FROM dj_privileged_department
                 WHERE action_id = ?
                   AND department_id = ?
                   AND id <> ?
                 LIMIT 1`,
                [grant.action_id, department.id, grant.id]
            );

            if (existing.length) {
                await connection.query(
                    'DELETE FROM dj_privileged_department WHERE id = ?',
                    [grant.id]
                );
            } else {
                await connection.query(
                    `UPDATE dj_privileged_department
                     SET department_id = ?,
                         department = ?
                     WHERE id = ?`,
                    [department.id, department.department_name, grant.id]
                );
            }
        }

        const [categoryConstraints] = await connection.query(
            `SELECT CONSTRAINT_NAME
             FROM information_schema.TABLE_CONSTRAINTS
             WHERE TABLE_SCHEMA = ?
               AND TABLE_NAME = 'dj_employee'
               AND CONSTRAINT_NAME = 'fk_dj_employee_category'`,
            [process.env.MYSQL_DATABASE]
        );
        if (categoryConstraints.length) {
            await connection.query('ALTER TABLE dj_employee DROP FOREIGN KEY fk_dj_employee_category');
        }

        if (await columnExists(connection, 'dj_employee', 'category_id')) {
            await connection.query('ALTER TABLE dj_employee DROP COLUMN category_id');
        }

        await connection.query('DROP TABLE IF EXISTS dj_employee_group');
    } else if (await tableExists(connection, 'dj_employee_group')) {
        await connection.query('DROP TABLE IF EXISTS dj_employee_group');
    }

    await connection.query(
        `UPDATE dj_employee e
         INNER JOIN dj_designation d ON d.designation_code = 'ITM'
         SET e.department_id = COALESCE(e.department_id, d.department_id),
             e.designation_id = COALESCE(e.designation_id, d.id)
         WHERE e.is_super_admin = TRUE`
    );
}

async function grantItDepartmentPrivileges(connection) {
    await connection.query(
        `INSERT INTO dj_privileged_department (action_id, department_id, department)
         SELECT pa.id, d.id, d.department_name
         FROM dj_privileged_action pa
         INNER JOIN dj_department d ON d.department_code = 'IT'
         WHERE pa.action_code IN ('client_add_privilage', 'client_edit_privilage', 'configuration_privilage')
         ON DUPLICATE KEY UPDATE department = VALUES(department)`
    );
}

async function dropUnusedScreenTables(connection) {
    await connection.query('DROP TABLE IF EXISTS dj_role_screen');
    await connection.query('DROP TABLE IF EXISTS dj_admin_screen');
    await connection.query('DROP TABLE IF EXISTS dj_employee_group');
}

module.exports = {
    pool,
    initializeDatabase,
    backfillEmployeeCodes,
};
