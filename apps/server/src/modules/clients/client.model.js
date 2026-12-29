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
    appointments_count,
    requests_count,
    rating,
    is_active,
    created_at,
    updated_at
`;

async function getDashboardStats() {
    const [rows] = await pool.execute(
        `SELECT
            COUNT(*) AS total_clients,
            SUM(CASE WHEN is_active = TRUE THEN 1 ELSE 0 END) AS active_clients,
            SUM(CASE WHEN is_active = FALSE THEN 1 ELSE 0 END) AS inactive_clients,
            SUM(CASE WHEN DATE(created_at) = CURDATE() THEN 1 ELSE 0 END) AS added_today
         FROM dj_clients`
    );

    return rows[0];
}

async function findLatestClient() {
    const [rows] = await pool.execute(
        `SELECT ${CLIENT_COLUMNS}
         FROM dj_clients
         ORDER BY created_at DESC, client_id DESC
         LIMIT 1`
    );

    return rows[0] || null;
}

async function listRecentClients(limit = 5) {
    const safeLimit = Math.min(Math.max(Number(limit) || 5, 1), 20);
    const [rows] = await pool.query(
        `SELECT ${CLIENT_COLUMNS}
         FROM dj_clients
         ORDER BY updated_at DESC, client_id DESC
         LIMIT ${safeLimit}`
    );

    return rows;
}

async function listClients({ search = '', limit = 50, offset = 0 } = {}) {
    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
    const safeOffset = Math.max(Number(offset) || 0, 0);
    const term = String(search || '').trim();

    if (!term) {
        const [countRows] = await pool.execute('SELECT COUNT(*) AS total FROM dj_clients');
        const [rows] = await pool.query(
            `SELECT ${CLIENT_COLUMNS}
             FROM dj_clients
             ORDER BY client_name ASC, client_id ASC
             LIMIT ${safeLimit} OFFSET ${safeOffset}`
        );

        return {
            total: Number(countRows[0].total || 0),
            rows,
        };
    }

    const like = `%${term}%`;
    const [countRows] = await pool.execute(
        `SELECT COUNT(*) AS total
         FROM dj_clients
         WHERE client_name LIKE ?
            OR email LIKE ?
            OR phone LIKE ?
            OR company_name LIKE ?`,
        [like, like, like, like]
    );
    const [rows] = await pool.query(
        `SELECT ${CLIENT_COLUMNS}
         FROM dj_clients
         WHERE client_name LIKE ?
            OR email LIKE ?
            OR phone LIKE ?
            OR company_name LIKE ?
         ORDER BY client_name ASC, client_id ASC
         LIMIT ${safeLimit} OFFSET ${safeOffset}`,
        [like, like, like, like]
    );

    return {
        total: Number(countRows[0].total || 0),
        rows,
    };
}

async function findClientById(clientId) {
    const [rows] = await pool.execute(
        `SELECT ${CLIENT_COLUMNS}
         FROM dj_clients
         WHERE client_id = ?
         LIMIT 1`,
        [clientId]
    );

    return rows[0] || null;
}

module.exports = {
    getDashboardStats,
    findLatestClient,
    listRecentClients,
    listClients,
    findClientById,
};
