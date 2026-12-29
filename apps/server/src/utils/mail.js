const { getFrontendUrl } = require('../config/urls');

async function sendCredentialsEmail({ to, name, password, roleName, reset = false }) {
    const smtpHost = process.env.SMTP_HOST;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;

    if (!smtpHost || !smtpUser || !smtpPass) {
        return {
            sent: false,
            reason: 'Email is not configured. Share the generated password with the user.',
        };
    }

    try {
        const nodemailer = require('nodemailer');
        const transporter = nodemailer.createTransport({
            host: smtpHost,
            port: Number(process.env.SMTP_PORT || 587),
            secure: Number(process.env.SMTP_PORT || 587) === 465,
            auth: {
                user: smtpUser,
                pass: smtpPass,
            },
        });

        await transporter.sendMail({
            from: process.env.SMTP_FROM || smtpUser,
            to,
            subject: reset
                ? 'Your DJ SOLUTIONS admin password was reset'
                : 'Your DJ SOLUTIONS admin account',
            text: [
                `Hello ${name || 'there'},`,
                '',
                reset
                    ? 'Your admin password was reset.'
                    : `You were added as ${roleName || 'an admin user'}.`,
                `Email: ${to}`,
                `Password: ${password}`,
                '',
                `Sign in at ${getFrontendUrl()} and keep this password private.`,
            ].join('\n'),
        });

        return { sent: true };
    } catch (error) {
        return {
            sent: false,
            reason: error.message || 'Unable to send email.',
        };
    }
}

module.exports = {
    sendCredentialsEmail,
};
