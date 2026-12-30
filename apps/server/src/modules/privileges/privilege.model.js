const { pool } = require('../../config/database');

async function listActions() {
    const [rows] = await pool.execute(
        `SELECT id, action_code, action_name, admin_user, user_level
         FROM dj_privileged_action
         ORDER BY id`
    );
    return rows;
}

function actionNameSearch(search) {
    if (!search) {
        return { sql: '', params: [] };
    }

    return {
        sql: 'WHERE action_name LIKE ?',
        params: [`%${search}%`],
    };
}

async function countActions(search = '') {
    const filter = actionNameSearch(search);
    const [rows] = await pool.execute(
        `SELECT COUNT(*) AS total
         FROM dj_privileged_action
         ${filter.sql}`,
        filter.params
    );
    return Number(rows[0]?.total || 0);
}

async function listActionNames({ search = '', limit = 5, offset = 0 } = {}) {
    const filter = actionNameSearch(search);
    const safeLimit = Math.max(1, Number(limit) || 5);
    const safeOffset = Math.max(0, Number(offset) || 0);
    const [rows] = await pool.query(
        `SELECT id, action_code, action_name, user_level
         FROM dj_privileged_action
         ${filter.sql}
         ORDER BY id ASC
         LIMIT ${safeLimit} OFFSET ${safeOffset}`,
        filter.params
    );
    return rows;
}

async function findActionById(actionId) {
    const [rows] = await pool.execute(
        `SELECT id, action_code, action_name, user_level
         FROM dj_privileged_action
         WHERE id = ?
         LIMIT 1`,
        [actionId]
    );
    return rows[0] || null;
}

async function findActionByCode(actionCode) {
    const [rows] = await pool.execute(
        `SELECT id, action_code, action_name, user_level
         FROM dj_privileged_action
         WHERE action_code = ?
         LIMIT 1`,
        [actionCode]
    );
    return rows[0] || null;
}

async function listGroupsForGrant() {
    const [rows] = await pool.execute(
        `SELECT id, department_name AS group_name
         FROM dj_department
         WHERE status = 1
         ORDER BY department_name ASC, id ASC`
    );
    return rows;
}

async function findGroupForGrant(groupId) {
    const [rows] = await pool.execute(
        `SELECT id, department_name AS group_name, status AS is_active
         FROM dj_department
         WHERE id = ?
         LIMIT 1`,
        [groupId]
    );
    return rows[0] || null;
}

async function findEmployeeForGrant(employeeId) {
    const [rows] = await pool.execute(
        `SELECT
            e.employee_id,
            e.name,
            e.email,
            e.is_active,
            dept.id AS group_id,
            dept.department_name AS group_name
         FROM dj_employee e
         LEFT JOIN dj_department dept ON dept.id = e.department_id
         WHERE e.employee_id = ?
         LIMIT 1`,
        [employeeId]
    );
    return rows[0] || null;
}

async function createAction({ actionCode, actionName }) {
    const [result] = await pool.execute(
        `INSERT INTO dj_privileged_action (action_code, action_name)
         VALUES (?, ?)`,
        [actionCode, actionName]
    );
    return result.insertId;
}

async function deleteActionAndGroupGrants(actionId) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();
        const [groupResult] = await connection.execute(
            'DELETE FROM dj_privileged_employee_group WHERE action_id = ?',
            [actionId]
        );
        await connection.execute(
            'DELETE FROM dj_privileged_employee_group_users WHERE action_id = ?',
            [actionId]
        );
        await connection.execute(
            'DELETE FROM dj_privileged_action WHERE id = ?',
            [actionId]
        );
        await connection.commit();
        return Number(groupResult.affectedRows || 0);
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

function assignedGroupSearch(actionId, search) {
    const params = [actionId];
    let sql = 'WHERE peg.action_id = ?';

    if (search) {
        sql += ' AND dept.department_name LIKE ?';
        params.push(`%${search}%`);
    }

    return { sql, params };
}

async function countAssignedGroups(actionId, search = '') {
    const filter = assignedGroupSearch(actionId, search);
    const [rows] = await pool.execute(
        `SELECT COUNT(*) AS total
         FROM dj_privileged_employee_group peg
         INNER JOIN dj_department dept ON dept.id = peg.customer_group_id
         ${filter.sql}`,
        filter.params
    );
    return Number(rows[0]?.total || 0);
}

async function listAssignedGroups(actionId, { search = '', limit = 5, offset = 0 } = {}) {
    const filter = assignedGroupSearch(actionId, search);
    const safeLimit = Math.max(1, Number(limit) || 5);
    const safeOffset = Math.max(0, Number(offset) || 0);
    const [rows] = await pool.query(
        `SELECT
            dept.id AS group_id,
            dept.department_name AS group_name
         FROM dj_privileged_employee_group peg
         INNER JOIN dj_department dept ON dept.id = peg.customer_group_id
         ${filter.sql}
         ORDER BY dept.department_name ASC, dept.id ASC
         LIMIT ${safeLimit} OFFSET ${safeOffset}`,
        filter.params
    );
    return rows;
}

function customEmployeeSearch(actionId, search) {
    const params = [actionId];
    let sql = 'WHERE pegu.action_id = ?';

    if (search) {
        const like = `%${search}%`;
        sql += ' AND (e.name LIKE ? OR e.email LIKE ? OR dept.department_name LIKE ?)';
        params.push(like, like, like);
    }

    return { sql, params };
}

async function countCustomEmployees(actionId, search = '') {
    const filter = customEmployeeSearch(actionId, search);
    const [rows] = await pool.execute(
        `SELECT COUNT(*) AS total
         FROM dj_privileged_employee_group_users pegu
         INNER JOIN dj_employee e ON e.employee_id = pegu.customer_id
         LEFT JOIN dj_department dept ON dept.id = e.department_id
         ${filter.sql}`,
        filter.params
    );
    return Number(rows[0]?.total || 0);
}

async function listCustomEmployees(actionId, { search = '', limit = 5, offset = 0 } = {}) {
    const filter = customEmployeeSearch(actionId, search);
    const safeLimit = Math.max(1, Number(limit) || 5);
    const safeOffset = Math.max(0, Number(offset) || 0);
    const [rows] = await pool.query(
        `SELECT
            e.employee_id,
            e.name,
            e.email,
            e.is_active,
            dept.id AS group_id,
            dept.department_name AS group_name
         FROM dj_privileged_employee_group_users pegu
         INNER JOIN dj_employee e ON e.employee_id = pegu.customer_id
         LEFT JOIN dj_department dept ON dept.id = e.department_id
         ${filter.sql}
         ORDER BY e.name ASC, e.employee_id ASC
         LIMIT ${safeLimit} OFFSET ${safeOffset}`,
        filter.params
    );
    return rows;
}

function grantEmployeeSearch(search) {
    const params = [];
    let sql = 'WHERE e.is_active = TRUE';

    if (search) {
        const like = `%${search}%`;
        sql += ' AND (e.name LIKE ? OR e.email LIKE ? OR dept.department_name LIKE ?)';
        params.push(like, like, like);
    }

    return { sql, params };
}

async function countEmployeesForGrant(search = '') {
    const filter = grantEmployeeSearch(search);
    const [rows] = await pool.execute(
        `SELECT COUNT(*) AS total
         FROM dj_employee e
         LEFT JOIN dj_department dept ON dept.id = e.department_id
         ${filter.sql}`,
        filter.params
    );
    return Number(rows[0]?.total || 0);
}

async function listEmployeesForGrant(actionId, { search = '', limit = 5, offset = 0 } = {}) {
    const filter = grantEmployeeSearch(search);
    const safeLimit = Math.max(1, Number(limit) || 5);
    const safeOffset = Math.max(0, Number(offset) || 0);
    const [rows] = await pool.query(
        `SELECT
            e.employee_id,
            e.name,
            e.email,
            dept.id AS group_id,
            dept.department_name AS group_name,
            CASE WHEN pegu.id IS NULL THEN 0 ELSE 1 END AS already_assigned
         FROM dj_employee e
         LEFT JOIN dj_department dept ON dept.id = e.department_id
         LEFT JOIN dj_privileged_employee_group_users pegu
            ON pegu.customer_id = e.employee_id AND pegu.action_id = ?
         ${filter.sql}
         ORDER BY e.name ASC, e.employee_id ASC
         LIMIT ${safeLimit} OFFSET ${safeOffset}`,
        [actionId, ...filter.params]
    );
    return rows;
}

async function createGroupGrant(actionId, groupId, groupName) {
    await pool.execute(
        `INSERT INTO dj_privileged_employee_group
            (action_id, customer_group_id, customer_group)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE customer_group = VALUES(customer_group)`,
        [actionId, groupId, groupName]
    );
}

async function findGroupGrant(actionId, groupId) {
    const [rows] = await pool.execute(
        `SELECT id, action_id, customer_group_id, customer_group
         FROM dj_privileged_employee_group
         WHERE action_id = ? AND customer_group_id = ?
         LIMIT 1`,
        [actionId, groupId]
    );
    return rows[0] || null;
}

async function deleteGroupGrant(actionId, groupId) {
    const [result] = await pool.execute(
        `DELETE FROM dj_privileged_employee_group
         WHERE action_id = ? AND customer_group_id = ?`,
        [actionId, groupId]
    );
    return Number(result.affectedRows || 0);
}

async function createUserGrant(actionId, employeeId) {
    await pool.execute(
        `INSERT INTO dj_privileged_employee_group_users (action_id, customer_id)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE customer_id = VALUES(customer_id)`,
        [actionId, employeeId]
    );
}

async function findUserGrant(actionId, employeeId) {
    const [rows] = await pool.execute(
        `SELECT id, action_id, customer_id
         FROM dj_privileged_employee_group_users
         WHERE action_id = ? AND customer_id = ?
         LIMIT 1`,
        [actionId, employeeId]
    );
    return rows[0] || null;
}

async function deleteUserGrant(actionId, employeeId) {
    const [result] = await pool.execute(
        `DELETE FROM dj_privileged_employee_group_users
         WHERE action_id = ? AND customer_id = ?`,
        [actionId, employeeId]
    );
    return Number(result.affectedRows || 0);
}

async function listAccessForEmployee(employeeId) {
    const [rows] = await pool.execute(
        `SELECT
            e.is_active AS user_active,
            dept.status AS role_active,
            e.is_super_admin,
            dept.id AS group_id,
            pa.id AS action_id,
            pa.action_code,
            pa.action_name,
            pa.user_level
         FROM dj_employee e
         LEFT JOIN dj_department dept ON dept.id = e.department_id
         LEFT JOIN (
            SELECT action_id, customer_group_id AS group_id
            FROM dj_privileged_employee_group
            UNION
            SELECT action_id, NULL AS group_id
            FROM dj_privileged_employee_group_users
            WHERE customer_id = ?
         ) grants ON grants.group_id = dept.id OR grants.group_id IS NULL
         LEFT JOIN dj_privileged_action pa ON pa.id = grants.action_id
         WHERE e.employee_id = ?
         ORDER BY pa.id`,
        [employeeId, employeeId]
    );
    return rows;
}

module.exports = {
    listActions,
    countActions,
    listActionNames,
    findActionById,
    findActionByCode,
    listGroupsForGrant,
    findGroupForGrant,
    findEmployeeForGrant,
    createAction,
    deleteActionAndGroupGrants,
    countAssignedGroups,
    listAssignedGroups,
    countCustomEmployees,
    listCustomEmployees,
    countEmployeesForGrant,
    listEmployeesForGrant,
    createGroupGrant,
    findGroupGrant,
    deleteGroupGrant,
    createUserGrant,
    findUserGrant,
    deleteUserGrant,
    listAccessForEmployee,
};
