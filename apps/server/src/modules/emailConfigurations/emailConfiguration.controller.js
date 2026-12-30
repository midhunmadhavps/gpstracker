const emailConfigurationService = require('./emailConfiguration.service');
const { validateEmailConfiguration } = require('./emailConfiguration.validation');

function sendError(res, error, next) {
    if (error.statusCode) {
        return res.status(error.statusCode).json({ message: error.message });
    }

    return next(error);
}

async function getEmailConfiguration(req, res, next) {
    try {
        const emailConfiguration = await emailConfigurationService.getEmailConfiguration();
        return res.status(200).json({ emailConfiguration });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function saveEmailConfiguration(req, res, next) {
    try {
        const existing = await emailConfigurationService.getEmailConfiguration();
        const validation = validateEmailConfiguration(req.body || {}, {
            requirePassword: !existing?.hasPassword,
        });

        if (!validation.isValid) {
            return res.status(400).json({
                message: 'Validation failed.',
                errors: validation.errors,
            });
        }

        const emailConfiguration = await emailConfigurationService.saveEmailConfiguration(validation.value);
        return res.status(200).json({
            message: 'Email configuration saved.',
            emailConfiguration,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

module.exports = {
    getEmailConfiguration,
    saveEmailConfiguration,
};
