const { pool } = require('../../config/database');

async function findEmployeeByEmail(email) {
    const [rows] = await pool.execute(
        `SELECT
            e.employee_id,
            e.name,
            e.email,
            e.department_id,
            e.designation_id,
            e.password_hash,
            e.is_active,
            e.is_super_admin,
            dept.department_name,
            des.designation_name,
            des.designation_code,
            dept.status AS role_active
         FROM dj_employee e
         LEFT JOIN dj_department dept
            ON dept.id = e.department_id
         LEFT JOIN dj_designation des
            ON des.id = e.designation_id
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
            e.department_id,
            e.designation_id,
            e.is_active,
            e.is_super_admin,
            dept.department_name,
            des.designation_name,
            des.designation_code,
            dept.status AS role_active,
            e.created_at,
            e.updated_at
         FROM dj_employee e
         LEFT JOIN dj_department dept
            ON dept.id = e.department_id
         LEFT JOIN dj_designation des
            ON des.id = e.designation_id
         WHERE e.employee_id = ?
         LIMIT 1`,
        [employeeId]
    );

    return rows[0] || null;
}

async function createSession({ employeeId, clientApp, sessionToken, actionCodes, actions, expiresAt }) {
    await pool.execute(
        `INSERT INTO dj_employee_session
            (employee_id, client_app, session_token, action_codes, actions_json, expires_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
            employeeId,
            clientApp,
            sessionToken,
            JSON.stringify(actionCodes || []),
            JSON.stringify(actions || []),
            expiresAt,
        ]
    );
}

async function findSession(sessionToken) {
    const [rows] = await pool.execute(
        `SELECT session_id, employee_id, client_app, session_token, action_codes, actions_json, expires_at
         FROM dj_employee_session
         WHERE session_token = ?
           AND expires_at > NOW()
         LIMIT 1`,
        [sessionToken]
    );
    return rows[0] || null;
}

async function deleteSession(sessionToken) {
    if (!sessionToken) {
        return;
    }

    await pool.execute(
        'DELETE FROM dj_employee_session WHERE session_token = ?',
        [sessionToken]
    );
}

module.exports = {
    findEmployeeByEmail,
    findEmployeeById,
    createSession,
    findSession,
    deleteSession,
};
