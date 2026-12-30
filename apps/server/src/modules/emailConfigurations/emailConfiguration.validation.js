const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ENCRYPTIONS = new Set(['none', 'ssl', 'tls']);

function asTrimmed(value) {
    return String(value ?? '').trim();
}

function asBoolean(value, fallback) {
    if (value === undefined || value === null || value === '') {
        return fallback;
    }
    if (value === true || value === 1 || value === '1' || value === 'true') {
        return true;
    }
    if (value === false || value === 0 || value === '0' || value === 'false') {
        return false;
    }
    return fallback;
}

function validateEmailConfiguration(payload, { requirePassword }) {
    const errors = [];
    const smtpHost = asTrimmed(payload.smtpHost);
    const smtpUsername = asTrimmed(payload.smtpUsername);
    const smtpPassword = String(payload.smtpPassword ?? '');
    const fromEmail = asTrimmed(payload.fromEmail);
    const fromName = asTrimmed(payload.fromName);
    const replyTo = asTrimmed(payload.replyTo);
    const encryption = asTrimmed(payload.encryption || 'tls').toLowerCase();
    const smtpPort = Number(payload.smtpPort);
    const timeout = payload.timeout === undefined || payload.timeout === '' ? 30 : Number(payload.timeout);

    if (!smtpHost) {
        errors.push('SMTP host is required.');
    }
    if (!Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535) {
        errors.push('SMTP port must be a number between 1 and 65535.');
    }
    if (!smtpUsername) {
        errors.push('SMTP username is required.');
    }
    if (requirePassword && !smtpPassword) {
        errors.push('SMTP password is required.');
    }
    if (!ENCRYPTIONS.has(encryption)) {
        errors.push('Encryption must be none, ssl, or tls.');
    }
    if (!fromEmail || !EMAIL_PATTERN.test(fromEmail)) {
        errors.push('From email must be a valid email address.');
    }
    if (replyTo && !EMAIL_PATTERN.test(replyTo)) {
        errors.push('Reply to must be a valid email address.');
    }
    if (!Number.isInteger(timeout) || timeout < 1) {
        errors.push('Timeout must be a positive number of seconds.');
    }

    return {
        isValid: errors.length === 0,
        errors,
        value: {
            smtpHost,
            smtpPort,
            smtpUsername,
            smtpPassword,
            encryption,
            smtpAuth: asBoolean(payload.smtpAuth, true),
            fromEmail,
            fromName: fromName || null,
            replyTo: replyTo || null,
            timeout,
            isActive: asBoolean(payload.isActive, true),
        },
    };
}

module.exports = {
    validateEmailConfiguration,
};
