const clientService = require('./client.service');
const { validateClientId, validateListQuery } = require('./client.validation');

function sendError(res, error, next) {
    if (error.statusCode) {
        return res.status(error.statusCode).json({ message: error.message });
    }

    return next(error);
}

async function getDashboard(req, res, next) {
    try {
        const dashboard = await clientService.getDashboard(req.employee);
        return res.status(200).json({ dashboard });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function listClients(req, res, next) {
    try {
        const validation = validateListQuery(req.query);

        if (!validation.isValid) {
            return res.status(400).json({
                message: 'Validation failed.',
                errors: validation.errors,
            });
        }

        const data = await clientService.listClients(validation.value, req.employee);
        return res.status(200).json(data);
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function getClient(req, res, next) {
    try {
        const validation = validateClientId(req.params.clientId);

        if (!validation.isValid) {
            return res.status(400).json({
                message: 'Validation failed.',
                errors: validation.errors,
            });
        }

        const client = await clientService.getClientById(validation.value, req.employee);
        return res.status(200).json({ client });
    } catch (error) {
        return sendError(res, error, next);
    }
}

module.exports = {
    getDashboard,
    listClients,
    getClient,
};
