const { pool } = require('../../config/database');

async function findEmployeeByEmail(email) {
    const [rows] = await pool.execute(
        `SELECT employee_id, name, email, password_hash
         FROM dj_employee
         WHERE email = ?
         LIMIT 1`,
        [email]
    );

    return rows[0] || null;
}

async function findEmployeeById(employeeId) {
    const [rows] = await pool.execute(
        `SELECT employee_id, name, email, created_at, updated_at
         FROM dj_employee
         WHERE employee_id = ?
         LIMIT 1`,
        [employeeId]
    );

    return rows[0] || null;
}

module.exports = {
    findEmployeeByEmail,
    findEmployeeById,
};
