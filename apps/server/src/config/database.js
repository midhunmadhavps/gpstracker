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
    const missingSettings = requiredSettings.filter(
        (setting) => !process.env[setting]
    );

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

        await connection.query('DROP TABLE IF EXISTS dj_employee_session');

        console.log('Database initialized successfully.');
    } finally {
        connection.release();
    }
}

module.exports = {
    pool,
    initializeDatabase,
};
