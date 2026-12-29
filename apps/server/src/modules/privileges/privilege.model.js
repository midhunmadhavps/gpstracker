const { pool } = require('../../config/database');

async function listActions() {
    const [rows] = await pool.execute(
        `SELECT id, action_code, action_name, admin_user, user_level
         FROM dj_privileged_action
         ORDER BY id`
    );
    return rows;
}

async function listAccessForEmployee(employeeId) {
    const [rows] = await pool.execute(
        `SELECT
            e.is_active AS user_active,
            g.is_active AS role_active,
            g.is_super_admin,
            g.id AS group_id,
            pa.id AS action_id,
            pa.action_code,
            pa.action_name,
            pa.user_level
         FROM dj_employee e
         LEFT JOIN dj_employee_group g ON g.id = e.category_id
         LEFT JOIN (
            SELECT action_id, customer_group_id AS group_id
            FROM dj_privileged_employee_group
            UNION
            SELECT action_id, NULL AS group_id
            FROM dj_privileged_employee_group_users
            WHERE customer_id = ?
         ) grants ON grants.group_id = g.id OR grants.group_id IS NULL
         LEFT JOIN dj_privileged_action pa ON pa.id = grants.action_id
         WHERE e.employee_id = ?
         ORDER BY pa.id`,
        [employeeId, employeeId]
    );
    return rows;
}

module.exports = {
    listActions,
    listAccessForEmployee,
};
