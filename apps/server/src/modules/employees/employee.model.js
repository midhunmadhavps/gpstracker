const { pool } = require('../../config/database');

function employeeSearch(search) {
    if (!search) {
        return { sql: '', params: [] };
    }

    const like = `%${search}%`;
    return {
        sql: `WHERE e.name LIKE ?
            OR e.email LIKE ?
            OR e.phone LIKE ?
            OR e.address LIKE ?
            OR dept.department_name LIKE ?
            OR des.designation_name LIKE ?
            OR CAST(e.employee_id AS CHAR) LIKE ?
            OR e.employee_code LIKE ?
            OR e.gender LIKE ?
            OR e.employment_type LIKE ?
            OR DATE_FORMAT(e.dob, '%Y-%m-%d') LIKE ?
            OR DATE_FORMAT(e.dob, '%d/%m/%Y') LIKE ?
            OR DATE_FORMAT(e.date_of_joining, '%Y-%m-%d') LIKE ?
            OR DATE_FORMAT(e.date_of_joining, '%d/%m/%Y') LIKE ?`,
        params: [like, like, like, like, like, like, like, like, like, like, like, like, like, like],
    };
}

async function countEmployees(search = '') {
    const filter = employeeSearch(search);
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

async function listEmployees({ search = '', limit = 5, offset = 0 } = {}) {
    const filter = employeeSearch(search);
    const safeLimit = Math.max(1, Number(limit) || 5);
    const safeOffset = Math.max(0, Number(offset) || 0);
    const [rows] = await pool.query(
        `SELECT
            e.employee_id,
            e.employee_code,
            e.name,
            DATE_FORMAT(e.dob, '%Y-%m-%d') AS dob,
            e.email,
            e.phone,
            e.address,
            e.photo,
            e.gender,
            DATE_FORMAT(e.date_of_joining, '%Y-%m-%d') AS date_of_joining,
            e.employment_type,
            e.department_id,
            e.designation_id,
            e.is_super_admin,
            e.is_active,
            dept.department_name,
            des.designation_name,
            des.designation_code
         FROM dj_employee e
         LEFT JOIN dj_department dept ON dept.id = e.department_id
         LEFT JOIN dj_designation des ON des.id = e.designation_id
         ${filter.sql}
         ORDER BY e.name ASC, e.employee_id ASC
         LIMIT ${safeLimit} OFFSET ${safeOffset}`,
        filter.params
    );
    return rows;
}

async function listDepartments() {
    const [rows] = await pool.execute(
        `SELECT id, department_name, department_code
         FROM dj_department
         WHERE status = 1
         ORDER BY department_name ASC, id ASC`
    );
    return rows;
}

async function listDesignations(departmentId = null) {
    const params = [];
    let sql = `SELECT id, department_id, designation_name, designation_code
         FROM dj_designation
         WHERE status = 1`;

    if (departmentId) {
        sql += ' AND department_id = ?';
        params.push(departmentId);
    }

    sql += ' ORDER BY designation_name ASC, id ASC';
    const [rows] = await pool.execute(sql, params);
    return rows;
}

async function findDepartmentById(departmentId) {
    const [rows] = await pool.execute(
        `SELECT id, department_name, department_code, status
         FROM dj_department
         WHERE id = ?
         LIMIT 1`,
        [departmentId]
    );
    return rows[0] || null;
}

async function findDesignationById(designationId) {
    const [rows] = await pool.execute(
        `SELECT id, department_id, designation_name, designation_code, status
         FROM dj_designation
         WHERE id = ?
         LIMIT 1`,
        [designationId]
    );
    return rows[0] || null;
}

async function findByEmail(email) {
    const [rows] = await pool.execute(
        `SELECT employee_id, email FROM dj_employee WHERE email = ? LIMIT 1`,
        [email]
    );
    return rows[0] || null;
}

async function findById(employeeId) {
    const [rows] = await pool.execute(
        `SELECT
            e.employee_id,
            e.employee_code,
            e.name,
            DATE_FORMAT(e.dob, '%Y-%m-%d') AS dob,
            e.email,
            e.phone,
            e.address,
            e.photo,
            e.gender,
            DATE_FORMAT(e.date_of_joining, '%Y-%m-%d') AS date_of_joining,
            e.employment_type,
            e.department_id,
            e.designation_id,
            e.is_super_admin,
            e.is_active,
            dept.department_name,
            des.designation_name,
            des.designation_code
         FROM dj_employee e
         LEFT JOIN dj_department dept ON dept.id = e.department_id
         LEFT JOIN dj_designation des ON des.id = e.designation_id
         WHERE e.employee_id = ?
         LIMIT 1`,
        [employeeId]
    );
    return rows[0] || null;
}

async function findLatestEmployeeCode() {
    const [rows] = await pool.execute(
        `SELECT employee_code
         FROM dj_employee
         WHERE employee_code REGEXP '^EMP-[0-9]+$'
         ORDER BY CAST(SUBSTRING(employee_code, 5) AS UNSIGNED) DESC
         LIMIT 1`
    );
    return rows[0]?.employee_code || null;
}

async function updateEmployee(employeeId, {
    name,
    email,
    phone,
    address,
    dob,
    departmentId,
    designationId,
    isActive,
    photo,
    gender,
    dateOfJoining,
    employmentType,
}) {
    await pool.execute(
        `UPDATE dj_employee
         SET name = ?,
             dob = ?,
             email = ?,
             phone = ?,
             address = ?,
             photo = ?,
             gender = ?,
             date_of_joining = ?,
             employment_type = ?,
             department_id = ?,
             designation_id = ?,
             is_active = ?
         WHERE employee_id = ?`,
        [
            name,
            dob,
            email,
            phone || null,
            address || null,
            photo || null,
            gender || null,
            dateOfJoining || null,
            employmentType || null,
            departmentId,
            designationId,
            isActive,
            employeeId,
        ]
    );
}

async function listAssignedClients(employeeId) {
    const [rows] = await pool.execute(
        `SELECT
            client_id,
            client_name,
            email,
            phone,
            company_name,
            address,
            is_active
         FROM dj_clients
         WHERE employee_id = ?
         ORDER BY client_name ASC, client_id ASC`,
        [employeeId]
    );
    return rows;
}

async function countClientsForAssignment() {
    const [rows] = await pool.execute('SELECT COUNT(*) AS total FROM dj_clients');
    return Number(rows[0]?.total || 0);
}

async function listClientsForAssignment({ limit = 5, offset = 0 } = {}) {
    const safeLimit = Math.max(1, Number(limit) || 5);
    const safeOffset = Math.max(0, Number(offset) || 0);
    const [rows] = await pool.query(
        `SELECT
            c.client_id,
            c.client_name,
            c.employee_id,
            e.name AS assigned_employee_name,
            des.designation_code AS assigned_designation_code
         FROM dj_clients c
         LEFT JOIN dj_employee e ON e.employee_id = c.employee_id
         LEFT JOIN dj_designation des ON des.id = e.designation_id
         ORDER BY c.client_name ASC, c.client_id ASC
         LIMIT ${safeLimit} OFFSET ${safeOffset}`
    );
    return rows;
}

async function findClientAssignment(clientId) {
    const [rows] = await pool.execute(
        `SELECT
            c.client_id,
            c.client_name,
            c.employee_id,
            e.name AS assigned_employee_name,
            des.designation_code AS assigned_designation_code
         FROM dj_clients c
         LEFT JOIN dj_employee e ON e.employee_id = c.employee_id
         LEFT JOIN dj_designation des ON des.id = e.designation_id
         WHERE c.client_id = ?
         LIMIT 1`,
        [clientId]
    );
    return rows[0] || null;
}

async function assignClient(clientId, employeeId) {
    await pool.execute(
        `UPDATE dj_clients
         SET employee_id = ?
         WHERE client_id = ?`,
        [employeeId, clientId]
    );
}

async function unassignClient(clientId, employeeId) {
    const [result] = await pool.execute(
        `UPDATE dj_clients
         SET employee_id = NULL
         WHERE client_id = ?
           AND employee_id = ?`,
        [clientId, employeeId]
    );
    return result.affectedRows;
}

async function createEmployee({
    employeeCode,
    name,
    email,
    phone,
    address,
    dob,
    departmentId,
    designationId,
    passwordHash,
    photo,
    gender,
    dateOfJoining,
    employmentType,
}) {
    const [result] = await pool.execute(
        `INSERT INTO dj_employee
            (employee_code, name, dob, email, phone, address, photo, gender, date_of_joining, employment_type, department_id, designation_id, password_hash, is_active, must_change_password)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE, TRUE)`,
        [
            employeeCode,
            name,
            dob,
            email,
            phone || null,
            address || null,
            photo || null,
            gender,
            dateOfJoining,
            employmentType,
            departmentId,
            designationId,
            passwordHash,
        ]
    );
    return result.insertId;
}

module.exports = {
    countEmployees,
    listEmployees,
    listDepartments,
    listDesignations,
    findDepartmentById,
    findDesignationById,
    findByEmail,
    findById,
    findLatestEmployeeCode,
    listAssignedClients,
    countClientsForAssignment,
    listClientsForAssignment,
    findClientAssignment,
    assignClient,
    unassignClient,
    createEmployee,
    updateEmployee,
};
