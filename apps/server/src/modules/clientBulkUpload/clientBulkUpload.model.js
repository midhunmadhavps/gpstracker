const { pool } = require('../../config/database');

async function findDuplicateClient({ clientName, email, phone }) {
    const [rows] = await pool.execute(
        `SELECT client_id, client_name, email, phone
         FROM dj_clients
         WHERE LOWER(client_name) = ?
           AND LOWER(email) = ?
           AND COALESCE(phone, '') = ?
         LIMIT 1`,
        [String(clientName || '').trim().toLowerCase(), String(email || '').trim().toLowerCase(), String(phone || '').trim()]
    );
    return rows[0] || null;
}

async function findClientByEmail(email) {
    const [rows] = await pool.execute(
        `SELECT client_id, client_name, email, phone
         FROM dj_clients
         WHERE email = ?
         LIMIT 1`,
        [email]
    );
    return rows[0] || null;
}

module.exports = {
    findDuplicateClient,
    findClientByEmail,
};
