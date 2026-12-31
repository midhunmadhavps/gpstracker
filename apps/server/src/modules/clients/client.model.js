const { pool } = require('../../config/database');

const CLIENT_COLUMNS = `
    client_id,
    client_name,
    email,
    phone,
    company_name,
    address,
    latitude,
    longitude,
    location_link,
    appointments_count,
    requests_count,
    rating,
    employee_id,
    is_active,
    created_at,
    updated_at
`;

function assignmentClause(employeeId) {
    if (!employeeId) {
        return { sql: '', params: [] };
    }

    return {
        sql: 'employee_id = ?',
        params: [employeeId],
    };
}

function whereSql(parts) {
    const filters = parts.filter(Boolean);
    return filters.length ? `WHERE ${filters.join(' AND ')}` : '';
}

async function getDashboardStats(employeeId = null) {
    const assignment = assignmentClause(employeeId);
    const [rows] = await pool.execute(
        `SELECT
            COUNT(*) AS total_clients,
            SUM(CASE WHEN is_active = TRUE THEN 1 ELSE 0 END) AS active_clients,
            SUM(CASE WHEN is_active = FALSE THEN 1 ELSE 0 END) AS inactive_clients,
            SUM(CASE WHEN DATE(created_at) = CURDATE() THEN 1 ELSE 0 END) AS added_today
         FROM dj_clients
         ${whereSql([assignment.sql])}`,
        assignment.params
    );

    return rows[0];
}

async function findLatestClient(employeeId = null) {
    const assignment = assignmentClause(employeeId);
    const [rows] = await pool.execute(
        `SELECT ${CLIENT_COLUMNS}
         FROM dj_clients
         ${whereSql([assignment.sql])}
         ORDER BY created_at DESC, client_id DESC
         LIMIT 1`,
        assignment.params
    );

    return rows[0] || null;
}

async function listRecentClients(limit = 5, employeeId = null) {
    const safeLimit = Math.min(Math.max(Number(limit) || 5, 1), 20);
    const assignment = assignmentClause(employeeId);
    const [rows] = await pool.query(
        `SELECT ${CLIENT_COLUMNS}
         FROM dj_clients
         ${whereSql([assignment.sql])}
         ORDER BY updated_at DESC, client_id DESC
         LIMIT ${safeLimit}`,
        assignment.params
    );

    return rows;
}

async function listClients({ search = '', limit = 50, offset = 0, employeeId = null } = {}) {
    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
    const safeOffset = Math.max(Number(offset) || 0, 0);
    const term = String(search || '').trim();
    const assignment = assignmentClause(employeeId);

    if (!term) {
        const [countRows] = await pool.execute(
            `SELECT COUNT(*) AS total FROM dj_clients ${whereSql([assignment.sql])}`,
            assignment.params
        );
        const [rows] = await pool.query(
            `SELECT ${CLIENT_COLUMNS}
             FROM dj_clients
             ${whereSql([assignment.sql])}
             ORDER BY client_name ASC, client_id ASC
             LIMIT ${safeLimit} OFFSET ${safeOffset}`,
            assignment.params
        );

        return {
            total: Number(countRows[0].total || 0),
            rows,
        };
    }

    const like = `%${term}%`;
    const searchSql = `(client_name LIKE ? OR email LIKE ? OR phone LIKE ? OR company_name LIKE ?)`;
    const params = [...assignment.params, like, like, like, like];
    const [countRows] = await pool.execute(
        `SELECT COUNT(*) AS total
         FROM dj_clients
         ${whereSql([assignment.sql, searchSql])}`,
        params
    );
    const [rows] = await pool.query(
        `SELECT ${CLIENT_COLUMNS}
         FROM dj_clients
         ${whereSql([assignment.sql, searchSql])}
         ORDER BY client_name ASC, client_id ASC
         LIMIT ${safeLimit} OFFSET ${safeOffset}`,
        params
    );

    return {
        total: Number(countRows[0].total || 0),
        rows,
    };
}

async function findOpenVisit(employeeId, clientId) {
    const [rows] = await pool.execute(
        `SELECT visit_id, employee_id, client_id, start_time, end_time, visit_proof, latitude, longitude
         FROM dj_clients_visit_history
         WHERE employee_id = ?
           AND client_id = ?
           AND end_time IS NULL
         ORDER BY start_time DESC, visit_id DESC
         LIMIT 1`,
        [employeeId, clientId]
    );

    return rows[0] || null;
}

async function findCompletedVisit(employeeId, clientId) {
    const [rows] = await pool.execute(
        `SELECT visit_id, employee_id, client_id, start_time, end_time, visit_proof, latitude, longitude
         FROM dj_clients_visit_history
         WHERE employee_id = ?
           AND client_id = ?
           AND end_time IS NOT NULL
         ORDER BY end_time DESC, visit_id DESC
         LIMIT 1`,
        [employeeId, clientId]
    );

    return rows[0] || null;
}

async function startVisit({ employeeId, clientId, latitude, longitude }) {
    const [result] = await pool.execute(
        `INSERT INTO dj_clients_visit_history (employee_id, client_id, start_time, latitude, longitude)
         VALUES (?, ?, NOW(), ?, ?)`,
        [employeeId, clientId, latitude, longitude]
    );

    return result.insertId;
}

async function endVisit({ employeeId, clientId, visitProof }) {
    const [result] = await pool.execute(
        `UPDATE dj_clients_visit_history
         SET end_time = NOW(),
             visit_proof = ?
         WHERE employee_id = ?
           AND client_id = ?
           AND end_time IS NULL`,
        [visitProof, employeeId, clientId]
    );

    return result.affectedRows;
}

async function insertLocationLog({ visitId, employeeId, clientId, latitude, longitude, accuracy }) {
    const [result] = await pool.execute(
        `INSERT INTO dj_employee_location_logs
            (visit_id, employee_id, client_id, latitude, longitude, accuracy, recorded_at)
         VALUES (?, ?, ?, ?, ?, ?, NOW())`,
        [visitId, employeeId, clientId, latitude, longitude, accuracy]
    );

    return result.insertId;
}

async function findOpenVisitsByEmployee(employeeId) {
    const [rows] = await pool.execute(
        `SELECT visit_id, employee_id, client_id, start_time, end_time, visit_proof, latitude, longitude
         FROM dj_clients_visit_history
         WHERE employee_id = ?
           AND end_time IS NULL
         ORDER BY start_time DESC, visit_id DESC`,
        [employeeId]
    );

    return rows;
}

async function findOpenVisitById(visitId) {
    const [rows] = await pool.execute(
        `SELECT visit_id, employee_id, client_id, start_time, end_time, visit_proof, latitude, longitude
         FROM dj_clients_visit_history
         WHERE visit_id = ?
           AND end_time IS NULL
         LIMIT 1`,
        [visitId]
    );

    return rows[0] || null;
}

async function listLiveVisitLocations() {
    const [rows] = await pool.query(
        `SELECT
            v.visit_id,
            v.employee_id,
            e.name AS employee_name,
            e.email AS employee_email,
            v.client_id,
            c.client_name,
            v.start_time,
            COALESCE(l.latitude, v.latitude) AS latitude,
            COALESCE(l.longitude, v.longitude) AS longitude,
            l.accuracy,
            COALESCE(l.recorded_at, v.start_time) AS recorded_at
         FROM dj_clients_visit_history v
         INNER JOIN dj_employee e ON e.employee_id = v.employee_id
         INNER JOIN dj_clients c ON c.client_id = v.client_id
         LEFT JOIN dj_employee_location_logs l
            ON l.location_id = (
                SELECT location_id
                FROM dj_employee_location_logs
                WHERE visit_id = v.visit_id
                ORDER BY recorded_at DESC, location_id DESC
                LIMIT 1
            )
         WHERE v.end_time IS NULL
         ORDER BY v.start_time DESC, v.visit_id DESC`
    );

    return rows;
}

async function listVisitLocationTrail(visitId) {
    const [rows] = await pool.execute(
        `SELECT location_id, visit_id, employee_id, client_id, latitude, longitude, accuracy, recorded_at
         FROM dj_employee_location_logs
         WHERE visit_id = ?
         ORDER BY recorded_at ASC, location_id ASC`,
        [visitId]
    );

    return rows;
}

async function findVisitById(visitId) {
    const [rows] = await pool.execute(
        `SELECT visit_id, employee_id, client_id, start_time, end_time, visit_proof, latitude, longitude
         FROM dj_clients_visit_history
         WHERE visit_id = ?
         LIMIT 1`,
        [visitId]
    );

    return rows[0] || null;
}

function adminClientSearch(search, employeeId = null) {
    const clauses = [];
    const params = [];

    if (employeeId) {
        clauses.push('employee_id = ?');
        params.push(employeeId);
    }

    if (search) {
        const like = `%${search}%`;
        clauses.push(`(
            client_name LIKE ?
            OR email LIKE ?
            OR phone LIKE ?
            OR company_name LIKE ?
            OR address LIKE ?
            OR CAST(client_id AS CHAR) LIKE ?
        )`);
        params.push(like, like, like, like, like, like);
    }

    return {
        sql: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '',
        params,
    };
}

async function countAdminClients(search = '', employeeId = null) {
    const filter = adminClientSearch(search, employeeId);
    const [rows] = await pool.execute(
        `SELECT COUNT(*) AS total FROM dj_clients ${filter.sql}`,
        filter.params
    );
    return Number(rows[0]?.total || 0);
}

async function listAdminClients({ search = '', limit = 5, offset = 0, employeeId = null } = {}) {
    const filter = adminClientSearch(search, employeeId);
    const safeLimit = Math.max(1, Number(limit) || 5);
    const safeOffset = Math.max(0, Number(offset) || 0);
    const [rows] = await pool.query(
        `SELECT ${CLIENT_COLUMNS}
         FROM dj_clients
         ${filter.sql}
         ORDER BY client_name ASC, client_id ASC
         LIMIT ${safeLimit} OFFSET ${safeOffset}`,
        filter.params
    );
    return rows;
}

async function findClientByEmail(email) {
    const [rows] = await pool.execute(
        `SELECT client_id, email FROM dj_clients WHERE email = ? LIMIT 1`,
        [email]
    );
    return rows[0] || null;
}

async function createClient({ clientName, email, phone, companyName, address, locationLink }) {
    const [result] = await pool.execute(
        `INSERT INTO dj_clients
            (client_name, email, phone, company_name, address, location_link, is_active)
         VALUES (?, ?, ?, ?, ?, ?, TRUE)`,
        [clientName, email, phone || null, companyName || null, address || null, locationLink || null]
    );
    return result.insertId;
}

async function updateClient(clientId, { clientName, email, phone, companyName, address, locationLink, isActive }) {
    await pool.execute(
        `UPDATE dj_clients
         SET client_name = ?,
             email = ?,
             phone = ?,
             company_name = ?,
             address = ?,
             location_link = ?,
             is_active = ?
         WHERE client_id = ?`,
        [clientName, email, phone || null, companyName || null, address || null, locationLink || null, isActive, clientId]
    );
}

async function findClientById(clientId, employeeId = null) {
    const assignment = assignmentClause(employeeId);
    const [rows] = await pool.execute(
        `SELECT ${CLIENT_COLUMNS}
         FROM dj_clients
         ${whereSql(['client_id = ?', assignment.sql])}
         LIMIT 1`,
        [clientId, ...assignment.params]
    );

    return rows[0] || null;
}

module.exports = {
    getDashboardStats,
    findLatestClient,
    listRecentClients,
    listClients,
    countAdminClients,
    listAdminClients,
    findClientByEmail,
    createClient,
    updateClient,
    findClientById,
    findOpenVisit,
    findCompletedVisit,
    startVisit,
    endVisit,
    findVisitById,
    insertLocationLog,
    findOpenVisitsByEmployee,
    findOpenVisitById,
    listLiveVisitLocations,
    listVisitLocationTrail,
};
