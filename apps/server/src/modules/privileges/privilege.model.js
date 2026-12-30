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

async function listDesignationsForGrant(actionId) {
    const [rows] = await pool.execute(
        `SELECT
            d.id,
            d.designation_name,
            d.designation_code,
            dept.id AS department_id,
            dept.department_name,
            CASE WHEN pd.id IS NULL THEN 0 ELSE 1 END AS already_assigned
         FROM dj_designation d
         INNER JOIN dj_department dept ON dept.id = d.department_id
         LEFT JOIN dj_privileged_designation pd
            ON pd.designation_id = d.id AND pd.action_id = ?
         WHERE d.status = 1 AND dept.status = 1
         ORDER BY dept.department_name ASC, d.designation_name ASC, d.id ASC`,
        [actionId]
    );
    return rows;
}

async function findDesignationForGrant(designationId) {
    const [rows] = await pool.execute(
        `SELECT
            d.id,
            d.designation_name,
            d.designation_code,
            d.status AS is_active,
            dept.id AS department_id,
            dept.department_name,
            dept.status AS department_active
         FROM dj_designation d
         INNER JOIN dj_department dept ON dept.id = d.department_id
         WHERE d.id = ?
         LIMIT 1`,
        [designationId]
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

async function grantActionToSuperAdminDesignations(actionId) {
    await pool.execute(
        `INSERT INTO dj_privileged_designation (action_id, designation_id, designation)
         SELECT ?, d.id, d.designation_name
         FROM dj_designation d
         INNER JOIN dj_department dept ON dept.id = d.department_id
         WHERE d.designation_code = 'SUPER_ADMIN'
            OR (d.designation_name = 'Super Admin' AND dept.department_code = 'ADMIN')
         ON DUPLICATE KEY UPDATE designation = VALUES(designation)`,
        [actionId]
    );
}

async function deleteActionAndGroupGrants(actionId) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();
        const [groupResult] = await connection.execute(
            'DELETE FROM dj_privileged_department WHERE action_id = ?',
            [actionId]
        );
        await connection.execute(
            'DELETE FROM dj_privileged_employees WHERE action_id = ?',
            [actionId]
        );
        await connection.execute(
            'DELETE FROM dj_privileged_designation WHERE action_id = ?',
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
         FROM dj_privileged_department peg
         INNER JOIN dj_department dept ON dept.id = peg.department_id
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
         FROM dj_privileged_department peg
         INNER JOIN dj_department dept ON dept.id = peg.department_id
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
        sql += ' AND (e.name LIKE ? OR e.email LIKE ? OR dept.department_name LIKE ? OR des.designation_name LIKE ?)';
        params.push(like, like, like, like);
    }

    return { sql, params };
}

async function countCustomEmployees(actionId, search = '') {
    const filter = customEmployeeSearch(actionId, search);
    const [rows] = await pool.execute(
        `SELECT COUNT(*) AS total
         FROM dj_privileged_employees pegu
         INNER JOIN dj_employee e ON e.employee_id = pegu.employee_id
         LEFT JOIN dj_department dept ON dept.id = e.department_id
         LEFT JOIN dj_designation des ON des.id = e.designation_id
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
            dept.department_name AS group_name,
            des.id AS designation_id,
            des.designation_name
         FROM dj_privileged_employees pegu
         INNER JOIN dj_employee e ON e.employee_id = pegu.employee_id
         LEFT JOIN dj_department dept ON dept.id = e.department_id
         LEFT JOIN dj_designation des ON des.id = e.designation_id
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
        sql += ' AND (e.name LIKE ? OR e.email LIKE ? OR dept.department_name LIKE ? OR des.designation_name LIKE ?)';
        params.push(like, like, like, like);
    }

    return { sql, params };
}

async function countEmployeesForGrant(search = '') {
    const filter = grantEmployeeSearch(search);
    const [rows] = await pool.execute(
        `SELECT COUNT(*) AS total
         FROM dj_employee e
         LEFT JOIN dj_department dept ON dept.id = e.department_id
         LEFT JOIN dj_designation des ON des.id = e.designation_id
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
            des.id AS designation_id,
            des.designation_name,
            CASE WHEN pegu.id IS NULL THEN 0 ELSE 1 END AS already_assigned
         FROM dj_employee e
         LEFT JOIN dj_department dept ON dept.id = e.department_id
         LEFT JOIN dj_designation des ON des.id = e.designation_id
         LEFT JOIN dj_privileged_employees pegu
            ON pegu.employee_id = e.employee_id AND pegu.action_id = ?
         ${filter.sql}
         ORDER BY e.name ASC, e.employee_id ASC
         LIMIT ${safeLimit} OFFSET ${safeOffset}`,
        [actionId, ...filter.params]
    );
    return rows;
}

async function createGroupGrant(actionId, groupId, groupName) {
    await pool.execute(
        `INSERT INTO dj_privileged_department
            (action_id, department_id, department)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE department = VALUES(department)`,
        [actionId, groupId, groupName]
    );
}

async function findGroupGrant(actionId, groupId) {
    const [rows] = await pool.execute(
        `SELECT id, action_id, department_id, department
         FROM dj_privileged_department
         WHERE action_id = ? AND department_id = ?
         LIMIT 1`,
        [actionId, groupId]
    );
    return rows[0] || null;
}

async function deleteGroupGrant(actionId, groupId) {
    const [result] = await pool.execute(
        `DELETE FROM dj_privileged_department
         WHERE action_id = ? AND department_id = ?`,
        [actionId, groupId]
    );
    return Number(result.affectedRows || 0);
}

async function createUserGrant(actionId, employeeId) {
    await pool.execute(
        `INSERT INTO dj_privileged_employees (action_id, employee_id)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE employee_id = VALUES(employee_id)`,
        [actionId, employeeId]
    );
}

async function findUserGrant(actionId, employeeId) {
    const [rows] = await pool.execute(
        `SELECT id, action_id, employee_id
         FROM dj_privileged_employees
         WHERE action_id = ? AND employee_id = ?
         LIMIT 1`,
        [actionId, employeeId]
    );
    return rows[0] || null;
}

async function deleteUserGrant(actionId, employeeId) {
    const [result] = await pool.execute(
        `DELETE FROM dj_privileged_employees
         WHERE action_id = ? AND employee_id = ?`,
        [actionId, employeeId]
    );
    return Number(result.affectedRows || 0);
}

function assignedDesignationSearch(actionId, search) {
    const params = [actionId];
    let sql = 'WHERE pd.action_id = ?';

    if (search) {
        const like = `%${search}%`;
        sql += ' AND (d.designation_name LIKE ? OR d.designation_code LIKE ? OR dept.department_name LIKE ?)';
        params.push(like, like, like);
    }

    return { sql, params };
}

async function countAssignedDesignations(actionId, search = '') {
    const filter = assignedDesignationSearch(actionId, search);
    const [rows] = await pool.execute(
        `SELECT COUNT(*) AS total
         FROM dj_privileged_designation pd
         INNER JOIN dj_designation d ON d.id = pd.designation_id
         INNER JOIN dj_department dept ON dept.id = d.department_id
         ${filter.sql}`,
        filter.params
    );
    return Number(rows[0]?.total || 0);
}

async function listAssignedDesignations(actionId, { search = '', limit = 5, offset = 0 } = {}) {
    const filter = assignedDesignationSearch(actionId, search);
    const safeLimit = Math.max(1, Number(limit) || 5);
    const safeOffset = Math.max(0, Number(offset) || 0);
    const [rows] = await pool.query(
        `SELECT
            d.id AS designation_id,
            d.designation_name,
            d.designation_code,
            dept.id AS department_id,
            dept.department_name
         FROM dj_privileged_designation pd
         INNER JOIN dj_designation d ON d.id = pd.designation_id
         INNER JOIN dj_department dept ON dept.id = d.department_id
         ${filter.sql}
         ORDER BY dept.department_name ASC, d.designation_name ASC, d.id ASC
         LIMIT ${safeLimit} OFFSET ${safeOffset}`,
        filter.params
    );
    return rows;
}

async function createDesignationGrant(actionId, designationId, designationName) {
    await pool.execute(
        `INSERT INTO dj_privileged_designation (action_id, designation_id, designation)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE designation = VALUES(designation)`,
        [actionId, designationId, designationName]
    );
}

async function findDesignationGrant(actionId, designationId) {
    const [rows] = await pool.execute(
        `SELECT id, action_id, designation_id, designation
         FROM dj_privileged_designation
         WHERE action_id = ? AND designation_id = ?
         LIMIT 1`,
        [actionId, designationId]
    );
    return rows[0] || null;
}

async function deleteDesignationGrant(actionId, designationId) {
    const [result] = await pool.execute(
        `DELETE FROM dj_privileged_designation
         WHERE action_id = ? AND designation_id = ?`,
        [actionId, designationId]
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
            SELECT action_id
            FROM dj_privileged_department
            WHERE department_id = (
                SELECT department_id FROM dj_employee WHERE employee_id = ? LIMIT 1
            )
            UNION
            SELECT action_id
            FROM dj_privileged_designation
            WHERE designation_id = (
                SELECT designation_id FROM dj_employee WHERE employee_id = ? LIMIT 1
            )
            UNION
            SELECT action_id
            FROM dj_privileged_employees
            WHERE employee_id = ?
         ) grants ON 1 = 1
         LEFT JOIN dj_privileged_action pa ON pa.id = grants.action_id
         WHERE e.employee_id = ?
         ORDER BY pa.id`,
        [employeeId, employeeId, employeeId, employeeId]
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
    listDesignationsForGrant,
    findDesignationForGrant,
    findEmployeeForGrant,
    createAction,
    grantActionToSuperAdminDesignations,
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
    countAssignedDesignations,
    listAssignedDesignations,
    createDesignationGrant,
    findDesignationGrant,
    deleteDesignationGrant,
    listAccessForEmployee,
};
