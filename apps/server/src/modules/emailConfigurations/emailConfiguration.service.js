const emailConfigurationModel = require('./emailConfiguration.model');

function httpError(message, statusCode) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function toPublicEmailConfiguration(row) {
    if (!row) {
        return null;
    }

    return {
        id: Number(row.id),
        smtpHost: row.smtp_host,
        smtpPort: Number(row.smtp_port),
        smtpUsername: row.smtp_username,
        hasPassword: Boolean(row.smtp_password),
        encryption: row.encryption || 'tls',
        smtpAuth: Boolean(row.smtp_auth),
        fromEmail: row.from_email,
        fromName: row.from_name || '',
        replyTo: row.reply_to || '',
        timeout: Number(row.timeout || 30),
        isActive: Boolean(row.is_active),
        updatedAt: row.updated_at,
    };
}

async function getEmailConfiguration() {
    const row = await emailConfigurationModel.findEmailConfiguration();
    return toPublicEmailConfiguration(row);
}

async function saveEmailConfiguration(values) {
    const existing = await emailConfigurationModel.findEmailConfiguration();
    const smtpPassword = values.smtpPassword || existing?.smtp_password || '';

    if (!smtpPassword) {
        throw httpError('SMTP password is required.', 400);
    }

    const payload = {
        ...values,
        smtpPassword,
    };

    if (existing) {
        await emailConfigurationModel.updateEmailConfiguration(existing.id, payload);
    } else {
        await emailConfigurationModel.createEmailConfiguration(payload);
    }

    return getEmailConfiguration();
}

module.exports = {
    getEmailConfiguration,
    saveEmailConfiguration,
};
