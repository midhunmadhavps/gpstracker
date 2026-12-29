const { pool } = require('../../config/database');

async function findEmployeeByEmail(email) {
    const [rows] = await pool.execute(
        `SELECT
            e.employee_id,
            e.name,
            e.email,
            e.category_id,
            e.password_hash,
            e.is_active,
            g.group_name,
            g.role_key,
            g.is_super_admin,
            g.is_active AS role_active
         FROM dj_employee e
         LEFT JOIN dj_employee_group g
            ON g.id = e.category_id
         WHERE e.email = ?
         LIMIT 1`,
        [email]
    );

    return rows[0] || null;
}

async function findEmployeeById(employeeId) {
    const [rows] = await pool.execute(
        `SELECT
            e.employee_id,
            e.name,
            e.email,
            e.category_id,
            e.is_active,
            g.group_name,
            g.role_key,
            g.is_super_admin,
            g.is_active AS role_active,
            e.created_at,
            e.updated_at
         FROM dj_employee e
         LEFT JOIN dj_employee_group g
            ON g.id = e.category_id
         WHERE e.employee_id = ?
         LIMIT 1`,
        [employeeId]
    );

    return rows[0] || null;
}

module.exports = {
    findEmployeeByEmail,
    findEmployeeById,
};
