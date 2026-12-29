const { pool } = require('../../config/database');

async function listScreens() {
    const [rows] = await pool.execute(
        `SELECT screen_id, screen_key, screen_name, route_path, description, sort_order, is_active
         FROM dj_admin_screen
         WHERE is_active = TRUE
         ORDER BY sort_order, screen_name`
    );
    return rows;
}

async function listActions() {
    const [rows] = await pool.execute(
        `SELECT id, action_code, admin_user, user_level
         FROM dj_privileged_action
         ORDER BY id`
    );
    return rows;
}

async function listRoles() {
    const [rows] = await pool.execute(
        `SELECT id, group_name, role_key, description, is_active, is_system, is_super_admin
         FROM dj_employee_group
         ORDER BY is_super_admin DESC, is_system DESC, group_name`
    );
    return rows;
}

async function findRoleById(roleId) {
    const [rows] = await pool.execute(
        `SELECT id, group_name, role_key, description, is_active, is_system, is_super_admin
         FROM dj_employee_group
         WHERE id = ?
         LIMIT 1`,
        [roleId]
    );
    return rows[0] || null;
}

async function createRole({ roleKey, roleName, description }) {
    const [result] = await pool.execute(
        `INSERT INTO dj_employee_group (group_name, role_key, description, is_system, is_super_admin, is_active)
         VALUES (?, ?, ?, FALSE, FALSE, TRUE)`,
        [roleName, roleKey, description || null]
    );
    return result.insertId;
}

async function updateRole(roleId, { roleName, description, isActive }) {
    await pool.execute(
        `UPDATE dj_employee_group
         SET group_name = COALESCE(?, group_name),
             description = COALESCE(?, description),
             is_active = COALESCE(?, is_active)
         WHERE id = ?`,
        [roleName || null, description ?? null, isActive, roleId]
    );
}

async function listGroupActionIds(groupId) {
    const [rows] = await pool.execute(
        `SELECT action_id
         FROM dj_privileged_employee_group
         WHERE customer_group_id = ?`,
        [groupId]
    );
    return rows.map((row) => Number(row.action_id));
}

async function replaceGroupActions(groupId, groupName, actionIds) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();
        await connection.execute(
            'DELETE FROM dj_privileged_employee_group WHERE customer_group_id = ?',
            [groupId]
        );

        for (const actionId of actionIds) {
            await connection.execute(
                `INSERT INTO dj_privileged_employee_group
                    (action_id, customer_group_id, customer_group)
                 VALUES (?, ?, ?)`,
                [actionId, groupId, groupName]
            );
        }

        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

async function listUsers() {
    const [rows] = await pool.execute(
        `SELECT
            e.employee_id,
            e.name,
            e.email,
            e.category_id,
            e.is_active,
            e.must_change_password,
            e.created_at,
            g.group_name,
            g.role_key,
            g.is_super_admin
         FROM dj_employee e
         LEFT JOIN dj_employee_group g ON g.id = e.category_id
         ORDER BY g.is_super_admin DESC, e.created_at DESC`
    );
    return rows;
}

async function findUserByEmail(email) {
    const [rows] = await pool.execute(
        `SELECT employee_id, email FROM dj_employee WHERE email = ? LIMIT 1`,
        [email]
    );
    return rows[0] || null;
}

async function findUserById(userId) {
    const [rows] = await pool.execute(
        `SELECT
            e.employee_id,
            e.name,
            e.email,
            e.category_id,
            e.is_active,
            g.group_name,
            g.role_key,
            g.is_super_admin
         FROM dj_employee e
         LEFT JOIN dj_employee_group g ON g.id = e.category_id
         WHERE e.employee_id = ?
         LIMIT 1`,
        [userId]
    );
    return rows[0] || null;
}

async function createUser({ name, email, roleId, passwordHash }) {
    const [result] = await pool.execute(
        `INSERT INTO dj_employee (name, email, category_id, password_hash, is_active, must_change_password)
         VALUES (?, ?, ?, ?, TRUE, TRUE)`,
        [name, email, roleId, passwordHash]
    );
    return result.insertId;
}

async function updateUser(userId, { name, roleId, isActive }) {
    await pool.execute(
        `UPDATE dj_employee
         SET name = COALESCE(?, name),
             category_id = COALESCE(?, category_id),
             is_active = COALESCE(?, is_active)
         WHERE employee_id = ?`,
        [name || null, roleId || null, isActive, userId]
    );
}

async function updatePassword(userId, passwordHash) {
    await pool.execute(
        `UPDATE dj_employee
         SET password_hash = ?, must_change_password = TRUE
         WHERE employee_id = ?`,
        [passwordHash, userId]
    );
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
            s.screen_id,
            s.screen_key,
            s.screen_name,
            s.route_path,
            s.description,
            s.sort_order
         FROM dj_employee e
         LEFT JOIN dj_employee_group g ON g.id = e.category_id
         LEFT JOIN dj_privileged_employee_group peg ON peg.customer_group_id = g.id
         LEFT JOIN dj_privileged_action pa ON pa.id = peg.action_id
         LEFT JOIN dj_admin_screen s ON s.is_active = TRUE
            AND (
                s.screen_key = pa.action_code
                OR s.screen_key = REPLACE(pa.action_code, '_privilege', '')
                OR (pa.action_code = 'client_privilege' AND s.screen_key = 'customers')
            )
         WHERE e.employee_id = ?
         ORDER BY s.sort_order, pa.action_code`,
        [employeeId]
    );
    return rows;
}

module.exports = {
    listScreens,
    listActions,
    listRoles,
    findRoleById,
    createRole,
    updateRole,
    listGroupActionIds,
    replaceGroupActions,
    listUsers,
    findUserByEmail,
    findUserById,
    createUser,
    updateUser,
    updatePassword,
    listAccessForEmployee,
};
