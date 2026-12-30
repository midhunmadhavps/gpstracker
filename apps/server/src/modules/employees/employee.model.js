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
            OR g.group_name LIKE ?
            OR CAST(e.employee_id AS CHAR) LIKE ?
            OR DATE_FORMAT(e.dob, '%Y-%m-%d') LIKE ?
            OR DATE_FORMAT(e.dob, '%d/%m/%Y') LIKE ?`,
        params: [like, like, like, like, like, like, like, like],
    };
}

async function countEmployees(search = '') {
    const filter = employeeSearch(search);
    const [rows] = await pool.execute(
        `SELECT COUNT(*) AS total
         FROM dj_employee e
         LEFT JOIN dj_employee_group g ON g.id = e.category_id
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
            e.name,
            DATE_FORMAT(e.dob, '%Y-%m-%d') AS dob,
            e.email,
            e.phone,
            e.address,
            e.category_id,
            e.is_active,
            g.group_name,
            g.role_key
         FROM dj_employee e
         LEFT JOIN dj_employee_group g ON g.id = e.category_id
         ${filter.sql}
         ORDER BY e.name ASC, e.employee_id ASC
         LIMIT ${safeLimit} OFFSET ${safeOffset}`,
        filter.params
    );
    return rows;
}

async function listCategories() {
    const [rows] = await pool.execute(
        `SELECT id, group_name, is_super_admin
         FROM dj_employee_group
         WHERE is_active = TRUE
         ORDER BY is_super_admin DESC, group_name ASC`
    );
    return rows;
}

async function findCategoryById(categoryId) {
    const [rows] = await pool.execute(
        `SELECT id, group_name, is_active, is_super_admin
         FROM dj_employee_group
         WHERE id = ?
         LIMIT 1`,
        [categoryId]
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
            e.name,
            DATE_FORMAT(e.dob, '%Y-%m-%d') AS dob,
            e.email,
            e.phone,
            e.address,
            e.category_id,
            e.is_active,
            g.group_name,
            g.role_key
         FROM dj_employee e
         LEFT JOIN dj_employee_group g ON g.id = e.category_id
         WHERE e.employee_id = ?
         LIMIT 1`,
        [employeeId]
    );
    return rows[0] || null;
}

async function updateEmployee(employeeId, { name, email, phone, address, dob, categoryId, isActive }) {
    await pool.execute(
        `UPDATE dj_employee
         SET name = ?,
             dob = ?,
             email = ?,
             phone = ?,
             address = ?,
             category_id = ?,
             is_active = ?
         WHERE employee_id = ?`,
        [name, dob, email, phone || null, address || null, categoryId, isActive, employeeId]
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
            g.role_key AS assigned_role_key
         FROM dj_clients c
         LEFT JOIN dj_employee e ON e.employee_id = c.employee_id
         LEFT JOIN dj_employee_group g ON g.id = e.category_id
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
            g.role_key AS assigned_role_key
         FROM dj_clients c
         LEFT JOIN dj_employee e ON e.employee_id = c.employee_id
         LEFT JOIN dj_employee_group g ON g.id = e.category_id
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

async function createEmployee({ name, email, phone, address, dob, categoryId, passwordHash }) {
    const [result] = await pool.execute(
        `INSERT INTO dj_employee
            (name, dob, email, phone, address, category_id, password_hash, is_active, must_change_password)
         VALUES (?, ?, ?, ?, ?, ?, ?, TRUE, TRUE)`,
        [name, dob, email, phone || null, address || null, categoryId, passwordHash]
    );
    return result.insertId;
}

module.exports = {
    countEmployees,
    listEmployees,
    listCategories,
    findCategoryById,
    findByEmail,
    findById,
    listAssignedClients,
    countClientsForAssignment,
    listClientsForAssignment,
    findClientAssignment,
    assignClient,
    unassignClient,
    createEmployee,
    updateEmployee,
};
