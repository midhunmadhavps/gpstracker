const { pool } = require('../../config/database');

function paging(limit, offset) {
    return {
        safeLimit: Math.max(1, Number(limit) || 5),
        safeOffset: Math.max(0, Number(offset) || 0),
    };
}

function searchFilter(columns, search) {
    if (!search) {
        return { sql: '', params: [] };
    }

    const like = `%${search}%`;
    return {
        sql: `WHERE ${columns.map((column) => `${column} LIKE ?`).join(' OR ')}`,
        params: columns.map(() => like),
    };
}

async function countDepartments(search = '') {
    const filter = searchFilter(['department_name', 'department_code'], search);
    const [rows] = await pool.execute(
        `SELECT COUNT(*) AS total FROM dj_department ${filter.sql}`,
        filter.params
    );
    return Number(rows[0]?.total || 0);
}

async function listDepartments({ search = '', limit = 5, offset = 0 } = {}) {
    const filter = searchFilter(['department_name', 'department_code'], search);
    const { safeLimit, safeOffset } = paging(limit, offset);
    const [rows] = await pool.query(
        `SELECT id, department_name, department_code, status, created_at
         FROM dj_department
         ${filter.sql}
         ORDER BY department_name ASC, id ASC
         LIMIT ${safeLimit} OFFSET ${safeOffset}`,
        filter.params
    );
    return rows;
}

async function listDepartmentOptions() {
    const [rows] = await pool.execute(
        `SELECT id, department_name, department_code, status
         FROM dj_department
         ORDER BY department_name ASC, id ASC`
    );
    return rows;
}

async function findDepartmentById(departmentId) {
    const [rows] = await pool.execute(
        `SELECT id, department_name, department_code, status, created_at
         FROM dj_department
         WHERE id = ?
         LIMIT 1`,
        [departmentId]
    );
    return rows[0] || null;
}

async function findDepartmentByCode(departmentCode, excludeId = null) {
    const params = [departmentCode];
    let sql = `SELECT id FROM dj_department WHERE department_code = ?`;
    if (excludeId) {
        sql += ' AND id <> ?';
        params.push(excludeId);
    }
    sql += ' LIMIT 1';
    const [rows] = await pool.execute(sql, params);
    return rows[0] || null;
}

async function createDepartment({ departmentName, departmentCode }) {
    const [result] = await pool.execute(
        `INSERT INTO dj_department (department_name, department_code, status)
         VALUES (?, ?, 1)`,
        [departmentName, departmentCode]
    );
    return result.insertId;
}

async function updateDepartment(departmentId, { departmentName }) {
    await pool.execute(
        `UPDATE dj_department
         SET department_name = ?
         WHERE id = ?`,
        [departmentName, departmentId]
    );
}

async function listEmployeesByDepartment(departmentId) {
    const [rows] = await pool.execute(
        `SELECT employee_id, employee_code, name, email
         FROM dj_employee
         WHERE department_id = ?
         ORDER BY name ASC, employee_id ASC`,
        [departmentId]
    );
    return rows;
}

async function listDesignationsByDepartment(departmentId) {
    const [rows] = await pool.execute(
        `SELECT id, designation_name, designation_code
         FROM dj_designation
         WHERE department_id = ?
         ORDER BY designation_name ASC, id ASC`,
        [departmentId]
    );
    return rows;
}

async function deleteDepartment(departmentId) {
    await pool.execute(
        `DELETE FROM dj_privileged_department WHERE department_id = ?`,
        [departmentId]
    );
    const [result] = await pool.execute(
        `DELETE FROM dj_department WHERE id = ?`,
        [departmentId]
    );
    return Number(result.affectedRows || 0);
}

async function countDesignations(search = '') {
    const filter = searchFilter(
        ['d.designation_name', 'd.designation_code', 'dept.department_name'],
        search
    );
    const [rows] = await pool.execute(
        `SELECT COUNT(*) AS total
         FROM dj_designation d
         INNER JOIN dj_department dept ON dept.id = d.department_id
         ${filter.sql}`,
        filter.params
    );
    return Number(rows[0]?.total || 0);
}

async function listDesignations({ search = '', limit = 5, offset = 0 } = {}) {
    const filter = searchFilter(
        ['d.designation_name', 'd.designation_code', 'dept.department_name'],
        search
    );
    const { safeLimit, safeOffset } = paging(limit, offset);
    const [rows] = await pool.query(
        `SELECT
            d.id,
            d.department_id,
            d.designation_name,
            d.designation_code,
            d.status,
            d.created_at,
            dept.department_name,
            dept.department_code
         FROM dj_designation d
         INNER JOIN dj_department dept ON dept.id = d.department_id
         ${filter.sql}
         ORDER BY dept.department_name ASC, d.designation_name ASC, d.id ASC
         LIMIT ${safeLimit} OFFSET ${safeOffset}`,
        filter.params
    );
    return rows;
}

async function findDesignationById(designationId) {
    const [rows] = await pool.execute(
        `SELECT
            d.id,
            d.department_id,
            d.designation_name,
            d.designation_code,
            d.status,
            d.created_at,
            dept.department_name,
            dept.department_code
         FROM dj_designation d
         INNER JOIN dj_department dept ON dept.id = d.department_id
         WHERE d.id = ?
         LIMIT 1`,
        [designationId]
    );
    return rows[0] || null;
}

async function findDesignationByCode(departmentId, designationCode, excludeId = null) {
    const params = [departmentId, designationCode];
    let sql = `SELECT id FROM dj_designation WHERE department_id = ? AND designation_code = ?`;
    if (excludeId) {
        sql += ' AND id <> ?';
        params.push(excludeId);
    }
    sql += ' LIMIT 1';
    const [rows] = await pool.execute(sql, params);
    return rows[0] || null;
}

async function createDesignation({ departmentId, designationName, designationCode }) {
    const [result] = await pool.execute(
        `INSERT INTO dj_designation (department_id, designation_name, designation_code, status)
         VALUES (?, ?, ?, 1)`,
        [departmentId, designationName, designationCode]
    );
    return result.insertId;
}

async function updateDesignation(designationId, { departmentId, designationName }) {
    await pool.execute(
        `UPDATE dj_designation
         SET department_id = ?, designation_name = ?
         WHERE id = ?`,
        [departmentId, designationName, designationId]
    );
}

async function listEmployeesByDesignation(designationId) {
    const [rows] = await pool.execute(
        `SELECT employee_id, employee_code, name, email
         FROM dj_employee
         WHERE designation_id = ?
         ORDER BY name ASC, employee_id ASC`,
        [designationId]
    );
    return rows;
}

async function deleteDesignation(designationId) {
    await pool.execute(
        `DELETE FROM dj_privileged_designation WHERE designation_id = ?`,
        [designationId]
    );
    const [result] = await pool.execute(
        `DELETE FROM dj_designation WHERE id = ?`,
        [designationId]
    );
    return Number(result.affectedRows || 0);
}

module.exports = {
    countDepartments,
    listDepartments,
    listDepartmentOptions,
    findDepartmentById,
    findDepartmentByCode,
    createDepartment,
    updateDepartment,
    listEmployeesByDepartment,
    listDesignationsByDepartment,
    deleteDepartment,
    countDesignations,
    listDesignations,
    findDesignationById,
    findDesignationByCode,
    createDesignation,
    updateDesignation,
    listEmployeesByDesignation,
    deleteDesignation,
};
