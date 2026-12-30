const { pool } = require('../../config/database');

async function findEmailConfiguration() {
    const [rows] = await pool.execute(
        `SELECT
            id,
            smtp_host,
            smtp_port,
            smtp_username,
            smtp_password,
            encryption,
            smtp_auth,
            from_email,
            from_name,
            reply_to,
            timeout,
            is_active,
            created_at,
            updated_at
         FROM dj_email_configurations
         ORDER BY id DESC
         LIMIT 1`
    );
    return rows[0] || null;
}

async function createEmailConfiguration(values) {
    const [result] = await pool.execute(
        `INSERT INTO dj_email_configurations (
            smtp_host,
            smtp_port,
            smtp_username,
            smtp_password,
            encryption,
            smtp_auth,
            from_email,
            from_name,
            reply_to,
            timeout,
            is_active
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            values.smtpHost,
            values.smtpPort,
            values.smtpUsername,
            values.smtpPassword,
            values.encryption,
            values.smtpAuth ? 1 : 0,
            values.fromEmail,
            values.fromName,
            values.replyTo,
            values.timeout,
            values.isActive ? 1 : 0,
        ]
    );
    return result.insertId;
}

async function updateEmailConfiguration(id, values) {
    await pool.execute(
        `UPDATE dj_email_configurations
         SET smtp_host = ?,
             smtp_port = ?,
             smtp_username = ?,
             smtp_password = ?,
             encryption = ?,
             smtp_auth = ?,
             from_email = ?,
             from_name = ?,
             reply_to = ?,
             timeout = ?,
             is_active = ?
         WHERE id = ?`,
        [
            values.smtpHost,
            values.smtpPort,
            values.smtpUsername,
            values.smtpPassword,
            values.encryption,
            values.smtpAuth ? 1 : 0,
            values.fromEmail,
            values.fromName,
            values.replyTo,
            values.timeout,
            values.isActive ? 1 : 0,
            id,
        ]
    );
}

module.exports = {
    findEmailConfiguration,
    createEmailConfiguration,
    updateEmailConfiguration,
};
